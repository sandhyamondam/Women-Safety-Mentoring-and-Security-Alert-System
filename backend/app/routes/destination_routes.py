from flask import Blueprint, request, jsonify
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

destination_bp = Blueprint('destination', __name__)

GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
WORLD_BANK_URL = "https://api.worldbank.org/v2/country"
INDICATOR = "VC.IHR.PSRC.FE.P5"

session = requests.Session()

retry_strategy = Retry(
    total=3,
    backoff_factor=1,
    status_forcelist=[429, 500, 502, 503, 504],
    allowed_methods=["GET"]
)

adapter = HTTPAdapter(max_retries=retry_strategy)
session.mount("https://", adapter)


@destination_bp.route('/analyze', methods=['POST'])
def analyze_destination():
    data = request.get_json() or {}
    destination = data.get('destination', '').strip()

    if not destination:
        return jsonify({"error": "Destination is required"}), 400

    try:
        location_response = session.get(
            GEOCODING_URL,
            params={
                "name": destination,
                "count": 10,
                "language": "en",
                "format": "json"
            },
            timeout=20
        )
        location_response.raise_for_status()

        locations = location_response.json().get("results", [])

        if not locations:
            return jsonify({
                "status": "not_found",
                "destination": destination,
                "message": "Destination could not be identified. Please check the spelling."
            }), 200

        location = locations[0]
        country_code = location.get("country_code")

        if not country_code:
            return jsonify({
                "status": "unavailable",
                "destination": destination,
                "message": "Country information is unavailable for this destination."
            }), 200

        country_response = session.get(
            f"{WORLD_BANK_URL}/{country_code}/indicator/{INDICATOR}",
            params={"format": "json", "per_page": 100},
            timeout=30
        )

        if country_response.status_code != 200:
            return jsonify({
                "status": "unavailable",
                "destination": destination,
                "country": location.get("country"),
                "country_code": country_code,
                "message": (
                    f"The statistics service is temporarily unavailable for "
                    f"{location.get('country')}. Please try again later. "
                    "No statistics from another country have been substituted."
                )
            }), 200

        country_data = country_response.json()

        if not isinstance(country_data, list) or len(country_data) < 2:
            return jsonify({
                "status": "unavailable",
                "destination": destination,
                "country": location.get("country"),
                "message": "The statistics service returned no usable data for this country."
            }), 200

        records = [
            {
                "year": int(item["date"]),
                "rate": float(item["value"])
            }
            for item in country_data[1]
            if item.get("value") is not None
        ]

        records.sort(key=lambda item: item["year"], reverse=True)
        records = records[:10]

        if not records:
            return jsonify({
                "status": "unavailable",
                "destination": destination,
                "country": location.get("country"),
                "message": "No usable historical statistics are currently available for this country."
            }), 200

        return jsonify({
            "status": "success",
            "destination": destination,
            "matched_location": location.get("name"),
            "country": location.get("country"),
            "country_code": country_code,
            "data_level": "Country-level",
            "indicator": "Intentional female homicides per 100,000 female population",
            "latest_year": records[0]["year"],
            "latest_rate": records[0]["rate"],
            "historical_statistics": records,
            "source": "World Bank - UNODC",
            "source_url": "https://data.worldbank.org/indicator/VC.IHR.PSRC.FE.P5",
            "message": (
                "These are historical country-level female homicide rates. "
                "They do not cover all forms of violence against women and "
                "cannot predict the safety of a particular city, street or route."
            )
        }), 200

    except requests.RequestException:
        return jsonify({
            "error": "Unable to connect to the location or statistics service. Please check your internet connection and try again."
        }), 503

    except (ValueError, KeyError, TypeError):
        return jsonify({
            "error": "The returned statistics could not be processed."
        }), 500



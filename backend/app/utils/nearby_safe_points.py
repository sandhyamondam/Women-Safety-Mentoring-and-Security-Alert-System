# """
# Nearby Safe Points Module
# Finds nearby police stations and hospitals using the free OpenStreetMap
# Overpass API. Tries several public servers in turn, since each one can be slow.
# """
# import requests
# from math import radians, sin, cos, sqrt, atan2

# OVERPASS_URLS = [
#     "https://overpass-api.de/api/interpreter",
#     "https://overpass.kumi.systems/api/interpreter",
#     "https://overpass.private.coffee/api/interpreter",
# ]
# HEADERS = {"User-Agent": "WomenSafetyProject/1.0 (student project, RGUKT)"}


# def get_nearby_safe_points(latitude, longitude, radius_meters=3000):
#     query = f"""
#     [out:json][timeout:10];
#     (
#       node["amenity"="police"](around:{radius_meters},{latitude},{longitude});
#       node["amenity"="hospital"](around:{radius_meters},{latitude},{longitude});
#     );
#     out body;
#     """
#     last_error = None
#     for url in OVERPASS_URLS:
#         try:
#             response = requests.post(url, data={"data": query}, headers=HEADERS, timeout=12)
#             response.raise_for_status()
#             data = response.json()
#             results = []
#             for element in data.get("elements", []):
#                 tags = element.get("tags", {})
#                 results.append({
#                     "name": tags.get("name", "Unnamed"),
#                     "type": tags.get("amenity"),
#                     "latitude": element.get("lat"),
#                     "longitude": element.get("lon"),
#                 })
#             return results
#         except Exception as e:
#             last_error = e
#     raise last_error


# def get_nearest_police_station_distance(latitude, longitude):
#     points = get_nearby_safe_points(latitude, longitude, radius_meters=5000)
#     police_stations = [p for p in points if p["type"] == "police"]
#     if not police_stations:
#         return None

#     def haversine(lat1, lon1, lat2, lon2):
#         R = 6371000
#         phi1, phi2 = radians(lat1), radians(lat2)
#         dphi = radians(lat2 - lat1)
#         dlambda = radians(lon2 - lon1)
#         a = sin(dphi / 2) ** 2 + cos(phi1) * cos(phi2) * sin(dlambda / 2) ** 2
#         return 2 * R * atan2(sqrt(a), sqrt(1 - a))

#     return min(haversine(latitude, longitude, p["latitude"], p["longitude"]) for p in police_stations)

import requests
from math import radians, sin, cos, sqrt, atan2

OVERPASS_URLS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
]

HEADERS = {
    "User-Agent": "WomenSafetyProject/1.0"
}


def get_nearby_safe_points(latitude, longitude, radius_meters=5000):
    query = f"""
    [out:json][timeout:25];
    (
      nwr["amenity"="police"](around:{radius_meters},{latitude},{longitude});
      nwr["amenity"="hospital"](around:{radius_meters},{latitude},{longitude});
    );
    out center;
    """

    last_error = None

    for url in OVERPASS_URLS:
        try:
            response = requests.post(
                url,
                data={"data": query},
                headers=HEADERS,
                timeout=30
            )
            response.raise_for_status()
            data = response.json()

            results = []
            seen = set()

            for element in data.get("elements", []):
                tags = element.get("tags", {})

                lat = element.get("lat")
                lon = element.get("lon")

                if lat is None or lon is None:
                    center = element.get("center", {})
                    lat = center.get("lat")
                    lon = center.get("lon")

                if lat is None or lon is None:
                    continue

                place_type = tags.get("amenity")

                key = (place_type, round(lat, 6), round(lon, 6))

                if key in seen:
                    continue

                seen.add(key)

                results.append({
                    "name": tags.get("name") or tags.get("operator") or "Unnamed",
                    "type": place_type,
                    "latitude": lat,
                    "longitude": lon
                })

            return results

        except Exception as e:
            last_error = e

    raise RuntimeError(f"All OpenStreetMap servers failed: {last_error}")


def get_nearest_police_station_distance(latitude, longitude):
    points = get_nearby_safe_points(
        latitude,
        longitude,
        radius_meters=5000
    )

    police_stations = [
        p for p in points if p["type"] == "police"
    ]

    if not police_stations:
        return None

    def haversine(lat1, lon1, lat2, lon2):
        radius = 6371000

        phi1 = radians(lat1)
        phi2 = radians(lat2)
        dphi = radians(lat2 - lat1)
        dlambda = radians(lon2 - lon1)

        a = (
            sin(dphi / 2) ** 2
            + cos(phi1) * cos(phi2) * sin(dlambda / 2) ** 2
        )

        return 2 * radius * atan2(sqrt(a), sqrt(1 - a))

    return min(
        haversine(
            latitude,
            longitude,
            p["latitude"],
            p["longitude"]
        )
        for p in police_stations
    )

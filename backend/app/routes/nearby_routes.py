# 
from flask import Blueprint, request, jsonify
from app.utils.nearby_safe_points import get_nearby_safe_points

nearby_bp = Blueprint('nearby', __name__)


@nearby_bp.route('/nearby-safe-points', methods=['GET'])
def nearby_safe_points():
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)

    if lat is None or lon is None:
        return jsonify({
            "error": "lat and lon query params are required",
            "points": []
        }), 400

    try:
        points = get_nearby_safe_points(lat, lon)

        return jsonify({
            "points": points,
            "source": "live"
        })

    except Exception as e:
        print("Nearby places API error:", e, flush=True)

        return jsonify({
            "points": [],
            "source": "unavailable",
            "message": "Nearby places service is temporarily unavailable."
        }), 503

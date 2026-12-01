"""
Safety Score Prediction Module
Predicts a safety score for a rental area/PG using the trained ML model.
"""
from flask import Blueprint, request, jsonify
import joblib
import os

safety_bp = Blueprint('safety_score', __name__)

MODEL_PATH = os.path.join(os.path.dirname(__file__), '..', '..', 'ml_model', 'safety_score_model.pkl')

model = joblib.load(MODEL_PATH)


def categorize(score):
    if score >= 70:
        return "safe"
    elif score >= 40:
        return "moderate"
    return "risky"


@safety_bp.route('/predict-safety-score', methods=['POST'])
def predict_safety_score():
    data = request.get_json()

    try:
        features = [[
            data['lighting_quality'],
            data['crowd_density'],
            data['distance_to_police_station'],
            data['past_incidents']
        ]]
        score = model.predict(features)[0]
        return jsonify({
            "safety_score": round(float(score), 1),
            "category": categorize(score)
        })
    except KeyError as e:
        return jsonify({"error": f"Missing field: {e}"}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500

"""
Maya, the chatbot.
1) TF-IDF + cosine similarity picks a supportive reply (and a rule-based risk level).
2) A trained model (TF-IDF + Logistic Regression) predicts risk: none, medium, high.
The higher of the two risks is used, so safety always wins.
"""
from flask import Blueprint, request, jsonify
import os, json, random
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

chatbot_bp = Blueprint('chatbot', __name__)

BASE = os.path.join(os.path.dirname(__file__), '..', '..', 'chatbot')
with open(os.path.join(BASE, 'intents.json')) as f:
    intents = json.load(f)['intents']

try:
    risk_model = joblib.load(os.path.join(BASE, 'risk_model.pkl'))
except Exception:
    risk_model = None

FALLBACK_RESPONSES = [
    "I'm here for you. Could you tell me a bit more about that?",
    "I want to understand better. Can you say that in a different way?",
]
SAFETY_REPLY = (
    "I am worried about what you just said, and your safety matters most. "
    "Please use the helpline numbers shown below and the emergency alert on the Check-in page. "
    "I am right here with you."
)
ORDER = {'none': 0, 'medium': 1, 'high': 2}


def ai_risk(message):
    if risk_model is None:
        return 'none', 0.0
    probs = dict(zip(risk_model.classes_, risk_model.predict_proba([message])[0]))
    if probs.get('high', 0) >= 0.5:
        return 'high', probs['high']
    if probs.get('medium', 0) >= 0.5:
        return 'medium', probs['medium']
    return 'none', probs.get('none', 0.0)


@chatbot_bp.route('/chat', methods=['POST'])
def chat():
    data = request.get_json()
    message = data.get('message', '').strip()
    if not message:
        return jsonify({"reply": "Please type something so I can help.", "risk": "none"})

    patterns, tag_map = [], []
    for intent in intents:
        for pattern in intent['patterns']:
            patterns.append(pattern)
            tag_map.append(intent)

    vectorizer = TfidfVectorizer(stop_words='english')
    try:
        vectors = vectorizer.fit_transform(patterns + [message])
        similarity = cosine_similarity(vectors[-1], vectors[:-1])
        best_idx = similarity.argmax()
        best_score = similarity[0][best_idx]
    except ValueError:
        best_score = 0

    if best_score < 0.35:
        reply, rule_risk = random.choice(FALLBACK_RESPONSES), 'none'
    else:
        matched = tag_map[best_idx]
        reply = random.choice(matched['responses'])
        rule_risk = matched.get('risk', 'none')

    model_risk, confidence = ai_risk(message)
    risk = rule_risk if ORDER[rule_risk] >= ORDER[model_risk] else model_risk
    if risk == 'high' and rule_risk != 'high':
        reply = SAFETY_REPLY

    return jsonify({
        "reply": reply,
        "risk": risk,
        "ai_risk": model_risk,
        "ai_confidence": round(float(confidence), 2),
    })

"""
NLP Chatbot Assistant
TF-IDF vectorization + Cosine Similarity based intent matching.
"""
import json
import random
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def load_intents(path='intents.json'):
    with open(path) as f:
        return json.load(f)['intents']


def get_response(user_query, intents):
    patterns = []
    tag_map = []
    for intent in intents:
        for pattern in intent['patterns']:
            patterns.append(pattern)
            tag_map.append(intent)

    vectorizer = TfidfVectorizer()
    vectors = vectorizer.fit_transform(patterns + [user_query])
    similarity = cosine_similarity(vectors[-1], vectors[:-1])
    best_idx = similarity.argmax()

    matched_intent = tag_map[best_idx]
    return random.choice(matched_intent['responses'])

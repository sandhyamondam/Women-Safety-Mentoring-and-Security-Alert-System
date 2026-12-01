"""
Journey anomaly detection (Isolation Forest).
The last 60 seconds of location become 6 chunk speeds (10 s each), then 5 features.
A model trained on normal movement flags unusual patterns, such as a sudden stop
after walking or an abrupt jump in speed.
"""
import os
import math
import numpy as np
import joblib

MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "ml_model", "anomaly_model.pkl")
try:
    _model = joblib.load(MODEL_PATH)
except Exception:
    _model = None

WINDOW_SECONDS = 60


def haversine(lat1, lon1, lat2, lon2):
    R = 6371000.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def features_from_chunks(v):
    v = np.asarray(v, dtype=float)
    d = np.diff(v)
    rel = np.abs(d) / (v.mean() + 0.5)
    trailing = 0
    for x in v[::-1]:
        if x < 0.3:
            trailing += 1
        else:
            break
    zigzag = float(np.sum(np.sign(d[1:]) * np.sign(d[:-1]) < 0))
    slowing = float(v[:3].mean() - v[3:].mean()) / (v.mean() + 0.5)
    return [float(v.mean()), float(v.max()), float(v.std()),
            float(np.mean(v < 0.3)), float(rel.max()),
            float(trailing), zigzag, slowing]


def chunk_speeds(track):
    """track = list of (time, lat, lon). Returns 6 speeds in m/s, or None if not enough data."""
    if len(track) < 3:
        return None
    end = track[-1][0]
    start = end - WINDOW_SECONDS

    def pos_at(t):
        best = None
        for tt, la, lo in track:
            if tt <= t:
                best = (la, lo)
            else:
                break
        return best

    points = [pos_at(start + 10 * k) for k in range(7)]
    if any(p is None for p in points):
        return None
    speeds = []
    for a, b in zip(points, points[1:]):
        v = haversine(a[0], a[1], b[0], b[1]) / 10.0
        speeds.append(v if v < 40 else 0.0)   # ignore GPS jumps
    return speeds


def analyse(track, was_moving):
    chunks = chunk_speeds(track)
    if chunks is None or _model is None:
        return {"anomalous": False, "score": None, "reason": "", "was_moving": was_moving}
    moving_now = sum(1 for v in chunks if 0.8 <= v <= 20) >= 4
    f = np.array([features_from_chunks(chunks)])
    try:
        anomalous = int(_model.predict(f)[0]) == -1
        score = float(_model.decision_function(f)[0])
    except Exception:
        return {"anomalous": False, "score": None, "reason": "", "was_moving": was_moving}
    # Only flag people who were really moving. A laptop that never moves is never flagged.
    if not (was_moving or moving_now):
        anomalous = False
    stationary = all(v < 0.3 for v in chunks)
    reason = "you stopped suddenly" if stationary else "your movement changed suddenly"
    return {"anomalous": anomalous, "score": round(score, 3), "reason": reason,
            "was_moving": was_moving or moving_now}

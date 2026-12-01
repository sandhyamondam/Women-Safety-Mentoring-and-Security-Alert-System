"""
Trains the journey anomaly model (Isolation Forest) on SIMULATED normal movement,
then tests it on simulated normal and unusual journeys.
"""
import os
import sys
import numpy as np
import joblib
from sklearn.ensemble import IsolationForest

here = os.path.dirname(os.path.abspath(__file__))
sys.path.append(os.path.join(here, "..", "app", "utils"))
from anomaly import features_from_chunks

rng = np.random.default_rng(42)


def normal_sequence():
    mode = rng.choice(["walk", "auto", "jog"], p=[0.6, 0.3, 0.1])
    if mode == "walk":
        base = float(np.clip(rng.normal(1.3, 0.3), 0.6, 2.2))
    elif mode == "auto":
        base = float(np.clip(rng.normal(7, 2), 3, 14))
    else:
        base = float(np.clip(rng.normal(3, 0.4), 2.2, 4))
    seq = np.clip(base + rng.normal(0, 0.12 * base + 0.05, 6), 0.4, None)
    if rng.random() < 0.2:                       # a short stop (signal, shop)
        start = int(rng.integers(0, 5))
        length = int(rng.integers(1, 3))
        piece = seq[start:start + length]
        seq[start:start + length] = rng.uniform(0, 0.2, len(piece))
    return seq


def unusual_sequence(kind):
    base = float(rng.choice([1.3, 1.3, 7.0])) * float(rng.uniform(0.8, 1.2))
    seq = np.full(6, base)
    if kind == "sudden_stop":
        k = int(rng.integers(1, 3))
        seq[k:] = rng.uniform(0, 0.15, 6 - k)
    elif kind == "abrupt_change":
        seq[:3] = rng.uniform(1.0, 1.6, 3)
        seq[3:] = rng.uniform(9, 14, 3)
    else:                                         # erratic
        seq = rng.uniform(0, 9, 6)
    return seq


X = np.array([features_from_chunks(normal_sequence()) for _ in range(4000)])
model = IsolationForest(n_estimators=200, contamination=0.02, random_state=42).fit(X)

test_normal = np.array([features_from_chunks(normal_sequence()) for _ in range(1000)])
false_alarm = float(np.mean(model.predict(test_normal) == -1))
print(f"Normal journeys wrongly flagged: {false_alarm * 100:.1f}%")
print("Unusual journeys detected:")
for kind in ["sudden_stop", "abrupt_change"]:
    t = np.array([features_from_chunks(unusual_sequence(kind)) for _ in range(500)])
    print(f"  {kind:14s} {np.mean(model.predict(t) == -1) * 100:.0f}%")

joblib.dump(model, os.path.join(here, "anomaly_model.pkl"))
print("Saved anomaly_model.pkl")
print("Note: trained and tested on simulated movement. It shows the method, not real-world accuracy.")
print("Erratic movement is not claimed: in the simulation it looks like normal stop-and-go traffic.")

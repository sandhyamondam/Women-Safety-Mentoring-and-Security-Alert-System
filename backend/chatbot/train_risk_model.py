"""
Trains Maya's risk classifier: TF-IDF + Logistic Regression.
Labels: none, medium, high.
"""
import os
import pandas as pd
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.metrics import classification_report, accuracy_score

here = os.path.dirname(os.path.abspath(__file__))
df = pd.read_csv(os.path.join(here, "risk_data.csv"))


def make_model():
    return Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), lowercase=True)),
        ("clf", LogisticRegression(max_iter=1000, class_weight="balanced", C=10)),
    ])


X_train, X_test, y_train, y_test = train_test_split(
    df["text"], df["label"], test_size=0.25, random_state=42, stratify=df["label"]
)
model = make_model().fit(X_train, y_train)
pred = model.predict(X_test)
print("Test accuracy:", round(accuracy_score(y_test, pred), 2))
print(classification_report(y_test, pred, zero_division=0))

cv = StratifiedKFold(n_splits=4, shuffle=True, random_state=42)
scores = cross_val_score(make_model(), df["text"], df["label"], cv=cv)
print("4-fold cross-validation accuracy:", round(scores.mean(), 2))

final = make_model().fit(df["text"], df["label"])
joblib.dump(final, os.path.join(here, "risk_model.pkl"))
print("Saved risk_model.pkl")

print("\nTry some new messages:")
for s in ["I am feeling good", "someone is behind me and I am scared",
          "my mother scolded me and I am sad", "what is the weather today"]:
    probs = final.predict_proba([s])[0]
    best = probs.argmax()
    print(f"  {s!r} -> {final.classes_[best]} ({probs[best]:.2f})")

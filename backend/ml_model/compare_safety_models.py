"""
Compares four regression models for the Safety Score with cross-validation.
Usage:
  python ml_model/compare_safety_models.py                 (uses the sample data)
  python ml_model/compare_safety_models.py data/real.csv   (your real dataset)
  add --save to replace safety_score_model.pkl with the best model
"""
import os
import sys
import pandas as pd
import joblib
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.model_selection import KFold, cross_validate

here = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith("--")]
save = "--save" in sys.argv
csv_path = args[0] if args else os.path.join(here, "data", "safety_data_sample.csv")

df = pd.read_csv(csv_path)
features = ["lighting_quality", "crowd_density", "distance_to_police_station", "past_incidents"]
X, y = df[features], df["safety_score"]

folds = max(2, min(5, len(df)))
cv = KFold(n_splits=folds, shuffle=True, random_state=42)

models = {
    "Linear Regression": LinearRegression(),
    "Decision Tree": DecisionTreeRegressor(random_state=42),
    "Random Forest": RandomForestRegressor(n_estimators=100, random_state=42),
    "Gradient Boosting": GradientBoostingRegressor(random_state=42),
}

rows = []
for name, m in models.items():
    r = cross_validate(m, X, y, cv=cv, scoring=("r2", "neg_mean_absolute_error"))
    rows.append({
        "model": name,
        "R2": round(r["test_r2"].mean(), 3),
        "MAE": round(-r["test_neg_mean_absolute_error"].mean(), 2),
    })

res = pd.DataFrame(rows).sort_values("R2", ascending=False)
print(f"\nData: {csv_path} ({len(df)} rows, {folds}-fold cross-validation)\n")
print(res.to_string(index=False))
res.to_csv(os.path.join(here, "model_comparison.csv"), index=False)

best = res.iloc[0]["model"]
print("\nBest model:", best)
if len(df) < 50:
    print("Note: only", len(df), "rows, so these numbers are unreliable. Run again on the real dataset.")
if save:
    models[best].fit(X, y)
    joblib.dump(models[best], os.path.join(here, "safety_score_model.pkl"))
    print("Saved the best model as safety_score_model.pkl")
else:
    print("Add --save to replace safety_score_model.pkl with the best model.")

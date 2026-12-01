"""
Trains a Random Forest Regressor for Safety Score Prediction.
Features: lighting_quality, crowd_density, distance_to_police_station, past_incidents
Target: safety_score (0-100)
"""
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import joblib


def train_model(csv_path='data/safety_data_sample.csv', save_path='safety_score_model.pkl'):
    df = pd.read_csv(csv_path)

    X = df[['lighting_quality', 'crowd_density', 'distance_to_police_station', 'past_incidents']]
    y = df['safety_score']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    predictions = model.predict(X_test)
    print(f"MAE: {mean_absolute_error(y_test, predictions):.2f}")
    print(f"R2 Score: {r2_score(y_test, predictions):.2f}")

    joblib.dump(model, save_path)
    print(f"Model saved to {save_path}")


if __name__ == '__main__':
    train_model()

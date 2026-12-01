import React, { useState } from "react";
import Navbar from "../components/Navbar";
import { api } from "../services/api";
import SafetyScoreCard from "../components/SafetyScoreCard";

function SafetyScore() {
  const [lightingQuality, setLightingQuality] = useState(5);
  const [crowdDensity, setCrowdDensity] = useState(5);
  const [distanceToPolice, setDistanceToPolice] = useState(1000);
  const [pastIncidents, setPastIncidents] = useState(2);

  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [nearby, setNearby] = useState(null);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState("");

  const handleCheck = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      const response = await api.post("/safety/predict-safety-score", {
        lighting_quality: Number(lightingQuality),
        crowd_density: Number(crowdDensity),
        distance_to_police_station: Number(distanceToPolice),
        past_incidents: Number(pastIncidents),
      });
      setResult(response.data);
    } catch (err) {
      setError("Could not get safety score. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  const findNearby = () => {
    setNearbyError("");
    setNearby(null);
    setNearbyLoading(true);

    if (!navigator.geolocation) {
      setNearbyError("Location is not supported by this browser.");
      setNearbyLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const response = await api.get("/nearby-safe-points", {
            params: {
              lat: position.coords.latitude,
              lon: position.coords.longitude,
            },
          });
          setNearby(response.data);
        } catch (err) {
          setNearbyError("Could not load nearby places. Is the backend running?");
        } finally {
          setNearbyLoading(false);
        }
      },
      () => {
        setNearbyError("Location permission denied. Please allow location access.");
        setNearbyLoading(false);
      }
    );
  };

  return (
    <>
      <Navbar />

      <main className="safety-page">
        <div className="safety-container">
          <div className="page-heading">
            <span className="eyebrow">YOUR PERSONAL SAFETY</span>
            <h1>Location Safety Score</h1>
            <p>Understand the safety conditions of an area before you travel.</p>
          </div>

          <div className="safety-layout">
            <section className="safety-panel">
              <div className="panel-heading">
                <span className="panel-icon">📍</span>
                <div>
                  <h2>Location details</h2>
                  <p>Enter the conditions of the area.</p>
                </div>
              </div>

              <form onSubmit={handleCheck} className="safety-form">
                <div className="safety-field">
                  <label htmlFor="lighting">Lighting quality</label>
                  <span className="field-hint">0 = Poor · 10 = Excellent</span>
                  <input id="lighting" type="number" min="0" max="10" required value={lightingQuality} onChange={(e) => setLightingQuality(e.target.value)} />
                </div>

                <div className="safety-field">
                  <label htmlFor="crowd">Crowd density</label>
                  <span className="field-hint">0 = Empty · 10 = Very crowded</span>
                  <input id="crowd" type="number" min="0" max="10" required value={crowdDensity} onChange={(e) => setCrowdDensity(e.target.value)} />
                </div>

                <div className="safety-field">
                  <label htmlFor="police">Distance to nearest police station</label>
                  <span className="field-hint">Distance in metres</span>
                  <input id="police" type="number" min="0" required value={distanceToPolice} onChange={(e) => setDistanceToPolice(e.target.value)} />
                </div>

                <div className="safety-field">
                  <label htmlFor="incidents">Past incidents reported nearby</label>
                  <span className="field-hint">Number of reported incidents</span>
                  <input id="incidents" type="number" min="0" required value={pastIncidents} onChange={(e) => setPastIncidents(e.target.value)} />
                </div>

                {error && <p className="error-message">{error}</p>}

                <button className="primary-btn safety-submit" type="submit" disabled={loading}>
                  {loading ? "Checking..." : "Calculate Safety Score"}
                </button>
              </form>
            </section>

            <section className="safety-result-panel">
              <div className="panel-heading">
                <span className="panel-icon">🛡️</span>
                <div>
                  <h2>Safety assessment</h2>
                  <p>Your location assessment will appear here.</p>
                </div>
              </div>

              {result ? (
                <SafetyScoreCard score={result.safety_score} category={result.category} />
              ) : (
                <div className="empty-result">
                  <span className="empty-result-icon">📊</span>
                  <h3>Waiting for assessment</h3>
                  <p>Enter the location details and calculate your safety score.</p>
                </div>
              )}

              <p className="safety-disclaimer">
                This score is an estimate based on the information entered.
                It cannot guarantee that a location is safe.
              </p>
            </section>
          </div>

          <section className="nearby-panel">
            <div className="panel-heading">
              <span className="panel-icon">🏥</span>
              <div>
                <h2>Nearby emergency support</h2>
                <p>Find nearby police stations and hospitals.</p>
              </div>
            </div>

            <button className="secondary-btn" onClick={findNearby} disabled={nearbyLoading}>
              {nearbyLoading ? "Finding nearby places..." : "Find nearby safe points"}
            </button>

            {nearbyError && <p className="error-message">{nearbyError}</p>}

            {nearby && (
              <div className="nearby-results">
                {nearby.points && nearby.points.length > 0 ? (
                  nearby.points.map((p, i) => (
                    <div className="nearby-item" key={i}>
                      <span className="nearby-item-icon">
                        {p.type === "police" ? "🚓" : "🏥"}
                      </span>
                      <div className="nearby-item-info">
                        <strong>{p.name}</strong>
                        <span>{p.type === "police" ? "Police station" : "Hospital"}</span>
                      </div>
                      <a href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`} target="_blank" rel="noreferrer">
                        View map ↗
                      </a>
                    </div>
                  ))
                ) : (
                  <p className="field-hint">No nearby police stations or hospitals were found.</p>
                )}
                <p className="nearby-source">Source: {nearby.source}</p>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}

export default SafetyScore;


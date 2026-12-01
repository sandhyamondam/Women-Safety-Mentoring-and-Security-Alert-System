import React, { useState } from "react";
import Navbar from "../components/Navbar";
import { api } from "../services/api";
import "./DestinationAnalysis.css";

function DestinationAnalysis() {
  const [start, setStart] = useState("");
  const [destination, setDestination] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const analyze = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await api.post("/destination/analyze", {
        start_location: start,
        destination: destination,
      });

      setResult(response.data);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="destination-page">
      <Navbar />

      <main className="destination-container">
        <div className="destination-heading">
          <span className="eyebrow">JOURNEY SAFETY</span>
          <h1>Destination Analysis</h1>
          <p>
            Explore available historical female homicide statistics
            for your destination.
          </p>
        </div>

        <section className="destination-panel">
          <h2>Plan your journey</h2>

          <form onSubmit={analyze} className="destination-form">
            <div className="destination-field">
              <label>Starting location</label>
              <input
                value={start}
                onChange={(e) => setStart(e.target.value)}
                placeholder="Example: Tirupati, India"
                required
              />
            </div>

            <div className="destination-field">
              <label>Destination</label>
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Example: London, UK"
                required
              />
            </div>

            <button type="submit" disabled={loading}>
              {loading ? "Analysing..." : "Analyse Destination"}
            </button>
          </form>

          {error && <p className="destination-error">{error}</p>}
        </section>

        {result && (
          <section className="destination-results">
            <h2>Destination Statistics</h2>

            <p className="destination-location">
              Destination: <strong>{result.destination}</strong>
            </p>

            {result.country && (
              <p>
                Country: <strong>{result.country}</strong>
              </p>
            )}

            {result.status === "success" && (
              <>
                <span className="data-level">
                  {result.data_level} data
                </span>

                <div className="destination-warning">
                  <strong>Latest available statistic</strong>
                  <p>
                    Year: <strong>{result.latest_year}</strong>
                  </p>
                  <p>
                    Female homicide rate:{" "}
                    <strong>{result.latest_rate.toFixed(3)}</strong>
                    {" "}per 100,000 female population
                  </p>
                </div>

                <h3>Historical Statistics</h3>

                <div className="statistics-grid">
                  {result.historical_statistics.map((item) => (
                    <div className="statistics-card" key={item.year}>
                      <span>{item.year}</span>
                      <strong>{item.rate.toFixed(3)}</strong>
                      <small>
                        Female homicides per 100,000 female population
                      </small>
                    </div>
                  ))}
                </div>

                <div className="destination-warning">
                  <strong>Important information</strong>
                  <p>{result.message}</p>
                  <p>
                    Source: {result.source}
                  </p>
                  <a
                    href={result.source_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View original data source
                  </a>
                </div>
              </>
            )}

            {result.status === "unavailable" && (
              <div className="destination-warning">
                <strong>Statistics unavailable</strong>
                <p>{result.message}</p>
              </div>
            )}

            {result.status === "not_found" && (
              <div className="destination-warning">
                <strong>Destination not found</strong>
                <p>{result.message}</p>
              </div>
            )}

            <div className="destination-warning">
              <strong>Safety limitation</strong>
              <p>
                These statistics describe an entire country.
                They cannot determine whether a particular city,
                street, neighbourhood or travel route is safe.
                They also do not include every form of violence
                against women.
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default DestinationAnalysis;

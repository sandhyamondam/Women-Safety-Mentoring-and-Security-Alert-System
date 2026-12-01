// 
import React from "react";

function SafetyScoreCard({ score, category }) {
  const getRiskLevel = () => {
    const value = Number(score);

    if (!Number.isFinite(value)) {
      return {
        label: category || "Not Available",
        className: "score-neutral",
        message: "Safety information is currently unavailable.",
      };
    }

    if (value >= 70) {
      return {
        label: category || "Safe",
        className: "score-safe",
        message: "This location has a relatively lower risk score.",
      };
    }

    if (value >= 40) {
      return {
        label: category || "Moderate Risk",
        className: "score-moderate",
        message: "Stay alert and take normal safety precautions.",
      };
    }

    return {
      label: category || "High Risk",
      className: "score-danger",
      message: "Take extra precautions when visiting this location.",
    };
  };

  const risk = getRiskLevel();

  return (
    <div className={`safety-score-card ${risk.className}`}>
      <div className="score-card-top">
        <div>
          <span className="score-eyebrow">LOCATION SAFETY SCORE</span>
          <h3>{risk.label}</h3>
        </div>
        <span className="score-shield">🛡️</span>
      </div>

      <div className="score-number">
        {Number.isFinite(Number(score)) ? Number(score) : "--"}
        <span>/100</span>
      </div>

      <div className="score-progress">
        <div
          className="score-progress-fill"
          style={{
            width: `${Math.max(0, Math.min(100, Number(score) || 0))}%`,
          }}
        />
      </div>

      <p>{risk.message}</p>
      <small>
        This score is an estimate, not a guarantee of personal safety.
      </small>
    </div>
  );
}

export default SafetyScoreCard;

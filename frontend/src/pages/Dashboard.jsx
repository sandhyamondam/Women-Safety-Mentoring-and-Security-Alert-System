import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

function Dashboard() {
  const features = [
    {
      to: "/safety-score",
      icon: "📍",
      title: "Location Safety",
      description:
        "Check the safety score of an area and explore nearby police stations and hospitals.",
      className: "feature-purple",
      action: "Explore safety",
    },
    {
      to: "/destination-analysis",
      icon: "🗺️",
      title: "Destination Analysis",
      description:
        "View historical crime statistics while planning your journey.",
      className: "feature-blue",
      action: "Analyse destination",
    },
    {
      to: "/checkin",
      icon: "⏱️",
      title: "Safety Check-in",
      description:
        "Monitor your journey with automatic check-ins and emergency alerts.",
      className: "feature-blue",
      action: "Start monitoring",
    },
    {
      to: "/chatbot",
      icon: "💜",
      title: "Talk to Maya",
      description:
        "Connect with your AI safety companion for guidance and support.",
      className: "feature-pink",
      action: "Chat with Maya",
    },
    {
      to: "/contacts",
      icon: "👥",
      title: "Emergency Contacts",
      description:
        "Manage trusted people who can be contacted during an emergency.",
      className: "feature-green",
      action: "Manage contacts",
    },
  ];

  return (
    <div className="dashboard-page">
      <Navbar />

      <main className="dashboard-container">
        <section className="dashboard-welcome">
          <div>
            <span className="welcome-label">YOUR PERSONAL SAFETY SPACE</span>
            <h1>Welcome to SafeHer <span>✦</span></h1>
            <p>
              Your safety matters. Stay informed, stay connected, and feel
              more confident wherever you go.
            </p>
          </div>

          <div className="welcome-decoration">
            <span>🛡️</span>
          </div>
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>Your Safety Tools</h2>
              <p>Choose a service to get started.</p>
            </div>
            <span className="tools-count">05 SERVICES</span>
          </div>

          <div className="feature-grid">
            {features.map((feature) => (
              <Link
                to={feature.to}
                key={feature.to}
                className="feature-card"
              >
                <div className={`feature-icon ${feature.className}`}>
                  {feature.icon}
                </div>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>

                <span className="feature-action">
                  {feature.action} <span>→</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="dashboard-note">
          <span className="note-icon">💡</span>
          <div>
            <h3>A small safety reminder</h3>
            <p>
              Keep your emergency contact information updated and use
              check-in monitoring when travelling.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;

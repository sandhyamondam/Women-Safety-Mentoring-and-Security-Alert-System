// 
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";

function TermsAndConditions() {
  const navigate = useNavigate();
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = async () => {
    if (!accepted) {
      setError("Please accept the terms to continue.");
      return;
    }

    try {
      const user = auth.currentUser;

      if (user) {
        await setDoc(doc(db, "users", user.uid), {
          termsAccepted: true,
        }, { merge: true });
      }

      navigate("/contacts");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="auth-page">
      <section className="terms-layout">
        <div className="brand-mark" style={{ color: "#172b4d", marginBottom: "30px" }}>
          🛡 Safe<span style={{ color: "#7165e8" }}>Her</span>
        </div>

        <header className="terms-header">
          <h1>Terms & Conditions</h1>
          <p>Please read the following information carefully before continuing to use the Women Safety Monitoring and Emergency Alert System.</p>
        </header>

        <div className="terms-scroll">
          <p><strong>Welcome</strong> to the AI-Based Women Safety Monitoring and Emergency Alert System. By using this application, you agree to the following:</p>

          <p><strong>1. Location Information</strong><br />
          Your location data will be used only to calculate safety scores and to send your last known location to your trusted contact during a missed check-in.</p>

          <p><strong>2. Trusted Contacts</strong><br />
          Your trusted contact's details (email/phone) will only be used to send emergency alerts if you miss a scheduled check-in.</p>

          <p><strong>3. Emergency Disclaimer</strong><br />
          This application is a safety aid and does not replace contacting local emergency services (police, ambulance) in a real emergency.</p>

          <p><strong>4. Data Usage</strong><br />
          Your data is stored securely and is not shared with any third party outside the purposes described above.</p>

          <p><strong>Important project note</strong><br />
          These terms currently contain the project's original demonstration wording. They should be reviewed and finalized before public deployment.</p>
        </div>

        <label className="terms-checkbox">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
          <span>I have read and accept the Terms & Conditions.</span>
        </label>

        {error && <div className="error-message">{error}</div>}

        <div className="terms-actions">
          <button className="primary-btn" onClick={handleContinue}>
            Accept & Continue →
          </button>
        </div>
      </section>
    </main>
  );
}

export default TermsAndConditions;

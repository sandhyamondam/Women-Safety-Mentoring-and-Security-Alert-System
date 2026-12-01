// 
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../services/firebase";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, email);
      setMessage("A password reset link has been sent to your email. Please check your inbox.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-layout">
        <div className="auth-visual">
          <div className="brand-mark">🛡 Safe<span>Her</span></div>
          <div className="visual-content">
            <div className="visual-icon">🔐</div>
            <h1>Let's get you back in.</h1>
            <p>Reset your password securely and return to your safety companion.</p>
          </div>
          <div className="visual-footer">Your safety matters, every step of the way.</div>
        </div>

        <div className="auth-form-side">
          <div className="auth-heading">
            <h2>Forgot password?</h2>
            <p>Enter your registered email address. We'll send you a password reset link.</p>
          </div>

          <form onSubmit={handleReset}>
            <div className="form-group">
              <label className="form-label">Registered email</label>
              <input className="form-input" type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            {message && <div className="success-message">{message}</div>}
            {error && <div className="error-message">{error}</div>}

            <button className="primary-btn" type="submit" disabled={loading}>
              {loading ? "Sending..." : "Send Reset Link →"}
            </button>
          </form>

          <div className="auth-links">
            <Link to="/login">← Back to Login</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default ForgotPassword;

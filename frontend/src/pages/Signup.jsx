// 
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";

function Signup() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [trustedContactEmail, setTrustedContactEmail] = useState("");
  const [trustedContactPhone, setTrustedContactPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        name,
        email,
        trustedContactEmail,
        trustedContactPhone,
        termsAccepted: false,
        createdAt: new Date().toISOString(),
      });

      navigate("/terms");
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
            <div className="visual-icon">💜</div>
            <h1>Every journey deserves to feel safe.</h1>
            <p>Create your account and connect with trusted people who matter to your safety.</p>
          </div>
          <div className="visual-footer">Your safety companion, wherever you go.</div>
        </div>

        <div className="auth-form-side">
          <div className="auth-heading">
            <h2>Create account</h2>
            <p>Enter your details to get started.</p>
          </div>

          <form onSubmit={handleSignup}>
            <div className="form-group">
              <label className="form-label">Full name</label>
              <input className="form-input" type="text" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>

            <div className="form-group">
              <label className="form-label">Email address</label>
              <input className="form-input" type="email" placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
            </div>

            <div className="form-group">
              <label className="form-label">Trusted contact email</label>
              <input className="form-input" type="email" placeholder="Emergency contact email" value={trustedContactEmail} onChange={(e) => setTrustedContactEmail(e.target.value)} required />
            </div>

            <div className="form-group">
              <label className="form-label">Trusted contact phone</label>
              <input className="form-input" type="tel" placeholder="Include country code, e.g. +91" value={trustedContactPhone} onChange={(e) => setTrustedContactPhone(e.target.value)} required />
            </div>

            {error && <div className="error-message">{error}</div>}

            <button className="primary-btn" type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Create Account →"}
            </button>
          </form>

          <div className="auth-links">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Signup;

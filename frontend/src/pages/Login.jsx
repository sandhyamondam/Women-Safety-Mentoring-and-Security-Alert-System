// 
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const userDocSnap = await getDoc(doc(db, "users", user.uid));

      if (userDocSnap.exists() && userDocSnap.data().termsAccepted === true) {
        navigate("/dashboard");
      } else {
        navigate("/terms");
      }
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
            <div className="visual-icon">🛡️</div>
            <h1>Your safety.<br />Your confidence.</h1>
            <p>A smarter companion for safer journeys, trusted connections and timely safety check-ins.</p>
          </div>
          <div className="visual-footer">Women Safety Mentoring & Emergency Alert System</div>
        </div>

        <div className="auth-form-side">
          <div className="auth-heading">
            <h2>Welcome back</h2>
            <p>Sign in to continue to your safety dashboard.</p>
          </div>

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Email address</label>
              <input
                className="form-input"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <div className="error-message">{error}</div>}

            <button className="primary-btn" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign In →"}
            </button>
          </form>

          <div className="auth-links">
            <div><Link to="/forgot-password">Forgot password?</Link></div>
            <div>Don't have an account? <Link to="/signup">Create account</Link></div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Login;

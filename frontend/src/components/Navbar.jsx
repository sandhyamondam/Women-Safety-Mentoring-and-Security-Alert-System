import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../services/firebase";

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const links = [
    { to: "/dashboard", label: "Dashboard", icon: "⌂" },
    { to: "/safety-score", label: "Safety Score", icon: "◈" },
    { to: "/destination-analysis", label: "Destination Analysis", icon: "🗺️" },
    { to: "/checkin", label: "Check-in", icon: "◷" },
    { to: "/chatbot", label: "Maya", icon: "✦" },
    { to: "/contacts", label: "Contacts", icon: "♡" },
  ];

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <nav className="app-navbar">
      <Link to="/dashboard" className="app-brand">
        <span className="brand-icon">✦</span>
        <span>SafeHer</span>
      </Link>

      <div className="app-nav-links">
        {links.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className={
              "app-nav-link" +
              (location.pathname === link.to ? " active" : "")
            }
          >
            <span className="nav-icon">{link.icon}</span>
            {link.label}
          </Link>
        ))}

        <button className="app-logout" onClick={handleLogout}>
          <span>↪</span> Logout
        </button>
      </div>
    </nav>
  );
}

export default Navbar;

import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";

// Blocks a page until the user has saved at least one emergency contact.
function RequireContacts({ children }) {
  const [state, setState] = useState("checking");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(doc(db, "users", auth.currentUser.uid));
        const d = snap.data() || {};
        const ok = Array.isArray(d.contacts) && d.contacts.length > 0;
        if (!cancelled) setState(ok ? "ok" : "missing");
      } catch (e) {
        if (!cancelled) setState("ok");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (state === "checking") {
    return <p style={{ textAlign: "center", marginTop: 50 }}>Loading...</p>;
  }
  if (state === "missing") {
    return <Navigate to="/contacts" replace />;
  }
  return children;
}

export default RequireContacts;

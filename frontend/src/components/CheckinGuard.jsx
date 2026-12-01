import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../services/firebase";
import { api } from "../services/api";

const CheckinContext = createContext(null);
export const useCheckin = () => useContext(CheckinContext);

function mayaSpeak(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.pitch = 1.1;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => /female|zira|samantha|google uk english female/i.test(x.name));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

function AreYouSafeModal({ status, onSafe }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, (status.respond_seconds_left || 0) - Math.floor((Date.now() - status._t) / 1000));
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 18, padding: 30, maxWidth: 380, width: "100%", textAlign: "center" }}>
        <div style={{ width: 54, height: 54, borderRadius: "50%", background: "#9c27b0", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", fontSize: 22, margin: "0 auto 8px" }}>M</div>
        <div style={{ color: "#777", fontSize: 13 }}>Maya</div>
        <h2 style={{ color: "#6a1b9a", margin: "6px 0" }}>Are you safe?</h2>
        {status.prompt_reason && <p style={{ color: "#c62828", fontWeight: 600 }}>{status.prompt_reason}</p>}
        <p style={{ color: "#444" }}>Tap the button. If you do not, your emergency contacts will be alerted.</p>
        <div style={{ fontSize: 40, fontWeight: 700, color: "#c62828", margin: "8px 0 16px" }}>{left}s</div>
        <button onClick={onSafe} style={{ width: "100%", padding: "14px", fontSize: 18, fontWeight: 600, background: "#2e7d32", color: "#fff", border: "none", borderRadius: 10 }}>
          I am safe
        </button>
      </div>
    </div>
  );
}

export function CheckinProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(null);
  const [dismissed, setDismissed] = useState(false);
  const posRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setStatus(null);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        posRef.current = {
          lat: p.coords.latitude,
          lon: p.coords.longitude
        };
        console.log("LIVE GPS LOCATION:", posRef.current);
      },
      () => {},
      { maximumAge: 60000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [user]);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const params = { user_id: user.uid };
      if (posRef.current) {
        params.lat = posRef.current.lat;
        params.lon = posRef.current.lon;
      }
      const res = await api.get("/checkin/status", { params });
      setStatus({ ...res.data, _t: Date.now() });
    } catch (e) {
      // backend offline: keep the last status
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    refresh();
    const id = setInterval(refresh, 2000);
    return () => clearInterval(id);
  }, [user, refresh]);

  const awaiting = !!(status && status.awaiting);
  useEffect(() => {
    if (!awaiting) {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      return;
    }
    const say = () => mayaSpeak("Are you safe? Please tap I am safe.");
    say();
    const id = setInterval(say, 15000);
    return () => clearInterval(id);
  }, [awaiting]);

  useEffect(() => {
    if (!status || !status.alerted) setDismissed(false);
  }, [status]);

  const monitoring = !!(status && status.active);
  const onChatPage = location.pathname === "/chatbot";

  // Voice distress word: while monitoring, saying "help me" starts a 10-second alert countdown.
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!user || !monitoring || onChatPage || !SR) return;
    let stopped = false;
    let lastSent = 0;
    const rec = new SR();
    rec.lang = "en-IN";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      const text = Array.from(e.results).slice(e.resultIndex).map((r) => r[0].transcript).join(" ").toLowerCase();
      if (/help me|save me|help help|bachao/.test(text) && Date.now() - lastSent > 20000) {
        lastSent = Date.now();
        api.post("/checkin/sos", { user_id: user.uid }).then(refresh).catch(() => {});
      }
    };
    rec.onend = () => {
      if (!stopped) setTimeout(() => { try { rec.start(); } catch (err) {} }, 600);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") stopped = true;
    };
    try { rec.start(); } catch (err) {}
    return () => { stopped = true; try { rec.abort(); } catch (err) {} };
  }, [user, monitoring, onChatPage, refresh]);

  const imSafe = async () => {
    if (!user) return;
    try {
      await api.post("/checkin/safe", { user_id: user.uid });
    } catch (e) {}
    refresh();
  };

  return (
    <CheckinContext.Provider value={{ user, status, refresh, getPosition: () => posRef.current }}>
      {children}
      {user && status && status.alerted && !dismissed && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 9998, background: "#c62828", color: "#fff", padding: "10px 16px", textAlign: "center" }}>
          Alert sent to your trusted contact.{" "}
          <Link to="/checkin" style={{ color: "#fff", textDecoration: "underline" }}>See details</Link>
          <button onClick={() => setDismissed(true)} style={{ marginLeft: 12 }}>Close</button>
        </div>
      )}
      {user && awaiting && <AreYouSafeModal status={status} onSafe={imSafe} />}
    </CheckinContext.Provider>
  );
}

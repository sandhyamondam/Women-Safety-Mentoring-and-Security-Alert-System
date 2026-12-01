// // 
// import React, { useEffect, useState } from "react";
// import { Link } from "react-router-dom";
// import { doc, getDoc } from "firebase/firestore";
// import { db } from "../services/firebase";
// import { api } from "../services/api";
// import { useCheckin } from "../components/CheckinGuard";

// const card = {
//   maxWidth: 520,
//   margin: "40px auto",
//   padding: 24,
//   background: "#fff",
//   borderRadius: 16,
//   boxShadow: "0 6px 24px rgba(123,31,162,0.12)",
//   textAlign: "center"
// };

// function fmt(sec) {
//   const m = Math.floor(sec / 60);
//   const s = sec % 60;
//   return m + ":" + String(s).padStart(2, "0");
// }

// function NearbyList({ status }) {
//   const items = status.nearby || [];
//   let note = "";

//   if (items.length === 0) {
//     if (status.nearby_note === "loading") {
//       note = "Loading nearby places...";
//     } else if (status.nearby_note === "no location") {
//       note = "Location not available. Allow location access to see nearby places.";
//     } else {
//       note = "No nearby places available right now (the free map service can be slow).";
//     }
//   }

//   return (
//     <div style={{ marginTop: 18, textAlign: "left" }}>
//       <h4 style={{ fontSize: 16, color: "#6a1b9a" }}>
//         Nearby police stations and hospitals
//       </h4>

//       {note && <p style={{ color: "#777", fontSize: 14 }}>{note}</p>}

//       {items.map((p, i) => (
//         <div
//           key={i}
//           style={{
//             padding: "8px 10px",
//             border: "1px solid #eee",
//             borderRadius: 8,
//             marginBottom: 6
//           }}
//         >
//           {p.type === "police" ? "🚓 " : "🏥 "}
//           <strong>{p.name}</strong>{" "}
//           <a
//             href={"https://www.google.com/maps?q=" + p.latitude + "," + p.longitude}
//             target="_blank"
//             rel="noreferrer"
//           >
//             Map
//           </a>
//         </div>
//       ))}
//     </div>
//   );
// }

// function AlertResults({ results }) {
//   if (!results) return <p>Sending alerts...</p>;

//   const list = results.contacts || [];

//   return (
//     <div style={{ textAlign: "left", marginTop: 10 }}>
//       {list.map((c, i) => (
//         <div
//           key={i}
//           style={{
//             padding: "8px 0",
//             borderBottom: "1px solid #eee",
//             fontSize: 14
//           }}
//         >
//           <strong>{c.label}</strong>

//           {[
//             ["Email", c.email],
//             ["Telegram", c.telegram],
//             ["SMS (Twilio)", c.sms],
//             ["Call (Twilio)", c.call]
//           ].map(([label, value]) => {
//             const disabled = value === "not enabled";
//             const notConfigured = value === "not configured";
//             const failed = !value || String(value).startsWith("failed");

//             return (
//               <div key={label}>
//                 {disabled || notConfigured
//                   ? "⚪"
//                   : failed
//                   ? "❌"
//                   : "✅"}{" "}

//                 {label}:{" "}

//                 {disabled
//                   ? "Disabled"
//                   : notConfigured
//                   ? "Not configured"
//                   : failed
//                   ? String(value || "Not sent").slice(0, 80)
//                   : value}
//               </div>
//             );
//           })}
//         </div>
//       ))}
//     </div>
//   );
// }

// function CheckIn() {
//   const { status, refresh, user, getPosition } = useCheckin();

//   const [minutes, setMinutes] = useState(2);
//   const [starting, setStarting] = useState(false);
//   const [error, setError] = useState("");
//   const [, setTick] = useState(0);

//   useEffect(() => {
//     const id = setInterval(() => setTick((t) => t + 1), 1000);
//     return () => clearInterval(id);
//   }, []);

//   const start = async () => {
//     setError("");
//     setStarting(true);

//     try {
//       const snap = await getDoc(doc(db, "users", user.uid));
//       const profile = snap.data() || {};

//       let contacts = Array.isArray(profile.contacts)
//         ? profile.contacts
//         : [];

//       if (
//         !Array.isArray(profile.contacts) &&
//         profile.trustedContactEmail &&
//         profile.trustedContactPhone
//       ) {
//         contacts = [{
//           name: "Trusted contact",
//           relation: "",
//           email: profile.trustedContactEmail,
//           phone: profile.trustedContactPhone
//         }];
//       }

//       if (contacts.length === 0) {
//         setError(
//           "Please add at least one emergency contact first (see Manage contacts)."
//         );
//         setStarting(false);
//         return;
//       }

//       const pos = await new Promise((resolve) => {
//         if (!navigator.geolocation) {
//           resolve(null);
//           return;
//         }

//         navigator.geolocation.getCurrentPosition(
//           (p) => resolve({
//             lat: p.coords.latitude,
//             lon: p.coords.longitude
//           }),
//           (error) => {
//             console.error("GPS error:", error.message);
//             resolve(null);
//           },
//           {
//             enableHighAccuracy: true,
//             timeout: 15000,
//             maximumAge: 0
//           }
//         );
//       });

//       console.log("Check-in GPS location:", pos);

//       if (!pos) {
//         setError("Unable to get your current location. Please allow location access and try again.");
//         setStarting(false);
//         return;
//       }

//       await api.post("/checkin/start", {
//         user_id: user.uid,
//         user_name: profile.name,
//         user_email: user.email,
//         contacts: contacts,
//         trusted_contact_email: contacts[0].email,
//         trusted_contact_phone: contacts[0].phone,
//         interval_minutes: Number(minutes),
//         latitude: pos.lat,
//         longitude: pos.lon
//       });

//       await refresh();

//     } catch (e) {
//       console.error("Check-in start error:", e);
//       setError("Could not start. Is the backend running?");
//     } finally {
//       setStarting(false);
//     }
//   };

//   const stop = async () => {
//     try {
//       await api.post("/checkin/stop", {
//         user_id: user.uid
//       });
//     } catch (e) {}

//     refresh();
//   };

//   if (!status) {
//     return (
//       <p style={{ textAlign: "center", marginTop: 40 }}>
//         Connecting to the safety server... (make sure the backend is running)
//       </p>
//     );
//   }

//   if (status.alerted) {
//     return (
//       <div style={{ padding: "0 16px" }}>
//         <div style={{ ...card, border: "2px solid #c62828" }}>
//           <h2 style={{ color: "#c62828" }}>
//             ⚠ Alert sent
//           </h2>

//           <p>
//             You did not respond to the safety check, so your trusted contact was alerted.
//           </p>

//           <AlertResults results={status.alert_results} />

//           <NearbyList status={status} />

//           <button
//             onClick={stop}
//             style={{
//               marginTop: 18,
//               padding: "10px 22px",
//               background: "#9c27b0",
//               color: "#fff",
//               border: "none",
//               borderRadius: 10
//             }}
//           >
//             Start again
//           </button>
//         </div>
//       </div>
//     );
//   }

//   if (status.active) {
//     const next = Math.max(
//       0,
//       (status.next_prompt_seconds || 0) -
//         Math.floor((Date.now() - status._t) / 1000)
//     );

//     return (
//       <div style={{ padding: "0 16px" }}>
//         <div style={card}>
//           <h2 style={{ color: "#2e7d32" }}>
//             🛡 Monitoring is ON
//           </h2>

//           <p>
//             Maya will ask "Are you safe?" every {status.interval_minutes} minutes.
//           </p>

//           <div
//             style={{
//               fontSize: 40,
//               fontWeight: 700,
//               color: "#6a1b9a"
//             }}
//           >
//             {status.awaiting ? "Waiting..." : fmt(next)}
//           </div>

//           <p style={{ color: "#777", fontSize: 13 }}>
//             {status.awaiting
//               ? "Please answer the pop-up."
//               : "until the next check"}
//           </p>

//           <p style={{ color: "#777", fontSize: 13 }}>
//             This keeps running on every page. If you close the website, we email you the check.
//           </p>

//           <button
//             onClick={stop}
//             style={{
//               padding: "10px 22px",
//               background: "#eee",
//               border: "none",
//               borderRadius: 10
//             }}
//           >
//             Stop monitoring
//           </button>

//           <NearbyList status={status} />
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div style={{ padding: "0 16px" }}>
//       <div style={card}>
//         <h2 style={{ color: "#6a1b9a" }}>
//           Safety Check-in
//         </h2>

//         <p>
//           Choose how often you want to be asked "Are you safe?".
//         </p>

//         <select
//           value={minutes}
//           onChange={(e) => setMinutes(e.target.value)}
//           style={{
//             padding: 10,
//             borderRadius: 8,
//             margin: "8px 0 16px"
//           }}
//         >
//           <option value={2}>Every 2 minutes</option>
//           <option value={3}>Every 3 minutes</option>
//           <option value={4}>Every 4 minutes</option>
//           <option value={5}>Every 5 minutes</option>
//         </select>

//         <p style={{ color: "#777", fontSize: 13 }}>
//           If you do not tap "I am safe" within 1 minute, email and Telegram alerts will be sent to your configured emergency contacts. SMS and calls through Twilio are currently disabled.{" "}
//           <Link to="/contacts">Manage contacts</Link>
//         </p>

//         {error && (
//           <p style={{ color: "#c62828" }}>{error}</p>
//         )}

//         <button
//           onClick={start}
//           disabled={starting}
//           style={{
//             padding: "12px 26px",
//             background: "#9c27b0",
//             color: "#fff",
//             border: "none",
//             borderRadius: 10,
//             fontWeight: 600
//           }}
//         >
//           {starting ? "Starting..." : "Start monitoring"}
//         </button>
//       </div>
//     </div>
//   );
// }

// export default CheckIn;

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../services/firebase";
import { api } from "../services/api";
import { useCheckin } from "../components/CheckinGuard";

const card = {
  maxWidth: 520,
  margin: "40px auto",
  padding: 24,
  background: "#fff",
  borderRadius: 16,
  boxShadow: "0 6px 24px rgba(123,31,162,0.12)",
  textAlign: "center"
};

function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m + ":" + String(s).padStart(2, "0");
}

function NearbyList({ status }) {
  const items = status.nearby || [];
  let note = "";

  if (items.length === 0) {
    if (status.nearby_note === "loading") {
      note = "Loading nearby places...";
    } else if (status.nearby_note === "no location") {
      note = "Location not available. Allow location access to see nearby places.";
    } else if (status.nearby_note === "unavailable") {
      note = "Nearby places service is temporarily unavailable.";
    } else {
      note = "No nearby police stations or hospitals found.";
    }
  }

  return (
    <div style={{ marginTop: 18, textAlign: "left" }}>
      <h4 style={{ fontSize: 16, color: "#6a1b9a" }}>
        Nearby police stations and hospitals
      </h4>

      {note && <p style={{ color: "#777", fontSize: 14 }}>{note}</p>}

      {items.map((p, i) => (
        <div
          key={i}
          style={{
            padding: "8px 10px",
            border: "1px solid #eee",
            borderRadius: 8,
            marginBottom: 6
          }}
        >
          {p.type === "police" ? "🚓 " : "🏥 "}
          <strong>{p.name}</strong>{" "}
          <a
            href={`https://www.google.com/maps?q=${p.latitude},${p.longitude}`}
            target="_blank"
            rel="noreferrer"
          >
            Map
          </a>
        </div>
      ))}
    </div>
  );
}

function AlertResults({ results }) {
  if (!results) return <p>Sending alerts...</p>;

  const list = results.contacts || [];

  return (
    <div style={{ textAlign: "left", marginTop: 10 }}>
      {list.map((c, i) => (
        <div
          key={i}
          style={{
            padding: "8px 0",
            borderBottom: "1px solid #eee",
            fontSize: 14
          }}
        >
          <strong>{c.label}</strong>

          {[
            ["Email", c.email],
            ["Telegram", c.telegram],
            ["SMS (Twilio)", c.sms],
            ["Call (Twilio)", c.call]
          ].map(([label, value]) => {
            const disabled = value === "not enabled";
            const notConfigured = value === "not configured";
            const failed = !value || String(value).startsWith("failed");

            return (
              <div key={label}>
                {disabled || notConfigured
                  ? "⚪"
                  : failed
                  ? "❌"
                  : "✅"}{" "}

                {label}:{" "}

                {disabled
                  ? "Disabled"
                  : notConfigured
                  ? "Not configured"
                  : failed
                  ? String(value || "Not sent").slice(0, 80)
                  : value}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function CheckIn() {
  const { status, refresh, user } = useCheckin();

  const [minutes, setMinutes] = useState(2);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const start = async () => {
    setError("");
    setStarting(true);

    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      const profile = snap.data() || {};

      let contacts = Array.isArray(profile.contacts)
        ? profile.contacts
        : [];

      if (
        !Array.isArray(profile.contacts) &&
        profile.trustedContactEmail &&
        profile.trustedContactPhone
      ) {
        contacts = [{
          name: "Trusted contact",
          relation: "",
          email: profile.trustedContactEmail,
          phone: profile.trustedContactPhone
        }];
      }

      if (contacts.length === 0) {
        setError(
          "Please add at least one emergency contact first (see Manage contacts)."
        );
        setStarting(false);
        return;
      }

      const pos = await new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve(null);
          return;
        }

        navigator.geolocation.getCurrentPosition(
          (p) => resolve({
            lat: p.coords.latitude,
            lon: p.coords.longitude
          }),
          (error) => {
            console.error("GPS error:", error.message);
            resolve(null);
          },
          {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
          }
        );
      });

      console.log("Check-in GPS location:", pos);

      if (!pos) {
        setError(
          "Unable to get your current location. Please allow location access and try again."
        );
        setStarting(false);
        return;
      }

      await api.post("/checkin/start", {
        user_id: user.uid,
        user_name: profile.name,
        user_email: user.email,
        contacts: contacts,
        trusted_contact_email: contacts[0].email,
        trusted_contact_phone: contacts[0].phone,
        interval_minutes: Number(minutes),
        latitude: pos.lat,
        longitude: pos.lon
      });

      await refresh();

    } catch (e) {
      console.error("Check-in start error:", e);
      setError("Could not start. Is the backend running?");
    } finally {
      setStarting(false);
    }
  };

  const stop = async () => {
    try {
      await api.post("/checkin/stop", {
        user_id: user.uid
      });
    } catch (e) {}

    refresh();
  };

  if (!status) {
    return (
      <p style={{ textAlign: "center", marginTop: 40 }}>
        Connecting to the safety server... (make sure the backend is running)
      </p>
    );
  }

  if (status.alerted) {
    return (
      <div style={{ padding: "0 16px" }}>
        <div style={{ ...card, border: "2px solid #c62828" }}>
          <h2 style={{ color: "#c62828" }}>
            ⚠ Alert sent
          </h2>

          <p>
            You did not respond to the safety check, so your trusted contact was alerted.
          </p>

          <AlertResults results={status.alert_results} />

          <NearbyList status={status} />

          <button
            onClick={stop}
            style={{
              marginTop: 18,
              padding: "10px 22px",
              background: "#9c27b0",
              color: "#fff",
              border: "none",
              borderRadius: 10
            }}
          >
            Start again
          </button>
        </div>
      </div>
    );
  }

  if (status.active) {
    const next = Math.max(
      0,
      (status.next_prompt_seconds || 0) -
      Math.floor((Date.now() - status._t) / 1000)
    );

    return (
      <div style={{ padding: "0 16px" }}>
        <div style={card}>
          <h2 style={{ color: "#2e7d32" }}>
            🛡 Monitoring is ON
          </h2>

          <p>
            Maya will ask "Are you safe?" every {status.interval_minutes} minutes.
          </p>

          <div
            style={{
              fontSize: 40,
              fontWeight: 700,
              color: "#6a1b9a"
            }}
          >
            {status.awaiting ? "Waiting..." : fmt(next)}
          </div>

          <p style={{ color: "#777", fontSize: 13 }}>
            {status.awaiting
              ? "Please answer the pop-up."
              : "until the next check"}
          </p>

          <p style={{ color: "#777", fontSize: 13 }}>
            This keeps running on every page. If you close the website, we email you the check.
          </p>

          <button
            onClick={stop}
            style={{
              padding: "10px 22px",
              background: "#eee",
              border: "none",
              borderRadius: 10
            }}
          >
            Stop monitoring
          </button>

          <NearbyList status={status} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "0 16px" }}>
      <div style={card}>
        <h2 style={{ color: "#6a1b9a" }}>
          Safety Check-in
        </h2>

        <p>
          Choose how often you want to be asked "Are you safe?".
        </p>

        <select
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
          style={{
            padding: 10,
            borderRadius: 8,
            margin: "8px 0 16px",
            width: "220px",
            fontSize: 15
          }}
        >
          {Array.from({ length: 30 }, (_, i) => i + 1).map((minute) => (
            <option key={minute} value={minute}>
              Every {minute} minute{minute > 1 ? "s" : ""}
            </option>
          ))}
        </select>

        <p style={{ color: "#777", fontSize: 13 }}>
          If you do not tap "I am safe" within 1 minute, email and Telegram alerts will be sent to your configured emergency contacts. SMS and calls through Twilio are currently disabled.{" "}
          <Link to="/contacts">Manage contacts</Link>
        </p>

        {error && (
          <p style={{ color: "#c62828" }}>{error}</p>
        )}

        <button
          onClick={start}
          disabled={starting}
          style={{
            padding: "12px 26px",
            background: "#9c27b0",
            color: "#fff",
            border: "none",
            borderRadius: 10,
            fontWeight: 600
          }}
        >
          {starting ? "Starting..." : "Start monitoring"}
        </button>
      </div>
    </div>
  );
}

export default CheckIn;

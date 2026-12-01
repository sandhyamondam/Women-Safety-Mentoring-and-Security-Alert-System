
import React, { useEffect, useState } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const RELATIONS = ["Mother", "Father", "Sister", "Brother", "Husband", "Friend", "Other"];
const MAX_CONTACTS = 2;

const empty = {
  name: "",
  relation: "Mother",
  phone: "",
  email: "",
  telegram_chat_id: ""
};

function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const navigate = useNavigate();
  const ref = doc(db, "users", auth.currentUser.uid);

  useEffect(() => {
    const loadContacts = async () => {
      try {
        const snap = await getDoc(ref);
        const data = snap.data() || {};
        let list = Array.isArray(data.contacts) ? data.contacts : [];

        if (!Array.isArray(data.contacts) && data.trustedContactEmail && data.trustedContactPhone) {
          list = [{
            name: "Trusted contact",
            relation: "Other",
            phone: data.trustedContactPhone,
            email: data.trustedContactEmail,
            telegram_chat_id: ""
          }];

          await setDoc(ref, { contacts: list }, { merge: true });
        }

        setContacts(list);
      } catch (e) {
        setError("Could not load contacts: " + e.message);
      } finally {
        setLoading(false);
      }
    };

    loadContacts();
  }, []);

  const save = async (list) => {
    await setDoc(ref, { contacts: list }, { merge: true });
    setContacts(list);
  };

  const add = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const phone = form.phone.replace(/[\s-]/g, "");
    const email = form.email.trim();

    if (contacts.length >= MAX_CONTACTS) {
      return setError("You can save up to " + MAX_CONTACTS + " contacts.");
    }

    if (!form.name.trim()) {
      return setError("Please enter a name.");
    }

    if (!/^\+\d{10,15}$/.test(phone)) {
      return setError("Phone must include the country code, like +919876543210.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return setError("Please enter a valid email address.");
    }

    setSaving(true);

    try {
      await save([
        ...contacts,
        {
          ...form,
          phone,
          name: form.name.trim(),
          email,
          telegram_chat_id: form.telegram_chat_id.trim()
        }
      ]);

      setForm(empty);
      setSuccess("Emergency contact saved successfully.");
    } catch (err) {
      setError("Could not save: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (index) => {
    setError("");
    setSuccess("");

    try {
      await save(contacts.filter((_, i) => i !== index));
      setSuccess("Contact removed successfully.");
    } catch (err) {
      setError("Could not remove contact: " + err.message);
    }
  };

  return (
    <>
      <Navbar />

      <main className="contacts-page">
        <div className="contacts-container">
          <div className="page-heading">
            <span className="eyebrow">YOUR SAFETY NETWORK</span>
            <h1>Emergency Contacts</h1>
            <p>
              Add trusted people who can be contacted if you miss a safety check.
            </p>
          </div>

          <div className="contacts-layout">
            <section className="contacts-panel">
              <div className="contacts-panel-heading">
                <div>
                  <span className="panel-icon">♡</span>
                  <h2>Your trusted people</h2>
                </div>
                <span className="contact-count">
                  {contacts.length}/{MAX_CONTACTS}
                </span>
              </div>

              <p className="contacts-description">
                You can add up to two emergency contacts.
              </p>

              {loading ? (
                <div className="contacts-loading">Loading your contacts...</div>
              ) : contacts.length === 0 ? (
                <div className="contacts-empty">
                  <span className="empty-contact-icon">♡</span>
                  <h3>No contacts added yet</h3>
                  <p>Add at least one trusted person to continue using safety features.</p>
                </div>
              ) : (
                <div className="contacts-list">
                  {contacts.map((contact, index) => (
                    <div className="contact-card" key={index}>
                      <div className="contact-avatar">
                        {contact.name?.charAt(0)?.toUpperCase() || "?"}
                      </div>

                      <div className="contact-details">
                        <h3>{contact.name}</h3>
                        <span className="contact-relation">{contact.relation}</span>
                        <p>{contact.phone}</p>
                        <p>{contact.email}</p>
                        <span className="telegram-status">
                          Telegram: {contact.telegram_chat_id || "Not connected"}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="remove-contact-btn"
                        onClick={() => remove(index)}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="contacts-security-note">
                <span>🔒</span>
                <p>Your emergency contact details are stored in your account and used for safety alerts.</p>
              </div>
            </section>

            <section className="contacts-panel add-contact-panel">
              <div className="contacts-panel-heading">
                <div>
                  <span className="panel-icon">+</span>
                  <h2>Add a trusted person</h2>
                </div>
              </div>

              <p className="contacts-description">
                Enter the details of someone you trust.
              </p>

              {contacts.length >= MAX_CONTACTS ? (
                <div className="contacts-limit-message">
                  <h3>Contact limit reached</h3>
                  <p>You have already added the maximum of two emergency contacts.</p>
                </div>
              ) : (
                <form className="contacts-form" onSubmit={add}>
                  <div className="contacts-form-group">
                    <label>Full name</label>
                    <input
                      type="text"
                      placeholder="Enter contact name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="contacts-form-group">
                    <label>Relationship</label>
                    <select
                      value={form.relation}
                      onChange={(e) => setForm({ ...form, relation: e.target.value })}
                    >
                      {RELATIONS.map((relation) => (
                        <option key={relation} value={relation}>{relation}</option>
                      ))}
                    </select>
                  </div>

                  <div className="contacts-form-group">
                    <label>Phone number</label>
                    <input
                      type="tel"
                      placeholder="+919876543210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      required
                    />
                    <small>Include your country code, for example +91.</small>
                  </div>

                  <div className="contacts-form-group">
                    <label>Email address</label>
                    <input
                      type="email"
                      placeholder="example@email.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>

                  <div className="contacts-form-group">
                    <label>Telegram Chat ID <span>(Optional)</span></label>
                    <input
                      type="text"
                      placeholder="Enter Telegram Chat ID"
                      value={form.telegram_chat_id}
                      onChange={(e) => setForm({ ...form, telegram_chat_id: e.target.value })}
                    />
                    <small>The contact must open your alert bot and press Start before Telegram alerts can be delivered.</small>
                  </div>

                  {error && <div className="contacts-feedback error-message">{error}</div>}
                  {success && <div className="contacts-feedback success-message">{success}</div>}

                  <button
                    type="submit"
                    className="contacts-save-btn"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save emergency contact"}
                  </button>
                </form>
              )}

              {contacts.length > 0 && (
                <button
                  type="button"
                  className="contacts-continue-btn"
                  onClick={() => navigate("/dashboard")}
                >
                  Continue to dashboard →
                </button>
              )}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}

export default Contacts;

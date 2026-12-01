
import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { api } from "../services/api";

function Chatbot() {
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hi dear, I'm Maya 💜 I'm here for you. How are you feeling today?",
      risk: "none",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const lastMessage = messages[messages.length - 1];

    if (lastMessage && lastMessage.sender === "bot") {
      speak(lastMessage.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  const speak = (text) => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1.1;

    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find((v) =>
      /female|zira|samantha|google uk english female/i.test(v.name)
    );

    if (femaleVoice) utterance.voice = femaleVoice;

    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice input isn't supported in this browser. Try Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);

    recognition.onresult = (event) => {
      setInput(event.results[0][0].transcript);
    };

    recognition.start();
  };

  const handleSend = async (e) => {
    e.preventDefault();

    if (!input.trim() || loading) return;

    const userMessage = { sender: "user", text: input.trim() };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await api.post("/chatbot/chat", {
        message: userMessage.text,
      });

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: response.data.reply,
          risk: response.data.risk,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Sorry, I couldn't connect right now. Please try again.",
          risk: "none",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />

      <main className="maya-page">
        <div className="maya-container">
          <div className="page-heading">
            <span className="eyebrow">YOUR SUPPORT COMPANION</span>
            <h1>Talk to Maya</h1>
            <p>A friendly space to share your thoughts and get safety guidance.</p>
          </div>

          <section className="maya-chat-card">
            <div className="maya-chat-header">
              <div className="maya-avatar">M</div>
              <div className="maya-profile">
                <h2>Maya</h2>
                <span>
                  <span className="online-dot"></span> Your safety companion
                </span>
              </div>
              <span className="maya-header-icon">💜</span>
            </div>

            <div className="maya-messages">
              <div className="chat-date-label">YOUR CONVERSATION</div>

              {messages.map((msg, i) => (
                <div
                  className={`chat-message-row ${msg.sender === "user" ? "user-row" : "bot-row"}`}
                  key={i}
                >
                  {msg.sender === "bot" && (
                    <div className="message-avatar">M</div>
                  )}

                  <div className="message-content">
                    <div className={`chat-bubble ${msg.sender === "user" ? "user-bubble" : "bot-bubble"}`}>
                      {msg.text}
                    </div>

                    {msg.risk === "high" && (
                      <div className="risk-alert risk-high">
                        <strong>⚠ Please get real help right now</strong>
                        <p>Police emergency: 112</p>
                        <p>Women Helpline: 181</p>
                        <p>KIRAN Mental Health: 1800-599-0019</p>
                        <p>iCall: 9152987821</p>
                        <Link to="/checkin">Go to Emergency Check-in →</Link>
                      </div>
                    )}

                    {msg.risk === "medium" && (
                      <div className="risk-alert risk-medium">
                        <strong>💛 You deserve support.</strong>
                        <p>
                          Consider speaking with a counselor. KIRAN Mental
                          Health Helpline: 1800-599-0019.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="chat-message-row bot-row">
                  <div className="message-avatar">M</div>
                  <div className="typing-indicator">
                    Maya is typing...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            <form className="maya-input-area" onSubmit={handleSend}>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Write a message to Maya..."
                disabled={loading}
              />

              <button
                type="button"
                className={`voice-btn ${listening ? "voice-active" : ""}`}
                onClick={startListening}
                title="Speak to Maya"
              >
                🎤
              </button>

              <button
                type="submit"
                className="maya-send-btn"
                disabled={loading || !input.trim()}
              >
                Send ↗
              </button>
            </form>

            {listening && (
              <p className="listening-message">
                <span className="online-dot"></span> Listening... Speak now
              </p>
            )}
          </section>

          <p className="maya-disclaimer">
            Maya provides supportive guidance, but she is not a substitute
            for emergency services or professional counseling. If you are in
            immediate danger, contact emergency services.
          </p>
        </div>
      </main>
    </>
  );
}

export default Chatbot;

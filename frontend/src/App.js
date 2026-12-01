import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Signup from "./pages/Signup";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import TermsAndConditions from "./pages/TermsAndConditions";
import Dashboard from "./pages/Dashboard";
import SafetyScore from "./pages/SafetyScore";
import CheckIn from "./pages/CheckIn";
import Chatbot from "./pages/Chatbot";
import Contacts from "./pages/Contacts";
import DestinationAnalysis from "./pages/DestinationAnalysis";

import ProtectedRoute from "./components/ProtectedRoute";
import RequireContacts from "./components/RequireContacts";
import { CheckinProvider } from "./components/CheckinGuard";

function App() {
  return (
    <BrowserRouter>
      <CheckinProvider>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route path="/terms" element={<ProtectedRoute><TermsAndConditions /></ProtectedRoute>} />
          <Route path="/contacts" element={<ProtectedRoute><Contacts /></ProtectedRoute>} />

          <Route path="/dashboard" element={<ProtectedRoute><RequireContacts><Dashboard /></RequireContacts></ProtectedRoute>} />
          <Route path="/safety-score" element={<ProtectedRoute><RequireContacts><SafetyScore /></RequireContacts></ProtectedRoute>} />
          <Route path="/checkin" element={<ProtectedRoute><RequireContacts><CheckIn /></RequireContacts></ProtectedRoute>} />
          <Route path="/chatbot" element={<ProtectedRoute><RequireContacts><Chatbot /></RequireContacts></ProtectedRoute>} />
          <Route path="/destination-analysis" element={<ProtectedRoute><RequireContacts><DestinationAnalysis /></RequireContacts></ProtectedRoute>} />
        </Routes>
      </CheckinProvider>
    </BrowserRouter>
  );
}

export default App;

/**
 * Main Application Component
 * Path: src/App.jsx
 * Description: Top-level view router managing session restoration, public landing page,
 * login & register authentication routes, globally mounted NotificationToast, and the main
 * responsive ChatPage workspace supporting React Router paths (/chats, /chats/:chatId, /notifications, /profile).
 */

import React from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import LandingPage from "./features/landing/LandingPage";
import AuthPage from "./features/auth/AuthPage";
import ChatPage from "./features/chat/ChatPage";
import NotificationToast from "./components/NotificationToast";

function App() {
  const { isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div
        style={{
          height: "100vh",
          height: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f7f8fc",
          color: "#171923",
          fontFamily:
            "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        <div
          style={{
            width: "68px",
            height: "68px",
            display: "grid",
            placeItems: "center",
            background: "linear-gradient(135deg, #7c5cff, #4430c9)",
            borderRadius: "20px",
            boxShadow: "0 16px 36px rgba(91, 66, 232, 0.28)",
            marginBottom: "1.25rem",
          }}
        >
          <span
            className="material-symbols-outlined"
            style={{
              fontSize: "34px",
              color: "#ffffff",
              animation: "chat-sidebar-shimmer 1.2s linear infinite",
            }}
          >
            forum
          </span>
        </div>

        <h2
          style={{
            margin: 0,
            fontSize: "20px",
            fontWeight: 850,
            color: "#171923",
            letterSpacing: "-0.03em",
          }}
        >
          Talkative
        </h2>

        <p
          style={{
            margin: "7px 0 0",
            fontSize: "13px",
            color: "#7b8497",
            fontWeight: 500,
          }}
        >
          Restoring your session...
        </p>
      </div>
    );
  }

  // Logged-in workspace routes
  if (isAuthenticated) {
    return (
      <>
        <Routes>
          <Route path="/" element={<Navigate to="/chats" replace />} />
          <Route path="/chats" element={<ChatPage />} />
          <Route path="/chats/:chatId" element={<ChatPage />} />
          <Route path="/notifications" element={<ChatPage />} />
          <Route path="/profile" element={<ChatPage />} />
          <Route path="*" element={<Navigate to="/chats" replace />} />
        </Routes>
        <NotificationToast />
      </>
    );
  }

  // Public views (Landing vs Auth)
  return (
    <Routes>
      <Route
        path="/login"
        element={<AuthPage initialMode="login" onBackToLanding={() => navigate("/")} />}
      />
      <Route
        path="/register"
        element={<AuthPage initialMode="register" onBackToLanding={() => navigate("/")} />}
      />
      <Route
        path="*"
        element={
          <LandingPage
            onNavigateAuth={(mode) => {
              if (mode === "login" || mode === "register") {
                navigate(`/${mode}`);
              } else {
                navigate("/");
              }
            }}
          />
        }
      />
    </Routes>
  );
}

export default App;

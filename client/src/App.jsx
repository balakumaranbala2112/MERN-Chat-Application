import { useEffect, useState } from "react";

import apiClient from "./api/apiClient";

function App() {
  const [apiStatus, setApiStatus] = useState({
    state: "loading",
    message: "Checking backend connection...",
  });

  useEffect(() => {
    let isActive = true;

    async function checkApiHealth() {
      try {
        const response = await apiClient.get("/health");

        if (!isActive) {
          return;
        }

        setApiStatus({
          state: "success",
          message: response.data.message,
        });
      } catch (error) {
        if (!isActive) {
          return;
        }

        setApiStatus({
          state: "error",
          message:
            error.response?.data?.message ||
            "Cannot connect to the backend server",
        });
      }
    }

    checkApiHealth();

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <main className="page">
      <section className="status-card">
        <p className="eyebrow">MERN + Socket.IO Learning Project</p>

        <h1>Talkative</h1>

        <p className="description">
          Stage 2 verifies the React-to-Express REST connection.
        </p>

        <div className={`status status--${apiStatus.state}`}>
          <span className="status__indicator" />

          <span>{apiStatus.message}</span>
        </div>

        <div className="architecture">
          <span>React</span>
          <span>→</span>
          <span>Axios</span>
          <span>→</span>
          <span>Express</span>
        </div>
      </section>
    </main>
  );
}

export default App;

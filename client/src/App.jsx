import { useAuth } from "./context/AuthContext";

import AuthPage from "./features/auth/AuthPage.jsx";

import ChatPage from "./features/chat/ChatPage.jsx";

function App() {
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <main className="loading-page">
        <p>Restoring your session...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return <ChatPage />;
}

export default App;

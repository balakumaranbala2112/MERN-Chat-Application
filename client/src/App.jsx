import { useAuth } from "./context/AuthContext";
import AuthPage from "./features/auth/AuthPage";

function App() {
  const { user, isLoading, isAuthenticated, logout } = useAuth();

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

  return (
    <main className="dashboard-page">
      <section className="dashboard-card">
        <p className="eyebrow">Authenticated user</p>

        <h1>Welcome, {user.name}</h1>

        <p>
          Your REST authentication flow is working. Chat features begin in the
          next stage.
        </p>

        <dl className="user-details">
          <div>
            <dt>User ID</dt>
            <dd>{user._id}</dd>
          </div>

          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
        </dl>

        <button type="button" className="secondary-button" onClick={logout}>
          Logout
        </button>
      </section>
    </main>
  );
}

export default App;

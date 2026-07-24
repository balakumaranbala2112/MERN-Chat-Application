import { useState } from "react";

import { useAuth } from "../../context/AuthContext";

const initialForm = {
  name: "",
  email: "",
  password: "",
};

function AuthPage() {
  const { login, register } = useAuth();

  const [mode, setMode] = useState("login");

  const [form, setForm] = useState(initialForm);

  const [error, setError] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setForm(initialForm);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setIsSubmitting(true);

    try {
      if (mode === "register") {
        await register({
          name: form.name,
          email: form.email,
          password: form.password,
        });
      } else {
        await login({
          email: form.email,
          password: form.password,
        });
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Authentication failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">
          <p className="eyebrow">MERN + Socket.IO</p>

          <h1>Talkative</h1>

          <p>Sign in before creating direct and group conversations.</p>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={
              mode === "login" ? "auth-tab auth-tab--active" : "auth-tab"
            }
            onClick={() => switchMode("login")}
          >
            Login
          </button>

          <button
            type="button"
            className={
              mode === "register" ? "auth-tab auth-tab--active" : "auth-tab"
            }
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <label>
              <span>Name</span>

              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Balakumaran"
                minLength={2}
                maxLength={60}
                required
              />
            </label>
          )}

          <label>
            <span>Email</span>

            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="bk@example.com"
              maxLength={120}
              required
            />
          </label>

          <label>
            <span>Password</span>

            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 6 characters"
              minLength={6}
              maxLength={128}
              required
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <button
            className="primary-button"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Please wait..."
              : mode === "register"
                ? "Create account"
                : "Login"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default AuthPage;

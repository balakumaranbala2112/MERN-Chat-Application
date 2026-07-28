import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import talkativeLogo from "../../assets/talkative-logo.png";
import env from "../../config/env";
import "./AuthPage.css";

export default function AuthPage({
  initialMode = "login",
  onBackToLanding,
}) {
  const { login, register, loginWithGoogle } = useAuth();

  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLogin = mode === "login";

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  useEffect(() => {
    if (!env.googleClientId) {
      return undefined;
    }

    let isSubscribed = true;
    let scriptElement = null;

    const initializeGoogle = () => {
      if (window.google && isSubscribed) {
        window.google.accounts.id.initialize({
          client_id: env.googleClientId,
          callback: async (response) => {
            if (!isSubscribed) return;

            const credential = String(response?.credential || "").trim();
            if (!credential) {
              setError("Google did not return a valid authentication credential.");
              return;
            }

            setError(null);
            setIsSubmitting(true);
            try {
              await loginWithGoogle(credential);
            } catch (err) {
              if (!isSubscribed) return;
              const message =
                err.response?.data?.message ||
                err.message ||
                "Google Sign-in failed. Please try again.";
              setError(message);
            } finally {
              if (isSubscribed) {
                setIsSubmitting(false);
              }
            }
          },
        });

        const btnElement = document.getElementById("google-signin-btn");
        if (btnElement) {
          const parentWidth = btnElement.parentElement
            ? btnElement.parentElement.clientWidth
            : 0;
          const targetWidth = Math.min(
            400,
            Math.max(200, parentWidth || 380),
          );

          window.google.accounts.id.renderButton(btnElement, {
            theme: "outline",
            size: "large",
            width: String(targetWidth),
            shape: "rectangular",
          });
        }
      }
    };

    if (window.google) {
      initializeGoogle();
    } else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = initializeGoogle;
      document.body.appendChild(script);
      scriptElement = script;
    }

    return () => {
      isSubscribed = false;
      if (scriptElement && scriptElement.parentNode) {
        scriptElement.parentNode.removeChild(scriptElement);
      }
    };
  }, [loginWithGoogle]);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    if (error) {
      setError(null);
    }
  }

  function changeMode(nextMode) {
    if (isSubmitting || nextMode === mode) {
      return;
    }

    setMode(nextMode);
    setError(null);
    setShowPassword(false);
  }

  function handleBack() {
    if (typeof onBackToLanding === "function") {
      onBackToLanding();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (isLogin) {
        await login({
          email: formData.email.trim(),
          password: formData.password,
        });
      } else {
        await register({
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
        });
      }
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Authentication failed. Please try again.";

      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="ap-shell">
      <div className="ap-glow ap-glow-one" aria-hidden="true" />
      <div className="ap-glow ap-glow-two" aria-hidden="true" />
      <div className="ap-grid" aria-hidden="true" />

      <header className="ap-topbar">
        <button
          type="button"
          className="ap-brand"
          onClick={handleBack}
          aria-label="Go to Talkative home"
        >
          <img
            src={talkativeLogo}
            alt="Talkative"
            className="ap-brand-logo"
          />
        </button>

        <button
          type="button"
          className="ap-back"
          onClick={handleBack}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to home</span>
        </button>
      </header>

      <section className="ap-layout">
        <section className="ap-showcase">
          <div className="ap-showcase-copy">
            <div className="ap-eyebrow">
              <span className="ap-live-dot" />
              Real-time team communication
            </div>

            <h1>
              One place for every
              <span> conversation.</span>
            </h1>

            <p>
              Direct messages, group conversations and shared moments—
              organized in a fast, focused workspace.
            </p>
          </div>

          <div className="ap-chat-preview" aria-hidden="true">
            <div className="ap-preview-orbit ap-preview-orbit-one" />
            <div className="ap-preview-orbit ap-preview-orbit-two" />

            <div className="ap-preview-window">
              <div className="ap-preview-header">
                <div className="ap-preview-person">
                  <div className="ap-avatar">AK</div>
                  <div>
                    <strong>Product team</strong>
                    <span>
                      <i />
                      4 members online
                    </span>
                  </div>
                </div>

                <div className="ap-preview-actions">
                  <span className="material-symbols-outlined">search</span>
                  <span className="material-symbols-outlined">more_horiz</span>
                </div>
              </div>

              <div className="ap-preview-messages">
                <div className="ap-preview-time">Today, 9:42 AM</div>

                <div className="ap-message-row">
                  <div className="ap-mini-avatar">M</div>
                  <div className="ap-message-copy">
                    <span>Maya</span>
                    <p>The new onboarding flow is ready for review.</p>
                  </div>
                </div>

                <div className="ap-message-row ap-message-row-self">
                  <div className="ap-message-copy">
                    <p>Perfect. I’ll test the mobile flow now.</p>
                    <small>Delivered</small>
                  </div>
                </div>

                <div className="ap-typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              <div className="ap-preview-composer">
                <span className="material-symbols-outlined">add_circle</span>
                <span className="ap-composer-placeholder">
                  Write a message...
                </span>
                <span className="material-symbols-outlined ap-send-icon">
                  arrow_upward
                </span>
              </div>
            </div>
          </div>

          <div className="ap-benefits">
            <div>
              <span className="material-symbols-outlined">bolt</span>
              <p>
                <strong>Instant delivery</strong>
                <small>Messages sync in real time</small>
              </p>
            </div>

            <div>
              <span className="material-symbols-outlined">shield_lock</span>
              <p>
                <strong>Secure access</strong>
                <small>Protected authentication flow</small>
              </p>
            </div>

            <div>
              <span className="material-symbols-outlined">groups</span>
              <p>
                <strong>Built for teams</strong>
                <small>Direct and group conversations</small>
              </p>
            </div>
          </div>
        </section>

        <section className="ap-auth-area">
          <div className="ap-panel">
            <div className="ap-panel-accent" aria-hidden="true" />

            <div className="ap-panel-heading">
              <span className="ap-mobile-kicker">
                {isLogin ? "Welcome back" : "Get started"}
              </span>

              <h2>
                {isLogin
                  ? "Continue to Talkative"
                  : "Create your Talkative account"}
              </h2>

              <p>
                {isLogin
                  ? "Enter your details to return to your conversations."
                  : "Use your details to create a new workspace account."}
              </p>
            </div>

            {error && (
              <div className="ap-error" role="alert">
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  error
                </span>
                <span>{error}</span>
              </div>
            )}

            <form
              className="ap-form"
              onSubmit={handleSubmit}
              noValidate
            >
              {!isLogin && (
                <div className="ap-field">
                  <label htmlFor="name">Full name</label>

                  <div className="ap-input-wrap">
                    <span
                      className="material-symbols-outlined ap-input-icon"
                      aria-hidden="true"
                    >
                      person
                    </span>

                    <input
                      id="name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Alex Chen"
                      value={formData.name}
                      onChange={handleChange}
                      disabled={isSubmitting}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="ap-field">
                <label htmlFor="email">Email address</label>

                <div className="ap-input-wrap">
                  <span
                    className="material-symbols-outlined ap-input-icon"
                    aria-hidden="true"
                  >
                    mail
                  </span>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>

              <div className="ap-field">
                <label htmlFor="password">Password</label>

                <div className="ap-input-wrap">
                  <span
                    className="material-symbols-outlined ap-input-icon"
                    aria-hidden="true"
                  >
                    lock
                  </span>

                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      isLogin ? "current-password" : "new-password"
                    }
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    required
                  />

                  <button
                    type="button"
                    className="ap-password-toggle"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    disabled={isSubmitting}
                  >
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              <button
                className="ap-submit"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span
                      className="material-symbols-outlined ap-spinner"
                      aria-hidden="true"
                    >
                      progress_activity
                    </span>
                    <span>
                      {isLogin
                        ? "Signing you in..."
                        : "Creating your account..."}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      {isLogin ? "Log in securely" : "Create account"}
                    </span>
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </>
                )}
              </button>
            </form>

            {env.googleClientId && (
              <>
                <div className="ap-oauth-divider">
                  <span />
                  <p>or</p>
                  <span />
                </div>

                <div className="ap-google-btn-wrapper">
                  <div id="google-signin-btn" />
                </div>
              </>
            )}

            <div className="ap-footer-action">
              <span>
                {isLogin
                  ? "New to Talkative?"
                  : "Already have an account?"}
              </span>
              <button
                type="button"
                className="ap-link-btn"
                onClick={() => changeMode(isLogin ? "register" : "login")}
                disabled={isSubmitting}
              >
                {isLogin ? "Sign up" : "Log in"}
              </button>
            </div>

            <div className="ap-security-note">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                verified_user
              </span>
              <span>Your credentials are sent through a protected connection.</span>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}

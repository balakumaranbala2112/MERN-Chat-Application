/**
 * User Profile Modal Component
 * Path: src/features/chat/UserProfileModal.jsx
 *
 * Premium account settings dialog matching the redesigned Talkative
 * chat workspace. Existing authentication and notification behavior
 * is preserved.
 */

import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import NotificationSettings from "../../components/NotificationSettings";
import "./UserProfileModal.css";

export default function UserProfileModal({
  isOpen,
  onClose,
}) {
  const {
    user,
    logout,
  } = useAuth();

  const [picError, setPicError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !user) {
    return null;
  }

  function getInitials(name) {
    if (!name) {
      return "U";
    }

    return name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  function handleLogout() {
    logout();
    onClose();
  }

  return (
    <div
      className="user-profile-backdrop"
      role="presentation"
      onMouseDown={handleBackdropClick}
    >
      <section
        className="user-profile-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-profile-title"
        aria-describedby="user-profile-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div
          className="user-profile-modal__grid"
          aria-hidden="true"
        />

        <div
          className="user-profile-modal__glow"
          aria-hidden="true"
        />

        <header className="user-profile-header">
          <div className="user-profile-header__identity">
            <div className="user-profile-header__icon">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                manage_accounts
              </span>
            </div>

            <div>
              <span className="user-profile-header__eyebrow">
                Your account
              </span>

              <h2 id="user-profile-title">
                Account settings
              </h2>

              <p id="user-profile-description">
                Review your profile and notification preferences.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="user-profile-close-btn"
            aria-label="Close account settings"
            title="Close"
            onClick={onClose}
          >
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              close
            </span>
          </button>
        </header>

        <div className="user-profile-body">
          <section className="user-profile-hero">
            <div
              className="user-profile-hero__pattern"
              aria-hidden="true"
            />

            <div className="user-profile-avatar-wrap">
              {user.pic && !picError ? (
                <img
                  src={user.pic}
                  alt={user.name}
                  className="user-profile-avatar"
                  referrerPolicy="no-referrer"
                  onError={() => setPicError(true)}
                />
              ) : (
                <div className="user-profile-avatar-placeholder">
                  {getInitials(user.name)}
                </div>
              )}

              <span
                className="user-profile-avatar-status"
                aria-label="Profile active"
                title="Profile active"
              />
            </div>

            <span className="user-profile-member-label">
              Talkative member
            </span>

            <h3 className="user-profile-name">
              {user.name}
            </h3>

            <p className="user-profile-email">
              {user.email}
            </p>

            <div className="user-profile-hero__badges">
              <span>
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                Secure account
              </span>

              <span>
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  chat
                </span>
                Real-time messaging
              </span>
            </div>
          </section>

          <section className="user-profile-section">
            <div className="user-profile-section__heading">
              <div className="user-profile-section__icon">
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  badge
                </span>
              </div>

              <div>
                <h3>Account details</h3>

                <p>
                  Information used to identify you in conversations.
                </p>
              </div>
            </div>

            <div className="user-profile-fields">
              <div className="user-profile-field">
                <div className="user-profile-field__icon">
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    person
                  </span>
                </div>

                <div className="user-profile-field__copy">
                  <span className="user-profile-field__label">
                    Full name
                  </span>

                  <strong className="user-profile-field__value">
                    {user.name}
                  </strong>
                </div>
              </div>

              <div className="user-profile-field">
                <div className="user-profile-field__icon">
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    mail
                  </span>
                </div>

                <div className="user-profile-field__copy">
                  <span className="user-profile-field__label">
                    Email address
                  </span>

                  <strong
                    className="user-profile-field__value"
                    title={user.email}
                  >
                    {user.email}
                  </strong>
                </div>
              </div>
            </div>
          </section>

          <section className="user-profile-section user-profile-notifications">
            <div className="user-profile-section__heading">
              <div className="user-profile-section__icon">
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  notifications_active
                </span>
              </div>

              <div>
                <h3>Notification preferences</h3>

                <p>
                  Manage message sounds and browser alerts.
                </p>
              </div>
            </div>

            <div className="user-profile-notifications__content">
              <NotificationSettings />
            </div>
          </section>

          <section className="user-profile-danger-zone">
            <div className="user-profile-danger-zone__copy">
              <div className="user-profile-danger-zone__icon">
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  logout
                </span>
              </div>

              <div>
                <h3>Sign out of Talkative</h3>

                <p>
                  End your authenticated session on this device.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="user-profile-logout-btn"
              onClick={handleLogout}
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                logout
              </span>

              <span>Sign out</span>
            </button>
          </section>

          <p className="user-profile-footer-note">
            Your account information is used only inside Talkative
            conversations and settings.
          </p>
        </div>
      </section>
    </div>
  );
}

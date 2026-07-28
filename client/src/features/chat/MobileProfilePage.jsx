/**
 * Mobile Profile Page Component
 * Path: src/features/chat/MobileProfilePage.jsx
 *
 * Premium mobile profile and settings screen matching the redesigned
 * Talkative chat workspace.
 */

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import NotificationSettings from "../../components/NotificationSettings";
import "./MobileProfilePage.css";

export default function MobileProfilePage() {
  const { user, logout } = useAuth();
  const [picError, setPicError] = useState(false);
  const navigate = useNavigate();

  if (!user) {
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

  return (
    <main className="mobile-profile-page">
      <div className="mobile-profile-page__grid" aria-hidden="true" />
      <div
        className="mobile-profile-page__glow mobile-profile-page__glow--top"
        aria-hidden="true"
      />
      <div
        className="mobile-profile-page__glow mobile-profile-page__glow--bottom"
        aria-hidden="true"
      />

      <header className="mobile-profile-header">
        <div className="mobile-profile-header__identity">
          <button
            type="button"
            className="mobile-profile-back-btn"
            aria-label="Back to conversations"
            title="Back to conversations"
            onClick={() => navigate("/chats")}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
          </button>

          <div>
            <span className="mobile-profile-header__eyebrow">
              Your account
            </span>

            <h1 className="mobile-profile-title">
              Profile &amp; settings
            </h1>
          </div>
        </div>

        <div
          className="mobile-profile-header__badge"
          aria-label="Secure account"
          title="Secure account"
        >
          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            verified_user
          </span>
        </div>
      </header>

      <div className="mobile-profile-body">
        <section className="mobile-profile-card">
          <div
            className="mobile-profile-card__pattern"
            aria-hidden="true"
          />

          <div className="mobile-profile-card__content">
            <div className="mobile-profile-avatar-wrap">
              {user.pic && !picError ? (
                <img
                  src={user.pic}
                  alt={user.name}
                  className="mobile-profile-avatar-xl"
                  referrerPolicy="no-referrer"
                  onError={() => setPicError(true)}
                />
              ) : (
                <div className="mobile-profile-avatar-placeholder-xl">
                  {getInitials(user.name)}
                </div>
              )}

              <span
                className="mobile-profile-avatar-status"
                aria-label="Profile active"
                title="Profile active"
              />
            </div>

            <span className="mobile-profile-card__label">
              Talkative member
            </span>

            <h2 className="mobile-profile-name">
              {user.name}
            </h2>

            <p className="mobile-profile-email">
              {user.email}
            </p>

            <div className="mobile-profile-card__meta">
              <span>
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  chat
                </span>
                Real-time messaging
              </span>

              <span>
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  shield_lock
                </span>
                Secure account
              </span>
            </div>
          </div>
        </section>

        <section className="mobile-profile-section">
          <div className="mobile-profile-section__heading">
            <div className="mobile-profile-section__icon">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                badge
              </span>
            </div>

            <div>
              <h2>Account details</h2>
              <p>Your profile information used across Talkative.</p>
            </div>
          </div>

          <div className="mobile-profile-fields">
            <div className="mobile-profile-field">
              <div className="mobile-profile-field__icon">
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  person
                </span>
              </div>

              <div className="mobile-profile-field__copy">
                <span className="mobile-profile-field__label">
                  Full name
                </span>

                <strong className="mobile-profile-field__value">
                  {user.name}
                </strong>
              </div>
            </div>

            <div className="mobile-profile-field">
              <div className="mobile-profile-field__icon">
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  mail
                </span>
              </div>

              <div className="mobile-profile-field__copy">
                <span className="mobile-profile-field__label">
                  Email address
                </span>

                <strong
                  className="mobile-profile-field__value"
                  title={user.email}
                >
                  {user.email}
                </strong>
              </div>
            </div>
          </div>
        </section>

        <section className="mobile-profile-section mobile-profile-notifications">
          <div className="mobile-profile-section__heading">
            <div className="mobile-profile-section__icon">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                notifications_active
              </span>
            </div>

            <div>
              <h2>Notification preferences</h2>
              <p>Control sounds and desktop notification access.</p>
            </div>
          </div>

          <div className="mobile-profile-notifications__content">
            <NotificationSettings />
          </div>
        </section>

        <section className="mobile-profile-danger-zone">
          <div className="mobile-profile-danger-zone__copy">
            <div className="mobile-profile-danger-zone__icon">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                logout
              </span>
            </div>

            <div>
              <h2>Sign out</h2>
              <p>End this session on the current device.</p>
            </div>
          </div>

          <button
            type="button"
            className="mobile-profile-logout-btn"
            onClick={logout}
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

        <p className="mobile-profile-footer-note">
          Your account information is used only to identify you inside
          Talkative conversations.
        </p>
      </div>
    </main>
  );
}

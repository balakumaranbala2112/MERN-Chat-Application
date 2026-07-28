/**
 * Notification Settings Component
 * Path: src/components/NotificationSettings.jsx
 *
 * Premium notification preferences panel matching the redesigned
 * Talkative profile, modal, and chat workspace.
 */

import React from "react";
import { useNotifications } from "../context/NotificationContext";
import "./NotificationSettings.css";

export default function NotificationSettings() {
  const {
    totalUnread,
    markAllRead,
    soundEnabled,
    soundReady,
    enableSound,
    disableSound,
    desktopSupported,
    desktopPermission,
    requestDesktopPermission,
  } = useNotifications();

  function handleSoundButton() {
    if (soundEnabled) {
      disableSound();
      return;
    }

    enableSound();
  }

  async function handleDesktopButton() {
    await requestDesktopPermission();
  }

  let desktopLabel = "Enable desktop alerts";
  let desktopDescription =
    "Show incoming-message alerts outside the Talkative tab.";
  let desktopIcon = "notifications";
  let desktopState = "available";

  if (!desktopSupported) {
    desktopLabel = "Desktop alerts unsupported";
    desktopDescription =
      "This browser or device does not support desktop notifications.";
    desktopIcon = "notifications_off";
    desktopState = "unsupported";
  } else if (desktopPermission === "granted") {
    desktopLabel = "Desktop alerts enabled";
    desktopDescription =
      "Browser notifications are allowed for incoming messages.";
    desktopIcon = "notifications_active";
    desktopState = "enabled";
  } else if (desktopPermission === "denied") {
    desktopLabel = "Desktop alerts blocked";
    desktopDescription =
      "Allow notifications from your browser settings to enable alerts.";
    desktopIcon = "notifications_paused";
    desktopState = "blocked";
  }

  const normalizedUnread = Math.max(
    0,
    Number(totalUnread) || 0,
  );

  const soundDescription = soundEnabled
    ? soundReady
      ? "Message sounds are active and ready."
      : "Interact with the page once to unlock browser audio."
    : "Incoming messages will arrive without a notification sound.";

  return (
    <section
      className="notification-settings"
      aria-labelledby="notification-settings-title"
    >
      <div
        className="notification-settings__grid"
        aria-hidden="true"
      />

      <header className="notification-settings__heading">
        <div className="notification-settings__heading-copy">
          <span
            className="material-symbols-outlined notification-settings__heading-icon"
            aria-hidden="true"
          >
            tune
          </span>

          <div>
            <span
              id="notification-settings-title"
              className="notification-settings-title"
            >
              Notification preferences
            </span>

            <span className="notification-settings-subtitle">
              {normalizedUnread} unread{" "}
              {normalizedUnread === 1 ? "message" : "messages"}
            </span>
          </div>
        </div>

        {normalizedUnread > 0 && (
          <button
            type="button"
            className="notification-clear-button"
            onClick={markAllRead}
          >
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              done_all
            </span>

            <span>Mark all read</span>
          </button>
        )}
      </header>

      <div className="notification-settings__summary">
        <div className="notification-settings__summary-icon">
          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            inbox
          </span>
        </div>

        <div>
          <strong>
            {normalizedUnread > 0
              ? `${normalizedUnread} unread ${normalizedUnread === 1
                ? "message"
                : "messages"
              }`
              : "You are all caught up"}
          </strong>

          <span>
            {normalizedUnread > 0
              ? "Review your conversations or clear all unread indicators."
              : "New message notifications will appear here automatically."}
          </span>
        </div>

        <span
          className={`notification-settings__summary-badge ${normalizedUnread > 0 ? "has-unread" : "is-clear"
            }`}
        >
          {normalizedUnread > 99 ? "99+" : normalizedUnread}
        </span>
      </div>

      <div className="notification-settings__list">
        <article className="notification-setting-card">
          <div
            className={`notification-setting-card__icon ${soundEnabled ? "is-enabled" : ""
              }`}
          >
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              {soundEnabled ? "volume_up" : "volume_off"}
            </span>
          </div>

          <div className="notification-setting-card__copy">
            <div className="notification-setting-card__title-row">
              <h3>Sound alerts</h3>

              <span
                className={`notification-setting-status ${soundEnabled ? "is-enabled" : "is-disabled"
                  }`}
              >
                <i />
                {soundEnabled ? "Enabled" : "Disabled"}
              </span>
            </div>

            <p>{soundDescription}</p>

            {soundEnabled && !soundReady && (
              <div className="notification-setting-note">
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  info
                </span>

                <span>
                  Click or tap anywhere once to unlock browser audio.
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            className={`notification-setting-toggle ${soundEnabled ? "is-active" : ""
              }`}
            role="switch"
            aria-checked={soundEnabled}
            aria-label={
              soundEnabled
                ? "Disable notification sounds"
                : "Enable notification sounds"
            }
            title={
              soundEnabled
                ? "Disable notification sounds"
                : "Enable notification sounds"
            }
            onClick={handleSoundButton}
          >
            <span className="notification-setting-toggle__thumb" />
          </button>
        </article>

        <article
          className={`notification-setting-card notification-setting-card--desktop is-${desktopState}`}
        >
          <div
            className={`notification-setting-card__icon is-${desktopState}`}
          >
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              {desktopIcon}
            </span>
          </div>

          <div className="notification-setting-card__copy">
            <div className="notification-setting-card__title-row">
              <h3>Browser notifications</h3>

              <span
                className={`notification-setting-status is-${desktopState}`}
              >
                <i />
                {desktopPermission === "granted"
                  ? "Enabled"
                  : desktopPermission === "denied"
                    ? "Blocked"
                    : !desktopSupported
                      ? "Unsupported"
                      : "Available"}
              </span>
            </div>

            <p>{desktopDescription}</p>
          </div>

          <button
            type="button"
            className="notification-btn-sm"
            disabled={
              !desktopSupported ||
              desktopPermission === "granted" ||
              desktopPermission === "denied"
            }
            onClick={handleDesktopButton}
          >
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              {desktopPermission === "granted"
                ? "check"
                : desktopPermission === "denied"
                  ? "block"
                  : !desktopSupported
                    ? "devices_off"
                    : "notifications"}
            </span>

            <span>{desktopLabel}</span>
          </button>
        </article>
      </div>

      <footer className="notification-settings__footer">
        <span
          className="material-symbols-outlined"
          aria-hidden="true"
        >
          shield_lock
        </span>

        <span>
          Notification preferences are stored for your current browser.
        </span>
      </footer>
    </section>
  );
}

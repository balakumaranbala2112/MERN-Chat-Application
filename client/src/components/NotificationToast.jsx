/**
 * Notification Toast Component
 * Path: src/components/NotificationToast.jsx
 *
 * Premium global notification toast matching the redesigned Talkative
 * chat workspace. Existing NotificationContext behavior is preserved.
 */

import React, { useState } from "react";
import { useNotifications } from "../context/NotificationContext";
import "./NotificationToast.css";

export default function NotificationToast() {
  const {
    toast,
    dismissToast,
    setActiveChatId,
  } = useNotifications();

  const [picError, setPicError] = useState(false);

  React.useEffect(() => {
    setPicError(false);
  }, [toast?.id]);

  if (!toast) {
    return null;
  }

  const senderName =
    toast.senderName ||
    toast.sender?.name ||
    "New message";

  const content =
    toast.content ||
    toast.message ||
    "You received a new message.";

  const senderAvatar =
    toast.senderPic ||
    toast.senderAvatar ||
    toast.sender?.pic ||
    null;

  function getInitials(name) {
    if (!name) {
      return "N";
    }

    return name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }

  function handleOpen() {
    if (toast.chatId) {
      setActiveChatId(toast.chatId);
    }

    dismissToast();
  }

  return (
    <aside
      className="notification-toast"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <div
        className="notification-toast__grid"
        aria-hidden="true"
      />

      <button
        type="button"
        className="notification-toast__content"
        onClick={handleOpen}
        aria-label={`Open message from ${senderName}`}
      >
        <span className="notification-toast__avatar-wrap">
          {senderAvatar && !picError ? (
            <img
              src={senderAvatar}
              alt={senderName}
              className="notification-toast__avatar"
              referrerPolicy="no-referrer"
              onError={() => setPicError(true)}
            />
          ) : (
            <span className="notification-toast__avatar-placeholder">
              {getInitials(senderName)}
            </span>
          )}

          <span
            className="notification-toast__status-dot"
            aria-hidden="true"
          />
        </span>

        <span className="notification-toast__copy">
          <span className="notification-toast__eyebrow">
            New message
          </span>

          <strong>{senderName}</strong>

          <span className="notification-toast__message">
            {content}
          </span>
        </span>

        <span
          className="material-symbols-outlined notification-toast__open-icon"
          aria-hidden="true"
        >
          arrow_forward
        </span>
      </button>

      <button
        type="button"
        className="notification-toast__close"
        aria-label="Dismiss notification"
        title="Dismiss"
        onClick={dismissToast}
      >
        <span
          className="material-symbols-outlined"
          aria-hidden="true"
        >
          close
        </span>
      </button>

      <span
        className="notification-toast__progress"
        aria-hidden="true"
      />
    </aside>
  );
}

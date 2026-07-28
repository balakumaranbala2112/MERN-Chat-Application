/**
 * Notifications Drawer Component
 * Path: src/features/chat/NotificationsDrawer.jsx
 *
 * Premium responsive notification drawer matching the redesigned Talkative
 * workspace. Existing NotificationContext behavior is preserved.
 */

import React, { useEffect, useMemo, useState } from "react";
import { useNotifications } from "../../context/NotificationContext";
import "./NotificationsDrawer.css";

export default function NotificationsDrawer({
  isOpen,
  onClose,
}) {
  const {
    notifications,
    setActiveChatId,
    markAllRead,
    totalUnread,
  } = useNotifications();

  const [imageErrors, setImageErrors] = useState({});

  const notificationList = useMemo(() => {
    return Array.isArray(notifications)
      ? notifications
      : [];
  }, [notifications]);

  const normalizedUnreadCount = Math.max(
    0,
    Number(totalUnread) || 0,
  );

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

  if (!isOpen) {
    return null;
  }

  function getInitials(name) {
    if (!name) {
      return "T";
    }

    return name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }

  function formatNotificationTime(value) {
    if (!value) {
      return "Just now";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Just now";
    }

    const now = new Date();
    const difference = now.getTime() - date.getTime();

    if (difference >= 0 && difference < 60 * 1000) {
      return "Just now";
    }

    if (difference >= 0 && difference < 60 * 60 * 1000) {
      const minutes = Math.max(
        1,
        Math.floor(difference / (60 * 1000)),
      );

      return `${minutes} min ago`;
    }

    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    if (isYesterday) {
      return "Yesterday";
    }

    return date.toLocaleDateString([], {
      day: "2-digit",
      month: "short",
    });
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  function handleSelectNotification(notification) {
    if (notification.chatId) {
      setActiveChatId(notification.chatId);
    }

    onClose();
  }

  return (
    <div
      className="notifications-drawer-backdrop"
      role="presentation"
      onMouseDown={handleBackdropClick}
    >
      <aside
        className="notifications-drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notifications-drawer-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div
          className="notifications-drawer-panel__grid"
          aria-hidden="true"
        />

        <div
          className="notifications-drawer-panel__glow"
          aria-hidden="true"
        />

        <header className="notifications-drawer-header">
          <div className="notifications-drawer-header__identity">
            <div className="notifications-drawer-header__icon">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                notifications
              </span>
            </div>

            <div>
              <span className="notifications-drawer-eyebrow">
                Activity centre
              </span>

              <h2 id="notifications-drawer-title">
                Notifications
              </h2>

              <p>
                {normalizedUnreadCount} unread{" "}
                {normalizedUnreadCount === 1
                  ? "message"
                  : "messages"}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="notifications-drawer-close"
            aria-label="Close notifications"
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

        <div className="notifications-drawer-toolbar">
          <div className="notifications-drawer-summary">
            <span
              className={`notifications-drawer-summary__badge ${normalizedUnreadCount > 0
                ? "has-unread"
                : "is-clear"
                }`}
            >
              {normalizedUnreadCount > 99
                ? "99+"
                : normalizedUnreadCount}
            </span>

            <div>
              <strong>
                {normalizedUnreadCount > 0
                  ? "Messages need your attention"
                  : "You are all caught up"}
              </strong>

              <span>
                {normalizedUnreadCount > 0
                  ? "Open a notification to jump to its conversation."
                  : "New message activity will appear here."}
              </span>
            </div>
          </div>

          {normalizedUnreadCount > 0 && (
            <button
              type="button"
              className="notifications-drawer-mark-read"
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
        </div>

        <div className="notifications-drawer-body">
          <div className="notifications-drawer-list-heading">
            <div>
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                inbox
              </span>

              <span>Recent activity</span>
            </div>

            <small>
              {notificationList.length}{" "}
              {notificationList.length === 1
                ? "notification"
                : "notifications"}
            </small>
          </div>

          {notificationList.length === 0 ? (
            <div className="notifications-drawer-empty">
              <div className="notifications-drawer-empty__visual">
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  notifications_none
                </span>
              </div>

              <h3>No notifications yet</h3>

              <p>
                Incoming message notifications will appear here in
                real time.
              </p>

              <button
                type="button"
                onClick={onClose}
              >
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  chat
                </span>

                Continue messaging
              </button>
            </div>
          ) : (
            <div className="notifications-drawer-list">
              {notificationList.map((notification, index) => {
                const notificationId =
                  notification.id ||
                  notification._id ||
                  `${notification.chatId || "notification"}-${index}`;

                const senderName =
                  notification.senderName ||
                  notification.sender?.name ||
                  "Teammate";

                const senderAvatar =
                  notification.senderPic ||
                  notification.senderAvatar ||
                  notification.sender?.pic ||
                  null;

                const content =
                  notification.content ||
                  notification.message ||
                  "Sent you a new message.";

                const isUnread =
                  notification.read === false ||
                  notification.isRead === false;

                return (
                  <button
                    key={notificationId}
                    type="button"
                    className={`notifications-drawer-card ${isUnread ? "is-unread" : ""
                      }`}
                    onClick={() =>
                      handleSelectNotification(notification)
                    }
                  >
                    {isUnread && (
                      <span
                        className="notifications-drawer-card__indicator"
                        aria-hidden="true"
                      />
                    )}

                    <span className="notifications-drawer-avatar-wrap">
                      {senderAvatar && !imageErrors[notification.id || notificationId] ? (
                        <img
                          src={senderAvatar}
                          alt={senderName}
                          className="notifications-drawer-avatar"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImageErrors((prev) => ({
                              ...prev,
                              [notification.id || notificationId]: true,
                            }))
                          }
                        />
                      ) : (
                        <span className="notifications-drawer-avatar-placeholder">
                          {getInitials(senderName)}
                        </span>
                      )}

                      <span
                        className="notifications-drawer-avatar-status"
                        aria-hidden="true"
                      >
                        <span className="material-symbols-outlined">
                          chat
                        </span>
                      </span>
                    </span>

                    <span className="notifications-drawer-card__content">
                      <span className="notifications-drawer-card__top">
                        <strong>{senderName}</strong>

                        <time
                          dateTime={
                            notification.createdAt || undefined
                          }
                        >
                          {formatNotificationTime(
                            notification.createdAt,
                          )}
                        </time>
                      </span>

                      <span className="notifications-drawer-card__message">
                        {content}
                      </span>

                      <span className="notifications-drawer-card__footer">
                        <span>
                          {isUnread ? "Unread message" : "Message"}
                        </span>

                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          arrow_forward
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <footer className="notifications-drawer-footer">
          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            bolt
          </span>

          <span>
            Notifications update instantly while Talkative is connected.
          </span>
        </footer>
      </aside>
    </div>
  );
}

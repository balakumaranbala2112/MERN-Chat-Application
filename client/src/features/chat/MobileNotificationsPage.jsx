/**
 * Mobile Notifications Page Component
 * Path: src/features/chat/MobileNotificationsPage.jsx
 *
 * Premium full-width mobile notifications screen matching the redesigned
 * Talkative workspace. Existing notification and routing behavior is preserved.
 */

import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../../context/NotificationContext";
import "./MobileNotificationsPage.css";

export default function MobileNotificationsPage({
  onSelectChat,
}) {
  const navigate = useNavigate();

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

  function handleSelectNotification(notification) {
    if (!notification.chatId) {
      return;
    }

    setActiveChatId(notification.chatId);

    if (onSelectChat) {
      onSelectChat(notification.chatId);
    }

    navigate(`/chats/${notification.chatId}`);
  }

  return (
    <main className="mobile-notifications-page">
      <div
        className="mobile-notifications-page__grid"
        aria-hidden="true"
      />

      <div
        className="mobile-notifications-page__glow mobile-notifications-page__glow--top"
        aria-hidden="true"
      />

      <div
        className="mobile-notifications-page__glow mobile-notifications-page__glow--bottom"
        aria-hidden="true"
      />

      <header className="mobile-notifications-header">
        <div className="mobile-notifications-header__identity">
          <button
            type="button"
            className="mobile-notifications-back-btn"
            aria-label="Back to conversations"
            title="Back to conversations"
            onClick={() => navigate("/chats")}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
          </button>

          <div>
            <span className="mobile-notifications-eyebrow">
              Activity centre
            </span>

            <div className="mobile-notifications-title-row">
              <h1 className="mobile-notifications-title">
                Notifications
              </h1>

              {normalizedUnreadCount > 0 && (
                <span
                  className="mobile-notifications-title-badge"
                  title={`${normalizedUnreadCount} unread ${normalizedUnreadCount === 1
                      ? "message"
                      : "messages"
                    }`}
                >
                  {normalizedUnreadCount > 99
                    ? "99+"
                    : normalizedUnreadCount}
                </span>
              )}
            </div>

            <p className="mobile-notifications-subtitle">
              {normalizedUnreadCount} unread{" "}
              {normalizedUnreadCount === 1
                ? "message"
                : "messages"}
            </p>
          </div>
        </div>

        {normalizedUnreadCount > 0 && (
          <button
            type="button"
            className="mobile-notifications-mark-read"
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

      <div className="mobile-notifications-body">
        <section className="mobile-notifications-summary">
          <div className="mobile-notifications-summary__icon">
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              inbox
            </span>
          </div>

          <div className="mobile-notifications-summary__copy">
            <strong>
              {normalizedUnreadCount > 0
                ? "Messages need your attention"
                : "You are all caught up"}
            </strong>

            <span>
              {normalizedUnreadCount > 0
                ? "Open a notification to jump directly to its conversation."
                : "New message activity will appear here automatically."}
            </span>
          </div>

          <span
            className={`mobile-notifications-summary__badge ${normalizedUnreadCount > 0
                ? "has-unread"
                : "is-clear"
              }`}
          >
            {normalizedUnreadCount > 99
              ? "99+"
              : normalizedUnreadCount}
          </span>
        </section>

        <div className="mobile-notifications-list-heading">
          <div>
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              notifications_active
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
          <section className="mobile-notifications-empty">
            <div className="mobile-notifications-empty__visual">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                notifications_none
              </span>
            </div>

            <h2>No notifications yet</h2>

            <p>
              Incoming message notifications will appear here in
              real time while Talkative is connected.
            </p>

            <button
              type="button"
              onClick={() => navigate("/chats")}
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                chat
              </span>

              <span>Go to conversations</span>
            </button>
          </section>
        ) : (
          <div className="mobile-notifications-list">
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
                notification.isRead === false ||
                (
                  notification.read == null &&
                  notification.isRead == null
                );

              return (
                <button
                  key={notificationId}
                  type="button"
                  className={`mobile-notification-item ${isUnread ? "is-unread" : ""
                    }`}
                  disabled={!notification.chatId}
                  onClick={() =>
                    handleSelectNotification(notification)
                  }
                >
                  {isUnread && (
                    <span
                      className="mobile-notification-item__indicator"
                      aria-hidden="true"
                    />
                  )}

                  <span className="mobile-notification-avatar-wrap">
                    {senderAvatar && !imageErrors[notification.id] ? (
                      <img
                        src={senderAvatar}
                        alt={senderName}
                        className="mobile-notification-avatar"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setImageErrors((prev) => ({
                            ...prev,
                            [notification.id]: true,
                          }))
                        }
                      />
                    ) : (
                      <span className="mobile-notification-avatar-placeholder">
                        {getInitials(senderName)}
                      </span>
                    )}

                    <span
                      className="mobile-notification-avatar-status"
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined">
                        chat
                      </span>
                    </span>
                  </span>

                  <span className="mobile-notification-content">
                    <span className="mobile-notification-top">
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

                    <span className="mobile-notification-message">
                      {content}
                    </span>

                    <span className="mobile-notification-footer">
                      <span>
                        {isUnread
                          ? "Unread message"
                          : "Message"}
                      </span>

                      {notification.chatId && (
                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          arrow_forward
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <footer className="mobile-notifications-footer-note">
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
      </div>
    </main>
  );
}

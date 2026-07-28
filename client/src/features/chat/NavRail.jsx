/**
 * Side Navigation Rail Component
 * Path: src/features/chat/NavRail.jsx
 *
 * Premium desktop navigation rail matching the redesigned Talkative
 * chat workspace. Existing actions and state remain unchanged.
 */

import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import talkativeLogo from "../../assets/talkative-logo.png";
import "./NavRail.css";

export default function NavRail({
  activeTab = "chats",
  onTabChange,
  onOpenProfile,
  onOpenNotifications,
  onTriggerComingSoon,
  unreadCount = 0,
}) {
  const { user } = useAuth();
  const [picError, setPicError] = useState(false);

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

  function handleChatsClick() {
    if (onTabChange) {
      onTabChange("chats");
    }
  }

  function handleContactsClick() {
    if (onTriggerComingSoon) {
      onTriggerComingSoon({
        title: "Contacts Directory",
        description:
          "The dedicated contacts list is under development. Search workspace users through the New Chat button.",
        icon: "contacts",
      });
    }
  }

  function handleNotificationsClick() {
    if (onOpenNotifications) {
      onOpenNotifications();
    }
  }

  function handleProfileClick() {
    if (onOpenProfile) {
      onOpenProfile();
    }
  }

  const normalizedUnreadCount = Math.max(
    0,
    Number(unreadCount) || 0,
  );

  const unreadLabel =
    normalizedUnreadCount > 99
      ? "99+"
      : String(normalizedUnreadCount);

  return (
    <nav
      className="nav-rail"
      aria-label="Talkative workspace navigation"
    >
      <div className="nav-rail__grid" aria-hidden="true" />
      <div className="nav-rail__glow" aria-hidden="true" />

      <button
        type="button"
        className="nav-rail-logo"
        title="Talkative Messenger"
        aria-label="Talkative Messenger"
        onClick={handleChatsClick}
      >
        <span className="nav-rail-logo__surface">
          <img
            src={talkativeLogo}
            alt="Talkative"
          />
        </span>
      </button>

      <div className="nav-rail-divider" aria-hidden="true" />

      <div className="nav-rail-menu">
        <button
          type="button"
          aria-label="Chats"
          aria-current={activeTab === "chats" ? "page" : undefined}
          className={`nav-rail-item ${activeTab === "chats" ? "active" : ""
            }`}
          data-label="Chats"
          title="Chats"
          onClick={handleChatsClick}
        >
          <span
            className={`material-symbols-outlined ${activeTab === "chats" ? "fill-1" : ""
              }`}
            aria-hidden="true"
          >
            chat
          </span>

          {normalizedUnreadCount > 0 && (
            <span
              className="nav-rail-badge"
              aria-label={`${normalizedUnreadCount} unread ${normalizedUnreadCount === 1
                  ? "message"
                  : "messages"
                }`}
            >
              {unreadLabel}
            </span>
          )}
        </button>

        <button
          type="button"
          aria-label="Contacts"
          className={`nav-rail-item ${activeTab === "contacts" ? "active" : ""
            }`}
          data-label="Contacts"
          title="Contacts"
          onClick={handleContactsClick}
        >
          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            contacts
          </span>
        </button>

        <button
          type="button"
          aria-label="Notifications"
          className={`nav-rail-item ${activeTab === "notifications" ? "active" : ""
            }`}
          data-label="Notifications"
          title="Notifications"
          onClick={handleNotificationsClick}
        >
          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            notifications
          </span>

          {normalizedUnreadCount > 0 && (
            <span
              className="nav-rail-notification-dot"
              aria-hidden="true"
            />
          )}
        </button>

        <button
          type="button"
          aria-label="Settings and profile"
          className={`nav-rail-item ${activeTab === "settings" ? "active" : ""
            }`}
          data-label="Settings"
          title="Settings & Profile"
          onClick={handleProfileClick}
        >
          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            settings
          </span>
        </button>
      </div>

      <div className="nav-rail-footer">
        <div
          className="nav-rail-footer__status"
          title="Connected securely"
          aria-label="Connected securely"
        >
          <span />
        </div>

        <button
          type="button"
          aria-label="Open user profile"
          className="nav-rail-avatar-btn"
          data-label={user?.name || "Profile"}
          title={user?.name || "Profile"}
          onClick={handleProfileClick}
        >
          <span className="nav-rail-avatar-ring">
            {user?.pic && !picError ? (
              <img
                src={user.pic}
                alt={user.name}
                className="nav-rail-avatar-img"
                referrerPolicy="no-referrer"
                onError={() => setPicError(true)}
              />
            ) : (
              <span className="nav-rail-avatar-placeholder">
                {getInitials(user?.name)}
              </span>
            )}

            <span
              className="nav-rail-avatar-status"
              aria-label="Online"
              title="Online"
            />
          </span>
        </button>
      </div>
    </nav>
  );
}

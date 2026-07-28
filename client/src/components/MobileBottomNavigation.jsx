/**
 * Mobile Bottom Navigation Component
 * Path: src/components/MobileBottomNavigation.jsx
 *
 * Premium fixed mobile navigation matching the redesigned Talkative
 * chat workspace. Existing routes, unread counts, and tab callbacks
 * are preserved.
 */

import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useNotifications } from "../context/NotificationContext";
import "./MobileBottomNavigation.css";

const NAV_ITEMS = [
  {
    id: "chats",
    label: "Chats",
    icon: "chat",
    to: "/chats",
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: "notifications",
    to: "/notifications",
  },
  {
    id: "profile",
    label: "Profile",
    icon: "person",
    to: "/profile",
  },
];

export default function MobileBottomNavigation({
  activeTab,
  onTabChange,
}) {
  const location = useLocation();
  const {
    totalUnread,
    notifications,
  } = useNotifications();

  const unreadChatCount = Math.max(
    0,
    Number(totalUnread) || 0,
  );

  const unreadNotificationCount = Array.isArray(notifications)
    ? notifications.reduce((count, notification) => {
      return count + (notification?.read ? 0 : 1);
    }, 0)
    : 0;

  const path = location.pathname;

  const activeStates = {
    chats:
      activeTab === "chats" ||
      path === "/" ||
      path === "/chats" ||
      path.startsWith("/chats/"),

    notifications:
      activeTab === "notifications" ||
      path === "/notifications" ||
      path.startsWith("/notifications/"),

    profile:
      activeTab === "profile" ||
      path === "/profile" ||
      path.startsWith("/profile/"),
  };

  function formatBadge(count) {
    return count > 99 ? "99+" : String(count);
  }

  function getBadgeCount(itemId) {
    if (itemId === "chats") {
      return unreadChatCount;
    }

    if (itemId === "notifications") {
      return unreadNotificationCount;
    }

    return 0;
  }

  function handleTabClick(tabId) {
    if (onTabChange) {
      onTabChange(tabId);
    }
  }

  return (
    <nav
      className="mobile-bottom-nav"
      aria-label="Primary mobile navigation"
    >
      <div
        className="mobile-bottom-nav__background"
        aria-hidden="true"
      />

      <div className="mobile-bottom-nav__inner">
        {NAV_ITEMS.map((item) => {
          const isActive = Boolean(activeStates[item.id]);
          const badgeCount = getBadgeCount(item.id);

          return (
            <NavLink
              key={item.id}
              to={item.to}
              className={`mobile-nav-item ${isActive ? "active" : ""
                }`}
              aria-current={isActive ? "page" : undefined}
              onClick={() => handleTabClick(item.id)}
            >
              <span
                className="mobile-nav-active-surface"
                aria-hidden="true"
              />

              <span className="mobile-nav-icon-wrap">
                <span
                  className={`material-symbols-outlined ${isActive ? "fill-1" : ""
                    }`}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>

                {badgeCount > 0 && (
                  <span
                    className="mobile-nav-badge"
                    aria-label={`${badgeCount} unread ${item.id === "chats"
                        ? badgeCount === 1
                          ? "message"
                          : "messages"
                        : badgeCount === 1
                          ? "notification"
                          : "notifications"
                      }`}
                  >
                    {formatBadge(badgeCount)}
                  </span>
                )}
              </span>

              <span className="mobile-nav-label">
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

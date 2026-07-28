/**
 * Chat Sidebar Component
 * Path: src/features/chat/ChatSidebar.jsx
 *
 * Premium responsive conversation sidebar matching the redesigned Talkative
 * workspace. Existing backend search, filters, presence, unread counts,
 * direct-chat access, and chat-selection behavior are preserved.
 */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/NotificationContext";
import { useSocket } from "../../context/SocketContext";
import { searchUsers } from "../../api/userApi";
import {
  getChatSubtitle,
  getChatTitle,
  getDirectChatPartner,
} from "./chat.utils";
import "./ChatSidebar.css";

const FILTERS = [
  {
    value: "all",
    label: "All",
  },
  {
    value: "unread",
    label: "Unread",
  },
  {
    value: "groups",
    label: "Groups",
  },
];

export default function ChatSidebar({
  chats = [],
  activeChatId,
  onSelectChat,
  onOpenNewChat,
  onOpenCreateGroup,
  onAccessDirectChat,
  isLoadingChats = false,
}) {
  const { user } = useAuth();
  const { isUserOnline } = useSocket();
  const { getUnreadCount } = useNotifications();

  const [searchTerm, setSearchTerm] = useState("");
  const [imageErrors, setImageErrors] = useState({});
  const [filter, setFilter] = useState("all");
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const hasActiveSearch = normalizedSearch.length >= 2;

  useEffect(() => {
    const trimmedSearch = searchTerm.trim();

    if (trimmedSearch.length < 2) {
      setUserSearchResults([]);
      setIsSearchingUsers(false);
      return undefined;
    }

    let isActive = true;

    const timer = window.setTimeout(async () => {
      try {
        setIsSearchingUsers(true);

        const results = await searchUsers(trimmedSearch);

        if (isActive) {
          setUserSearchResults(Array.isArray(results) ? results : []);
        }
      } catch (error) {
        if (isActive) {
          console.error("Failed to search users:", error);
          setUserSearchResults([]);
        }
      } finally {
        if (isActive) {
          setIsSearchingUsers(false);
        }
      }
    }, 300);

    return () => {
      isActive = false;
      window.clearTimeout(timer);
    };
  }, [searchTerm]);

  const resolveUnreadCount = useCallback(
    (chat) => {
      if (!chat?._id) {
        return 0;
      }

      if (typeof getUnreadCount === "function") {
        return Number(getUnreadCount(chat._id)) || 0;
      }

      return Number(chat.unreadCount) || 0;
    },
    [getUnreadCount],
  );

  const unreadChatCount = useMemo(() => {
    return chats.reduce((total, chat) => {
      return total + (resolveUnreadCount(chat) > 0 ? 1 : 0);
    }, 0);
  }, [chats, resolveUnreadCount]);

  const groupChatCount = useMemo(() => {
    return chats.reduce((total, chat) => {
      return total + (chat?.isGroupChat ? 1 : 0);
    }, 0);
  }, [chats]);

  const filteredChats = useMemo(() => {
    return chats.filter((chat) => {
      const title = getChatTitle(chat, user?._id).toLowerCase();
      const subtitle = getChatSubtitle(chat).toLowerCase();

      const matchesSearch =
        !normalizedSearch ||
        title.includes(normalizedSearch) ||
        subtitle.includes(normalizedSearch);

      if (!matchesSearch) {
        return false;
      }

      const unreadCount = resolveUnreadCount(chat);

      if (filter === "unread") {
        return unreadCount > 0;
      }

      if (filter === "groups") {
        return Boolean(chat.isGroupChat);
      }

      return true;
    });
  }, [
    chats,
    filter,
    normalizedSearch,
    user?._id,
    resolveUnreadCount,
  ]);

  function getInitials(name) {
    if (!name) {
      return "C";
    }

    return name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }

  function formatChatTime(value) {
    if (!value) {
      return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    const now = new Date();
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

  function getFilterCount(filterValue) {
    if (filterValue === "unread") {
      return unreadChatCount;
    }

    if (filterValue === "groups") {
      return groupChatCount;
    }

    return chats.length;
  }

  function clearSearch() {
    setSearchTerm("");
    setUserSearchResults([]);
    setIsSearchingUsers(false);
  }

  async function handleAccessUser(userId) {
    if (!userId || !onAccessDirectChat) {
      return;
    }

    await onAccessDirectChat(userId);
    clearSearch();
  }

  function handleSelectChat(chatId) {
    if (onSelectChat) {
      onSelectChat(chatId);
    }
  }

  return (
    <aside className="chat-sidebar">
      <div className="chat-sidebar__grid" aria-hidden="true" />
      <div className="chat-sidebar__glow" aria-hidden="true" />

      <header className="chat-sidebar-header">
        <div className="chat-sidebar-top-row">
          <div className="chat-sidebar-heading">
            <span className="chat-sidebar-eyebrow">
              Workspace
            </span>

            <div className="chat-sidebar-title-row">
              <h1 className="chat-sidebar-title">
                Messages
              </h1>

              {unreadChatCount > 0 && (
                <span
                  className="chat-sidebar-title-badge"
                  title={`${unreadChatCount} unread ${unreadChatCount === 1
                      ? "conversation"
                      : "conversations"
                    }`}
                >
                  {unreadChatCount > 99
                    ? "99+"
                    : unreadChatCount}
                </span>
              )}
            </div>
          </div>

          <div className="chat-sidebar-actions">
            <button
              type="button"
              className="chat-sidebar-icon-btn"
              title="New direct chat"
              aria-label="Start a new direct chat"
              onClick={onOpenNewChat}
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                edit_square
              </span>
            </button>

            <button
              type="button"
              className="chat-sidebar-icon-btn chat-sidebar-icon-btn--primary"
              title="Create group chat"
              aria-label="Create a group chat"
              onClick={onOpenCreateGroup}
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                group_add
              </span>
            </button>
          </div>
        </div>

        <div className="chat-sidebar-search-wrap">
          <span
            className="material-symbols-outlined chat-sidebar-search-icon"
            aria-hidden="true"
          >
            search
          </span>

          <input
            className="chat-sidebar-search-input"
            placeholder="Search chats or teammates..."
            type="search"
            value={searchTerm}
            aria-label="Search chats or teammates"
            onChange={(event) => setSearchTerm(event.target.value)}
          />

          {searchTerm && (
            <button
              type="button"
              className="chat-sidebar-search-clear"
              onClick={clearSearch}
              aria-label="Clear search"
              title="Clear search"
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                close
              </span>
            </button>
          )}
        </div>

        <div
          className="chat-sidebar-filters"
          role="tablist"
          aria-label="Conversation filters"
        >
          {FILTERS.map((item) => {
            const isActive = filter === item.value;
            const count = getFilterCount(item.value);

            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`chat-sidebar-filter-btn ${isActive ? "active" : ""
                  }`}
                onClick={() => setFilter(item.value)}
              >
                <span>{item.label}</span>

                <span className="chat-sidebar-filter-count">
                  {count > 99 ? "99+" : count}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="chat-sidebar-list">
        {hasActiveSearch && (
          <section className="chat-sidebar-search-results">
            <div className="chat-sidebar-list-heading">
              <div>
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  person_search
                </span>

                <span>Teammates</span>
              </div>

              {!isSearchingUsers && (
                <small>
                  {userSearchResults.length}{" "}
                  {userSearchResults.length === 1
                    ? "result"
                    : "results"}
                </small>
              )}
            </div>

            {isSearchingUsers ? (
              <div
                className="chat-sidebar-search-status"
                role="status"
              >
                <span className="chat-sidebar-spinner">
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    progress_activity
                  </span>
                </span>

                <div>
                  <strong>Searching workspace</strong>
                  <span>Looking for matching teammates...</span>
                </div>
              </div>
            ) : userSearchResults.length === 0 ? (
              <div className="chat-sidebar-search-empty">
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  person_off
                </span>

                <div>
                  <strong>No teammates found</strong>
                  <span>
                    Try a different name or email address.
                  </span>
                </div>
              </div>
            ) : (
              <div className="chat-sidebar-user-results">
                {userSearchResults.map((searchUser) => {
                  const isOnline = isUserOnline(searchUser._id);

                  return (
                    <button
                      key={searchUser._id}
                      type="button"
                      className="chat-search-user-item"
                      onClick={() =>
                        handleAccessUser(searchUser._id)
                      }
                    >
                      <div className="chat-avatar-wrap chat-avatar-wrap--search">
                        {searchUser.pic && !imageErrors[searchUser._id] ? (
                          <img
                            src={searchUser.pic}
                            alt={searchUser.name}
                            className="chat-avatar-img"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImageErrors((prev) => ({
                                ...prev,
                                [searchUser._id]: true,
                              }))
                            }
                          />
                        ) : (
                          <div className="chat-avatar-placeholder">
                            {getInitials(searchUser.name)}
                          </div>
                        )}

                        {isOnline && (
                          <span
                            className="chat-online-dot"
                            aria-label="Online"
                            title="Online"
                          />
                        )}
                      </div>

                      <div className="chat-search-user-copy">
                        <strong>{searchUser.name}</strong>
                        <span title={searchUser.email}>
                          {searchUser.email}
                        </span>
                      </div>

                      <span
                        className="material-symbols-outlined chat-search-user-action"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        <div className="chat-sidebar-list-heading chat-sidebar-list-heading--conversations">
          <div>
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              forum
            </span>

            <span>Conversations</span>
          </div>

          <small>
            {filteredChats.length} shown
          </small>
        </div>

        {isLoadingChats ? (
          <div
            className="chat-sidebar-loading"
            role="status"
            aria-label="Loading conversations"
          >
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                className="chat-sidebar-skeleton"
                key={item}
              >
                <span className="chat-sidebar-skeleton__avatar" />

                <div className="chat-sidebar-skeleton__copy">
                  <span />
                  <span />
                </div>
              </div>
            ))}
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="chat-sidebar-empty">
            <div className="chat-sidebar-empty__visual">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                {normalizedSearch
                  ? "search_off"
                  : filter === "groups"
                    ? "group_off"
                    : filter === "unread"
                      ? "mark_chat_read"
                      : "chat_bubble"}
              </span>
            </div>

            <h2>
              {normalizedSearch
                ? "No conversations match"
                : filter === "unread"
                  ? "You are all caught up"
                  : filter === "groups"
                    ? "No group conversations"
                    : "No conversations yet"}
            </h2>

            <p>
              {normalizedSearch
                ? "Try another search term or clear your search."
                : filter === "unread"
                  ? "New unread conversations will appear here."
                  : filter === "groups"
                    ? "Create a group and start a shared conversation."
                    : "Start a direct conversation or create a group."}
            </p>

            {!normalizedSearch && filter === "all" && (
              <div className="chat-sidebar-empty__actions">
                <button
                  type="button"
                  onClick={onOpenNewChat}
                >
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    person_search
                  </span>
                  New chat
                </button>

                <button
                  type="button"
                  onClick={onOpenCreateGroup}
                >
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    group_add
                  </span>
                  Create group
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="chat-conversation-list">
            {filteredChats.map((chat) => {
              const isActive =
                String(chat._id) === String(activeChatId);

              const title = getChatTitle(chat, user?._id);
              const partner = getDirectChatPartner(
                chat,
                user?._id,
              );

              const avatar = chat.isGroupChat
                ? null
                : partner?.pic;

              const isOnline = partner
                ? isUserOnline(partner._id)
                : false;

              const unreadCount = resolveUnreadCount(chat);
              const hasUnread = unreadCount > 0;
              const subtitle = getChatSubtitle(chat);

              return (
                <button
                  key={chat._id}
                  type="button"
                  className={`chat-item ${isActive ? "active" : ""
                    } ${hasUnread ? "unread" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => handleSelectChat(chat._id)}
                >
                  {isActive && (
                    <span
                      className="chat-item-indicator"
                      aria-hidden="true"
                    />
                  )}

                  <div className="chat-avatar-wrap">
                    {avatar && partner && !imageErrors[partner._id] ? (
                      <img
                        src={avatar}
                        alt={title}
                        className="chat-avatar-img"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setImageErrors((prev) => ({
                            ...prev,
                            [partner._id]: true,
                          }))
                        }
                      />
                    ) : (
                      <div className="chat-avatar-placeholder">
                        {chat.isGroupChat ? (
                          <span
                            className="material-symbols-outlined"
                            aria-hidden="true"
                          >
                            group
                          </span>
                        ) : (
                          getInitials(title)
                        )}
                      </div>
                    )}

                    {isOnline && (
                      <span
                        className="chat-online-dot"
                        aria-label="Online"
                        title="Online"
                      />
                    )}

                    {chat.isGroupChat && (
                      <span
                        className="chat-group-type-badge"
                        title="Group conversation"
                        aria-label="Group conversation"
                      >
                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          groups
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="chat-item-content">
                    <div className="chat-item-top">
                      <h3 className="chat-item-title">
                        {title}
                      </h3>

                      <time
                        className="chat-item-time"
                        dateTime={chat.updatedAt || undefined}
                      >
                        {formatChatTime(chat.updatedAt)}
                      </time>
                    </div>

                    <div className="chat-item-bottom">
                      <p className="chat-item-preview">
                        {subtitle}
                      </p>

                      {hasUnread && (
                        <span
                          className="chat-unread-badge"
                          aria-label={`${unreadCount} unread ${unreadCount === 1
                              ? "message"
                              : "messages"
                            }`}
                        >
                          {unreadCount > 99
                            ? "99+"
                            : unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}

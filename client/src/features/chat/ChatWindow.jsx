/**
 * Chat Window Component
 * Path: src/features/chat/ChatWindow.jsx
 *
 * Premium responsive active-conversation view.
 * Existing presence, message, typing, composer, and action logic is preserved.
 */

import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import {
  formatMessageDateHeader,
  getChatTitle,
  getDirectChatPartner,
} from "./chat.utils";
import { getChatPresenceLabel } from "./presence.utils";
import MessageBubble from "./MessageBubble";
import MessageComposer from "./MessageComposer";
import "./ChatWindow.css";

export default function ChatWindow({
  activeChat,
  messages = [],
  onSendMessage,
  onTypingStart,
  onTypingStop,
  typingUsers = [],
  onOpenGroupSettings,
  onTriggerComingSoon,
  onBackToSidebar,
  hasMore = false,
  isLoadingOlder = false,
  onLoadOlder,
}) {
  const { user } = useAuth();
  const { isConnected, isUserOnline } = useSocket();
  const messagesEndRef = useRef(null);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [activeChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, typingUsers]);

  if (!activeChat) {
    return (
      <main className="chat-window chat-window--empty">
        <div className="chat-window-empty">
          <div className="chat-window-empty__visual" aria-hidden="true">
            <div className="chat-window-empty__orb chat-window-empty__orb--one" />
            <div className="chat-window-empty__orb chat-window-empty__orb--two" />

            <div className="chat-window-empty__card">
              <div className="chat-window-empty__card-header">
                <div className="chat-window-empty__avatar">
                  <span className="material-symbols-outlined">forum</span>
                </div>

                <div>
                  <strong>Your conversations</strong>
                  <span>Ready when you are</span>
                </div>
              </div>

              <div className="chat-window-empty__messages">
                <div className="chat-window-empty__bubble">
                  Select a conversation from the sidebar.
                </div>

                <div className="chat-window-empty__bubble chat-window-empty__bubble--own">
                  Start messaging in real time.
                </div>

                <div className="chat-window-empty__typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              <div className="chat-window-empty__composer">
                <span className="material-symbols-outlined">add_circle</span>
                <div>Write a message...</div>
                <span className="material-symbols-outlined">arrow_upward</span>
              </div>
            </div>
          </div>

          <div className="chat-window-empty__copy">
            <div className="chat-window-empty__icon">
              <span className="material-symbols-outlined fill-1">chat</span>
            </div>

            <span className="chat-window-empty__eyebrow">
              Talkative workspace
            </span>

            <h2>Select a conversation</h2>

            <p>
              Choose a direct message or group conversation from the sidebar
              to view messages and continue chatting.
            </p>

            <div className="chat-window-empty__features">
              <span>
                <i />
                Real-time messages
              </span>

              <span>
                <i />
                Typing activity
              </span>

              <span>
                <i />
                Online presence
              </span>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const isGroup = activeChat.isGroupChat;
  const title = getChatTitle(activeChat, user?._id);
  const partner = getDirectChatPartner(activeChat, user?._id);
  const avatar = isGroup ? null : partner?.pic;
  const memberCount = Array.isArray(activeChat.users)
    ? activeChat.users.length
    : 0;

  const presenceLabel = getChatPresenceLabel({
    chat: activeChat,
    currentUserId: user?._id,
    isConnected,
    isUserOnline,
  });

  function getInitials(name) {
    if (!name) {
      return "C";
    }

    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }

  return (
    <main
      className={`chat-window ${isConnected ? "chat-window--connected" : "chat-window--disconnected"
        }`}
    >
      <div className="chat-window__background-grid" aria-hidden="true" />
      <div
        className="chat-window__background-glow chat-window__background-glow--top"
        aria-hidden="true"
      />
      <div
        className="chat-window__background-glow chat-window__background-glow--bottom"
        aria-hidden="true"
      />

      <header className="chat-window-header">
        <div className="chat-header-info">
          {onBackToSidebar && (
            <button
              type="button"
              className="chat-header-btn chat-header-back sm:hidden"
              onClick={onBackToSidebar}
              aria-label="Back to conversations"
              title="Back to conversations"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </button>
          )}

          <div className="chat-header-avatar-wrap">
            {avatar && !avatarError ? (
              <img
                alt={title}
                className="chat-header-avatar"
                src={avatar}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
              />
            ) : (
              <div className="chat-header-avatar-placeholder">
                {isGroup ? (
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

            {!isGroup && partner && isUserOnline(partner._id) && (
              <div
                className="chat-header-online-dot"
                title="Online"
                aria-label="Online"
              />
            )}
          </div>

          <div className="chat-header-copy">
            <div className="chat-header-title-row">
              <h2 className="chat-header-title">{title}</h2>

              {isGroup && memberCount > 0 && (
                <span className="chat-header-member-count">
                  {memberCount} {memberCount === 1 ? "member" : "members"}
                </span>
              )}
            </div>

            <div className="chat-header-status-row">
              <span
                className={`chat-header-connection-dot ${isConnected ? "is-online" : "is-offline"
                  }`}
                aria-hidden="true"
              />

              <p className="chat-header-status">{presenceLabel}</p>
            </div>
          </div>
        </div>

        <div className="chat-header-actions">
          <button
            type="button"
            className="chat-header-btn"
            title="Start audio call"
            aria-label="Start audio call"
            onClick={() =>
              onTriggerComingSoon({
                title: "Audio Calling Coming Soon",
                description:
                  "Voice calling features are coming soon. Continue your conversation via real-time text.",
                icon: "call",
              })
            }
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              call
            </span>
          </button>

          <button
            type="button"
            className="chat-header-btn"
            title="Start video call"
            aria-label="Start video call"
            onClick={() =>
              onTriggerComingSoon({
                title: "Video Calling Coming Soon",
                description:
                  "HD video conferencing is coming soon. Continue your conversation via real-time text.",
                icon: "videocam",
              })
            }
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              videocam
            </span>
          </button>

          {isGroup && (
            <button
              type="button"
              className="chat-header-btn"
              title="Group settings and members"
              aria-label="Open group settings and members"
              onClick={onOpenGroupSettings}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                more_vert
              </span>
            </button>
          )}
        </div>
      </header>

      <section className="chat-window-messages" aria-label="Conversation messages">
        <div className="chat-window-messages__inner">
          {hasMore && messages.length > 0 && (
            <button
              type="button"
              className="chat-load-older"
              disabled={isLoadingOlder}
              onClick={onLoadOlder}
            >
              {isLoadingOlder ? "Loading older messages..." : "Load older messages"}
            </button>
          )}

          {messages.length === 0 && (
            <div className="chat-conversation-start">
              <div className="chat-conversation-start__avatar">
                {avatar && !avatarError ? (
                  <img
                    src={avatar}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                  />
                ) : isGroup ? (
                  <span className="material-symbols-outlined">group</span>
                ) : (
                  getInitials(title)
                )}
              </div>

              <h3>{title}</h3>

              <p>
                {isGroup
                  ? "This is the beginning of this group conversation."
                  : `This is the beginning of your conversation with ${title}.`}
              </p>

              <span>
                Messages you send will appear here in real time.
              </span>
            </div>
          )}

          {messages.map((message, index) => {
            const currentDateHeader = formatMessageDateHeader(
              message.createdAt,
            );
            const previousMessage = index > 0 ? messages[index - 1] : null;
            const previousDateHeader = previousMessage
              ? formatMessageDateHeader(previousMessage.createdAt)
              : null;

            const showDateDivider =
              index === 0 || currentDateHeader !== previousDateHeader;

            return (
              <React.Fragment
                key={message._id || message.clientMessageId || index}
              >
                {showDateDivider && (
                  <div className="chat-date-divider">
                    <span className="chat-date-divider__line" />
                    <span className="chat-date-badge">
                      {currentDateHeader}
                    </span>
                    <span className="chat-date-divider__line" />
                  </div>
                )}

                <MessageBubble
                  isGroup={isGroup}
                  message={message}
                />
              </React.Fragment>
            );
          })}

          {typingUsers.length > 0 && (
            <div className="chat-typing-indicator" role="status">
              <div className="chat-typing-indicator__dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>

              <span>
                {typingUsers
                  .map((typingUser) => typingUser.name || "Someone")
                  .join(", ")}{" "}
                {typingUsers.length === 1 ? "is" : "are"} typing
              </span>
            </div>
          )}

          <div ref={messagesEndRef} className="chat-messages-end" />
        </div>
      </section>

      <div className="chat-window-composer-shell">
        <MessageComposer
          chatId={activeChat._id}
          onSendMessage={onSendMessage}
          onTriggerComingSoon={onTriggerComingSoon}
          onTypingStart={onTypingStart}
          onTypingStop={onTypingStop}
        />
      </div>
    </main>
  );
}

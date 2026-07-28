import { useEffect, useRef } from "react";

import MessageBubble from "./MessageBubble";

function MessageList({
  messages,
  currentUserId,
  hasMore,
  isLoading,
  isLoadingOlder,
  onLoadOlder,
  onRetry,
}) {
  const bottomRef = useRef(null);

  const newestMessageId = messages[messages.length - 1]?._id;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [newestMessageId]);

  return (
    <section className="message-list">
      {hasMore && (
        <button
          type="button"
          className="load-older-button"
          disabled={isLoadingOlder}
          onClick={onLoadOlder}
        >
          {isLoadingOlder ? "Loading older messages..." : "Load older messages"}
        </button>
      )}

      {isLoading && (
        <div
          className="message-list-loading"
          role="status"
          aria-label="Loading messages"
        >
          <div className="message-skeleton message-skeleton--incoming">
            <span className="message-skeleton__avatar" />
            <div className="message-skeleton__bubble">
              <span style={{ width: "65%" }} />
              <span style={{ width: "85%" }} />
            </div>
          </div>

          <div className="message-skeleton message-skeleton--outgoing">
            <div className="message-skeleton__bubble">
              <span style={{ width: "70%" }} />
            </div>
          </div>

          <div className="message-skeleton message-skeleton--incoming">
            <span className="message-skeleton__avatar" />
            <div className="message-skeleton__bubble">
              <span style={{ width: "55%" }} />
            </div>
          </div>
        </div>
      )}

      {!isLoading && messages.length === 0 && (
        <div className="message-placeholder">
          <span className="material-symbols-outlined">forum</span>
          <p>No messages yet. Start the conversation.</p>
        </div>
      )}

      {messages.map((message) => {
        return (
          <MessageBubble
            key={message._id || message.clientMessageId}
            message={message}
            currentUserId={currentUserId}
            onRetry={onRetry}
          />
        );
      })}

      <div ref={bottomRef} />
    </section>
  );
}

export default MessageList;

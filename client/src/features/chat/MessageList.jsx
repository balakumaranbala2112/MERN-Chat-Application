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

      {isLoading && <p className="message-placeholder">Loading messages...</p>}

      {!isLoading && messages.length === 0 && (
        <p className="message-placeholder">
          No messages yet. Start the conversation.
        </p>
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

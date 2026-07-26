import { sameId } from "./chat.utils";

function formatMessageTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MessageBubble({ message, currentUserId, onRetry }) {
  const isOwnMessage = sameId(message?.sender, currentUserId);

  const senderName = message?.sender?.name || "Unknown user";

  const status = message?.deliveryStatus || "sent";

  const failed = status === "failed";
  const sending = status === "sending";

  const canRetry = isOwnMessage && failed && typeof onRetry === "function";

  return (
    <article
      className={isOwnMessage ? "message-row message-row--own" : "message-row"}
    >
      <div
        className={
          failed ? "message-bubble message-bubble--failed" : "message-bubble"
        }
      >
        {!isOwnMessage && (
          <strong className="message-sender">{senderName}</strong>
        )}

        <p>{message?.content || ""}</p>

        <footer className="message-meta">
          <time dateTime={message?.createdAt}>
            {formatMessageTime(message?.createdAt)}
          </time>

          {isOwnMessage && sending && <span>Sending…</span>}

          {canRetry && (
            <button type="button" onClick={() => onRetry(message)}>
              Retry
            </button>
          )}
        </footer>

        {failed && message?.failureReason && (
          <small className="message-failure">{message.failureReason}</small>
        )}
      </div>
    </article>
  );
}

export default MessageBubble;

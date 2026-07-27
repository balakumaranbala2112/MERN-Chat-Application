import { sameId } from "./chat.utils";

function formatFileSize(value) {
  const bytes = Number(value) || 0;

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const kilobytes = bytes / 1024;

  if (kilobytes < 1024) {
    return `${kilobytes.toFixed(1)} KB`;
  }

  const megabytes = kilobytes / 1024;

  return `${megabytes.toFixed(1)} MB`;
}

function ImageAttachment({ attachment }) {
  return (
    <a
      className="message-image-link"
      href={attachment.secureUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open ${attachment.originalName}`}
    >
      <img
        className="message-image"
        src={attachment.secureUrl}
        alt={attachment.originalName}
        loading="lazy"
      />
    </a>
  );
}

function FileAttachment({ attachment }) {
  return (
    <a
      className="message-file"
      href={attachment.secureUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className="message-file__icon" aria-hidden="true">
        FILE
      </span>

      <span className="message-file__details">
        <strong>{attachment.originalName}</strong>

        <small>{formatFileSize(attachment.size)}</small>
      </span>

      <span className="message-file__action" aria-hidden="true">
        Open
      </span>
    </a>
  );
}

function MessageBubble({ message, currentUserId, onRetry }) {
  const isOwnMessage = sameId(message.sender, currentUserId);

  const senderName = message.sender?.name || "Unknown user";

  const failed = message.deliveryStatus === "failed";

  const sending = message.deliveryStatus === "sending";

  const attachment = message.attachment;

  const isImage = message.messageType === "image" && attachment?.secureUrl;

  const isFile = message.messageType === "file" && attachment?.secureUrl;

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

        {isImage && <ImageAttachment attachment={attachment} />}

        {isFile && <FileAttachment attachment={attachment} />}

        {message.content && (
          <p className={attachment ? "message-caption" : ""}>
            {message.content}
          </p>
        )}

        <footer className="message-meta">
          <time>
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",

              minute: "2-digit",
            })}
          </time>

          {isOwnMessage && sending && <span>Sending…</span>}

          {isOwnMessage && failed && (
            <button
              type="button"
              onClick={() => {
                onRetry(message);
              }}
            >
              Retry
            </button>
          )}
        </footer>

        {failed && message.failureReason && (
          <small className="message-failure">{message.failureReason}</small>
        )}
      </div>
    </article>
  );
}

export default MessageBubble;

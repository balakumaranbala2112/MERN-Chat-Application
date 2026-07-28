/**
 * Message Bubble Component
 * Path: src/features/chat/MessageBubble.jsx
 *
 * Premium incoming/outgoing message presentation matching the redesigned
 * Talkative ChatWindow and MessageComposer.
 */

import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import "./MessageBubble.css";

export default function MessageBubble({
  message,
  isGroup = false,
}) {
  const { user } = useAuth();
  const [picError, setPicError] = useState(false);

  const sender =
    message?.sender && typeof message.sender === "object"
      ? message.sender
      : null;

  const senderId = sender?._id || message?.sender;
  const isOutgoing = String(senderId || "") === String(user?._id || "");

  const senderName = sender?.name || "Teammate";
  const senderAvatar = sender?.pic || null;

  const attachment = message?.attachment || null;
  const attachmentUrl =
    attachment?.secureUrl ||
    attachment?.url ||
    message?.attachmentUrl ||
    "";

  const attachmentName =
    attachment?.originalName ||
    attachment?.filename ||
    attachment?.name ||
    "Download attachment";

  const attachmentSize =
    attachment?.size ||
    attachment?.fileSize ||
    null;

  const messageContent =
    typeof message?.content === "string"
      ? message.content.trim()
      : "";

  const formattedTime = message?.createdAt
    ? new Date(message.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })
    : "";

  const isImageAttachment = Boolean(
    attachmentUrl &&
    (
      message?.messageType === "image" ||
      attachment?.resourceType === "image" ||
      attachment?.mimeType?.startsWith?.("image/") ||
      attachmentUrl.match(/\.(jpeg|jpg|gif|png|webp|avif)(\?.*)?$/i)
    ),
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

  function formatFileSize(size) {
    const numericSize = Number(size);

    if (!Number.isFinite(numericSize) || numericSize <= 0) {
      return "";
    }

    if (numericSize < 1024) {
      return `${numericSize} B`;
    }

    if (numericSize < 1024 * 1024) {
      return `${Math.ceil(numericSize / 1024)} KB`;
    }

    return `${(numericSize / (1024 * 1024)).toFixed(1)} MB`;
  }

  function getFileIcon() {
    const mimeType = attachment?.mimeType || attachment?.type || "";
    const lowerName = attachmentName.toLowerCase();

    if (
      mimeType === "application/pdf" ||
      lowerName.endsWith(".pdf")
    ) {
      return "picture_as_pdf";
    }

    if (
      mimeType.includes("word") ||
      lowerName.endsWith(".doc") ||
      lowerName.endsWith(".docx")
    ) {
      return "description";
    }

    return "draft";
  }

  function getDeliveryState() {
    if (!isOutgoing) {
      return null;
    }

    const state = String(
      message?.deliveryStatus ||
      message?.status ||
      "",
    ).toLowerCase();

    if (state === "failed" || state === "error") {
      return {
        className: "is-failed",
        icon: "error",
        label: "Failed to send",
      };
    }

    if (
      state === "sending" ||
      state === "pending" ||
      (!message?._id && message?.clientMessageId)
    ) {
      return {
        className: "is-sending",
        icon: "schedule",
        label: "Sending",
      };
    }

    if (state === "read" || message?.isRead) {
      return {
        className: "is-read",
        icon: "done_all",
        label: "Read",
      };
    }

    return {
      className: "is-delivered",
      icon: "done_all",
      label: "Delivered",
    };
  }

  const deliveryState = getDeliveryState();

  return (
    <article
      className={`message-row ${isOutgoing
          ? "message-row--outgoing"
          : "message-row--incoming"
        }`}
    >
      {!isOutgoing && (
        <div className="message-avatar-wrap">
          {senderAvatar && !picError ? (
            <img
              src={senderAvatar}
              alt={senderName}
              className="message-avatar"
              referrerPolicy="no-referrer"
              onError={() => setPicError(true)}
            />
          ) : (
            <div
              className="message-avatar-placeholder"
              aria-label={senderName}
            >
              {getInitials(senderName)}
            </div>
          )}
        </div>
      )}

      <div className="message-content-column">
        {!isOutgoing && isGroup && (
          <span className="message-sender-name">
            {senderName}
          </span>
        )}

        <div
          className={`message-bubble ${isOutgoing
              ? "message-bubble--outgoing"
              : "message-bubble--incoming"
            } ${attachmentUrl
              ? "message-bubble--with-attachment"
              : ""
            }`}
        >
          {attachmentUrl && (
            <div className="message-attachment">
              {isImageAttachment ? (
                <a
                  className="message-image-link"
                  href={attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open ${attachmentName}`}
                >
                  <img
                    src={attachmentUrl}
                    alt={attachmentName}
                    className="message-image"
                    loading="lazy"
                  />

                  <span className="message-image-overlay">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      open_in_new
                    </span>
                  </span>
                </a>
              ) : (
                <a
                  className="message-file-card"
                  href={attachmentUrl}
                  target="_blank"
                  rel="noreferrer"
                  title={attachmentName}
                >
                  <span className="message-file-card__icon">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      {getFileIcon()}
                    </span>
                  </span>

                  <span className="message-file-card__copy">
                    <strong>{attachmentName}</strong>

                    <small>
                      {formatFileSize(attachmentSize) ||
                        "Open attachment"}
                    </small>
                  </span>

                  <span
                    className="material-symbols-outlined message-file-card__action"
                    aria-hidden="true"
                  >
                    download
                  </span>
                </a>
              )}
            </div>
          )}

          {messageContent && (
            <p className="message-text">
              {messageContent}
            </p>
          )}
        </div>

        <div className="message-meta">
          {message?.editedAt && (
            <span className="message-edited-label">
              Edited
            </span>
          )}

          {formattedTime && (
            <time dateTime={message.createdAt}>
              {formattedTime}
            </time>
          )}

          {deliveryState && (
            <span
              className={`message-delivery-state ${deliveryState.className}`}
              title={deliveryState.label}
              aria-label={deliveryState.label}
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                {deliveryState.icon}
              </span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

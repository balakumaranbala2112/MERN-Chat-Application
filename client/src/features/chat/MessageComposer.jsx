/**
 * Message Composer Component
 * Path: src/features/chat/MessageComposer.jsx
 *
 * Premium responsive composer matching the redesigned Talkative ChatWindow.
 * Existing upload, typing, clientMessageId, and send behavior is preserved.
 */

import React, { useEffect, useRef, useState } from "react";
import { uploadAttachment } from "../../api/messageApi";
import { generateClientMessageId } from "./message.utils";
import "./MessageComposer.css";

export default function MessageComposer({
  chatId,
  onSendMessage,
  onTypingStart,
  onTypingStop,
  onTriggerComingSoon,
}) {
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const hasMessage = Boolean(text.trim() || attachment);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  }, [text]);

  function stopTypingActivity() {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    if (onTypingStop) {
      onTypingStop();
    }
  }

  function handleTextChange(event) {
    setText(event.target.value);

    if (onTypingStart) {
      onTypingStart();
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      typingTimeoutRef.current = null;

      if (onTypingStop) {
        onTypingStop();
      }
    }, 2000);
  }

  function handleFileSelect(event) {
    const file = event.target.files?.[0];

    if (file) {
      setAttachment(file);
    }
  }

  function removeAttachment() {
    setAttachment(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!hasMessage || isUploading) {
      return;
    }

    const trimmedText = text.trim();
    const clientMessageId = generateClientMessageId();

    if (attachment && chatId) {
      try {
        setIsUploading(true);

        const response = await uploadAttachment(chatId, {
          file: attachment,
          caption: trimmedText,
          clientMessageId,
        });

        if (response.message) {
          onSendMessage({
            ...response.message,
            clientMessageId,
          });
          
          setAttachment(null);
          setText("");

          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }

          stopTypingActivity();
        }
      } catch (error) {
        console.error("Failed to upload attachment:", error);
        alert(`Failed to upload attachment: ${error.response?.data?.message || error.message || "Please check your network and file size."}`);
      } finally {
        setIsUploading(false);
      }

      return;
    }

    onSendMessage({
      content: trimmedText,
      clientMessageId,
    });

    setText("");
    stopTypingActivity();
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit(event);
    }
  }

  function getFileSizeLabel(size) {
    if (!Number.isFinite(size)) {
      return "";
    }

    if (size < 1024) {
      return `${size} B`;
    }

    if (size < 1024 * 1024) {
      return `${Math.ceil(size / 1024)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  function getAttachmentIcon(file) {
    if (!file?.type) {
      return "description";
    }

    if (file.type.startsWith("image/")) {
      return "image";
    }

    if (file.type === "application/pdf") {
      return "picture_as_pdf";
    }

    return "description";
  }

  return (
    <div className="composer-container">
      {attachment && (
        <div className="composer-attachment-preview">
          <div className="composer-attachment-preview__icon">
            <span className="material-symbols-outlined" aria-hidden="true">
              {getAttachmentIcon(attachment)}
            </span>
          </div>

          <div className="composer-attachment-preview__copy">
            <strong title={attachment.name}>{attachment.name}</strong>

            <span>
              {getFileSizeLabel(attachment.size)}
              {attachment.type ? ` · ${attachment.type}` : ""}
            </span>
          </div>

          <button
            type="button"
            className="composer-attachment-preview__remove"
            onClick={removeAttachment}
            aria-label={`Remove ${attachment.name}`}
            title="Remove attachment"
            disabled={isUploading}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      <form
        className={`composer-box ${hasMessage ? "composer-box--ready" : ""
          }`}
        onSubmit={handleSubmit}
      >
        <input
          ref={fileInputRef}
          accept="image/*,.pdf,.doc,.docx"
          className="composer-hidden-input"
          type="file"
          onChange={handleFileSelect}
        />

        <button
          type="button"
          className="composer-icon-btn"
          title="Attach file or image"
          aria-label="Attach file or image"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            attach_file
          </span>
        </button>

        <div className="composer-input-area">
          <textarea
            ref={textareaRef}
            className="composer-textarea"
            placeholder="Type a message..."
            rows={1}
            value={text}
            disabled={isUploading}
            aria-label="Message"
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
          />

          <span className="composer-input-area__hint">
            {text.length > 0 ? `${text.length} characters` : "Message"}
          </span>
        </div>

        <button
          type="button"
          className="composer-icon-btn composer-emoji-btn"
          title="Emoji picker"
          aria-label="Open emoji picker"
          disabled={isUploading}
          onClick={() =>
            onTriggerComingSoon({
              title: "Custom Emoji Reactions",
              description:
                "Custom emoji reactions and animated sticker packs will be available in the next release.",
              icon: "mood",
            })
          }
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            mood
          </span>
        </button>

        <button
          type="submit"
          className="composer-send-btn"
          disabled={!hasMessage || isUploading}
          title={isUploading ? "Uploading attachment" : "Send message"}
          aria-label={isUploading ? "Uploading attachment" : "Send message"}
        >
          {isUploading ? (
            <span
              className="material-symbols-outlined composer-spinner"
              aria-hidden="true"
            >
              progress_activity
            </span>
          ) : (
            <span
              className="material-symbols-outlined fill-1"
              aria-hidden="true"
            >
              arrow_upward
            </span>
          )}
        </button>
      </form>

      <div className="composer-footer-info">
        <span className="composer-secure-tag">
          <span className="composer-secure-dot" />
          Connected securely
        </span>

        <span className="composer-keyboard-hint">
          <kbd>Enter</kbd>
          <span>to send</span>
          <i>·</i>
          <kbd>Shift</kbd>
          <span>+</span>
          <kbd>Enter</kbd>
          <span>for a new line</span>
        </span>
      </div>
    </div>
  );
}

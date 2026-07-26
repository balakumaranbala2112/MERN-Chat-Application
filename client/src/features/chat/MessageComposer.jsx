import { useState } from "react";

function MessageComposer({ disabled, onSend }) {
  const [content, setContent] = useState("");

  function submitMessage() {
    const normalizedContent = content.trim();

    if (!normalizedContent || disabled || typeof onSend !== "function") {
      return;
    }

    onSend(normalizedContent);

    setContent("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    submitMessage();
  }

  function handleKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();

      submitMessage();
    }
  }

  const canSend = !disabled && content.trim().length > 0;

  return (
    <form className="message-composer" onSubmit={handleSubmit}>
      <textarea
        value={content}
        rows={1}
        maxLength={2000}
        disabled={disabled}
        placeholder={
          disabled ? "Real-time connection unavailable" : "Write a message"
        }
        aria-label="Message"
        onChange={(event) => {
          setContent(event.target.value);
        }}
        onKeyDown={handleKeyDown}
      />

      <button type="submit" disabled={!canSend}>
        Send
      </button>
    </form>
  );
}

export default MessageComposer;

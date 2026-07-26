import { useEffect, useState } from "react";

function MessageComposer({ disabled, onSend, onTypingActivity, onTypingStop }) {
  const [content, setContent] = useState("");

  useEffect(() => {
    if (disabled) {
      onTypingStop();
    }
  }, [disabled, onTypingStop]);

  function submitMessage() {
    const normalizedContent = content.trim();

    if (!normalizedContent || disabled) {
      return;
    }

    onTypingStop();

    onSend(normalizedContent);

    setContent("");
  }

  function handleSubmit(event) {
    event.preventDefault();

    submitMessage();
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();

      submitMessage();
    }
  }

  function handleChange(event) {
    const nextContent = event.target.value;

    setContent(nextContent);

    onTypingActivity(nextContent);
  }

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
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={onTypingStop}
      />

      <button type="submit" disabled={disabled || !content.trim()}>
        Send
      </button>
    </form>
  );
}

export default MessageComposer;

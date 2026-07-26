function getTypingText(users) {
  if (users.length === 0) {
    return "";
  }

  if (users.length === 1) {
    return `${users[0].name} is typing`;
  }

  if (users.length === 2) {
    return `${users[0].name} and ` + `${users[1].name} are typing`;
  }

  return (
    `${users[0].name}, ` +
    `${users[1].name} and ` +
    `${users.length - 2} others ` +
    "are typing"
  );
}

function TypingIndicator({ users }) {
  if (users.length === 0) {
    return (
      <div
        className="typing-indicator typing-indicator--empty"
        aria-hidden="true"
      />
    );
  }

  return (
    <div className="typing-indicator" aria-live="polite">
      <span>{getTypingText(users)}</span>

      <span className="typing-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}

export default TypingIndicator;

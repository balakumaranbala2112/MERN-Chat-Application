function NotificationToast({ notification, onOpen, onDismiss }) {
  if (!notification) {
    return null;
  }

  return (
    <aside className="notification-toast" role="status" aria-live="polite">
      <button
        type="button"
        className="notification-toast__content"
        onClick={onOpen}
      >
        <strong>{notification.senderName}</strong>

        <span>{notification.content}</span>
      </button>

      <button
        type="button"
        className="notification-toast__close"
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        ×
      </button>
    </aside>
  );
}

export default NotificationToast;

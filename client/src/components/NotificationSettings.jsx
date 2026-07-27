import { useNotifications } from "../context/NotificationContext";

function NotificationSettings() {
  const {
    totalUnread,
    markAllRead,

    soundEnabled,
    soundReady,
    enableSound,
    disableSound,

    desktopSupported,
    desktopPermission,
    requestDesktopPermission,
  } = useNotifications();

  function handleSoundButton() {
    if (soundEnabled) {
      disableSound();

      return;
    }

    enableSound();
  }

  async function handleDesktopButton() {
    await requestDesktopPermission();
  }

  let desktopLabel = "Enable desktop alerts";

  if (!desktopSupported) {
    desktopLabel = "Desktop alerts unsupported";
  } else if (desktopPermission === "granted") {
    desktopLabel = "Desktop alerts enabled";
  } else if (desktopPermission === "denied") {
    desktopLabel = "Desktop alerts blocked";
  }

  return (
    <section className="notification-settings">
      <div className="notification-settings__heading">
        <div>
          <p className="eyebrow">Notifications</p>

          <strong>{totalUnread} unread</strong>
        </div>

        {totalUnread > 0 && (
          <button
            type="button"
            className="notification-clear-button"
            onClick={markAllRead}
          >
            Clear
          </button>
        )}
      </div>

      <div className="notification-setting-row">
        <span>Sound</span>

        <button
          type="button"
          className="secondary-button"
          onClick={handleSoundButton}
        >
          {soundEnabled ? "Disable" : "Enable"}
        </button>
      </div>

      {soundEnabled && (
        <p className="notification-setting-note">
          {soundReady
            ? "Sound is ready."
            : "Click anywhere once to activate browser audio."}
        </p>
      )}

      <div className="notification-setting-row">
        <span>Desktop</span>

        <button
          type="button"
          className="secondary-button"
          disabled={
            !desktopSupported ||
            desktopPermission === "granted" ||
            desktopPermission === "denied"
          }
          onClick={handleDesktopButton}
        >
          {desktopLabel}
        </button>
      </div>
    </section>
  );
}

export default NotificationSettings;

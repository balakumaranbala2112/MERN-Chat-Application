import { useSocket } from "../context/SocketContext";

const STATUS_LABELS = {
  idle: "Not started",
  connecting: "Connecting",
  connected: "Connected",
  reconnecting: "Reconnecting",
  disconnected: "Disconnected",
  error: "Connection error",
};

function getTransportLabel(transport) {
  if (transport === "polling") {
    return "HTTP polling";
  }

  if (transport === "websocket") {
    return "WebSocket";
  }

  return transport || "Not available";
}

function ConnectionStatus() {
  const {
    status,
    socketId,
    transport,
    personalRoom,
    connectionCount,
    connectedAt,
    lastDisconnectReason,
    errorMessage,
    isConnected,
    connectSocket,
    disconnectSocket,
  } = useSocket();

  return (
    <section className={`connection-card connection-card--${status}`}>
      <div className="connection-card__heading">
        <div>
          <p className="eyebrow">Real-time connection</p>

          <strong>{STATUS_LABELS[status] || status}</strong>
        </div>

        <span className="connection-indicator" aria-hidden="true" />
      </div>

      <dl className="connection-details">
        <div>
          <dt>Transport</dt>

          <dd>{getTransportLabel(transport)}</dd>
        </div>

        <div>
          <dt>Active tabs</dt>

          <dd>{connectionCount}</dd>
        </div>

        <div>
          <dt>Socket ID</dt>

          <dd title={socketId}>{socketId || "Not connected"}</dd>
        </div>

        <div>
          <dt>Personal room</dt>

          <dd title={personalRoom}>{personalRoom || "Not joined"}</dd>
        </div>
      </dl>

      {connectedAt && (
        <p className="connection-note">
          Connected at {new Date(connectedAt).toLocaleTimeString()}
        </p>
      )}

      {lastDisconnectReason && (
        <p className="connection-note">
          Last disconnect: {lastDisconnectReason}
        </p>
      )}

      {errorMessage && <p className="connection-error">{errorMessage}</p>}

      <div className="connection-actions">
        <button
          type="button"
          className="secondary-button"
          disabled={!isConnected}
          onClick={disconnectSocket}
        >
          Disconnect test
        </button>

        <button
          type="button"
          className="secondary-button"
          disabled={
            isConnected || status === "connecting" || status === "reconnecting"
          }
          onClick={connectSocket}
        >
          Reconnect
        </button>
      </div>
    </section>
  );
}

export default ConnectionStatus;

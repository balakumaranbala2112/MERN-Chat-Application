import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { io } from "socket.io-client";
import { AUTH_TOKEN_KEY } from "../api/apiClient";
import env from "../config/env";
import { SOCKET_EVENTS } from "../socket/socket.events";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

const initialConnectionState = {
  status: "idle",
  socketId: "",
  transport: "",
  personalRoom: "",
  connectionCount: 0,
  connectedAt: "",
  lastDisconnectReason: "",
  errorMessage: "",
};

function normalizeUserId(value) {
  if (!value) {
    return "";
  }

  if (typeof value === "object" && value._id) {
    return String(value._id);
  }

  return String(value);
}

function normalizeOnlineUserIds(values) {
  if (!Array.isArray(values)) {
    return [];
  }

  return [...new Set(values.map(normalizeUserId).filter(Boolean))];
}

export function SocketProvider({ children }) {
  const { user } = useAuth();

  const socketRef = useRef(null);

  const [socket, setSocket] = useState(null);

  const [connection, setConnection] = useState(initialConnectionState);

  const [onlineUserIds, setOnlineUserIds] = useState([]);

  useEffect(() => {
    if (!user) {
      socketRef.current = null;

      setSocket(null);

      setConnection(initialConnectionState);

      setOnlineUserIds([]);

      return undefined;
    }

    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    if (!token) {
      setConnection({
        ...initialConnectionState,

        status: "error",

        errorMessage: "Access token is missing",
      });

      setOnlineUserIds([]);

      return undefined;
    }

    const nextSocket = io(env.socketUrl, {
      autoConnect: false,

      auth: {
        token,
      },

      transports: ["websocket", "polling"],

      reconnection: true,

      reconnectionAttempts: 15,

      reconnectionDelay: 1000,

      reconnectionDelayMax: 10000,

      timeout: 10000,
    });

    socketRef.current = nextSocket;

    setSocket(nextSocket);

    setConnection({
      ...initialConnectionState,

      status: "connecting",
    });

    setOnlineUserIds([]);

    function handleConnect() {
      setConnection((current) => ({
        ...current,

        status: "connected",

        socketId: nextSocket.id || "",

        transport: nextSocket.io.engine?.transport?.name || current.transport,

        lastDisconnectReason: "",

        errorMessage: "",
      }));
    }

    function handleConnectionReady(payload) {
      setConnection((current) => ({
        ...current,

        status: "connected",

        socketId: payload.socketId || nextSocket.id || "",

        transport: payload.transport || current.transport,

        personalRoom: payload.personalRoom || "",

        connectionCount: Number(payload.connectionCount) || 0,

        connectedAt: payload.connectedAt || "",

        errorMessage: "",
      }));
    }

    function handleTransportChange(payload) {
      setConnection((current) => ({
        ...current,

        transport: payload.transport || current.transport,
      }));
    }

    function handleConnectionCount(payload) {
      setConnection((current) => ({
        ...current,

        connectionCount: Number(payload.connectionCount) || 0,
      }));
    }

    function handlePresenceSync(payload) {
      setOnlineUserIds(normalizeOnlineUserIds(payload?.onlineUserIds));
    }

    function handleUserOnline(payload) {
      const userId = normalizeUserId(payload?.userId);

      if (!userId) {
        return;
      }

      setOnlineUserIds((currentIds) => {
        if (currentIds.includes(userId)) {
          return currentIds;
        }

        return [...currentIds, userId];
      });
    }

    function handleUserOffline(payload) {
      const userId = normalizeUserId(payload?.userId);

      if (!userId) {
        return;
      }

      setOnlineUserIds((currentIds) => {
        return currentIds.filter((currentUserId) => {
          return currentUserId !== userId;
        });
      });
    }

    function handleConnectError(error) {
      const message = error?.message || "Socket connection failed";

      setConnection((current) => ({
        ...current,

        status: "error",

        socketId: "",

        transport: "",

        errorMessage: message,
      }));

      setOnlineUserIds([]);

      if (import.meta.env.DEV) {
        console.error("Socket connection error:", {
          message,
          data: error.data,
          active: nextSocket.active,
        });
      }
    }

    function handleDisconnect(reason) {
      setConnection((current) => ({
        ...current,

        status: nextSocket.active ? "reconnecting" : "disconnected",

        socketId: "",

        transport: "",

        connectionCount: 0,

        lastDisconnectReason: reason,

        errorMessage: "",
      }));

      setOnlineUserIds([]);
    }

    function handleReconnectAttempt() {
      setConnection((current) => ({
        ...current,

        status: "reconnecting",

        errorMessage: "",
      }));
    }

    nextSocket.on("connect", handleConnect);

    nextSocket.on("connect_error", handleConnectError);

    nextSocket.on("disconnect", handleDisconnect);

    nextSocket.on(SOCKET_EVENTS.CONNECTION_READY, handleConnectionReady);

    nextSocket.on(SOCKET_EVENTS.CONNECTION_TRANSPORT, handleTransportChange);

    nextSocket.on(SOCKET_EVENTS.USER_CONNECTION_COUNT, handleConnectionCount);

    nextSocket.on(SOCKET_EVENTS.PRESENCE_SYNC, handlePresenceSync);

    nextSocket.on(SOCKET_EVENTS.PRESENCE_USER_ONLINE, handleUserOnline);

    nextSocket.on(SOCKET_EVENTS.PRESENCE_USER_OFFLINE, handleUserOffline);

    nextSocket.io.on("reconnect_attempt", handleReconnectAttempt);

    nextSocket.connect();

    return () => {
      nextSocket.off("connect", handleConnect);

      nextSocket.off("connect_error", handleConnectError);

      nextSocket.off("disconnect", handleDisconnect);

      nextSocket.off(SOCKET_EVENTS.CONNECTION_READY, handleConnectionReady);

      nextSocket.off(SOCKET_EVENTS.CONNECTION_TRANSPORT, handleTransportChange);

      nextSocket.off(
        SOCKET_EVENTS.USER_CONNECTION_COUNT,
        handleConnectionCount,
      );

      nextSocket.off(SOCKET_EVENTS.PRESENCE_SYNC, handlePresenceSync);

      nextSocket.off(SOCKET_EVENTS.PRESENCE_USER_ONLINE, handleUserOnline);

      nextSocket.off(SOCKET_EVENTS.PRESENCE_USER_OFFLINE, handleUserOffline);

      nextSocket.io.off("reconnect_attempt", handleReconnectAttempt);

      nextSocket.disconnect();

      if (socketRef.current === nextSocket) {
        socketRef.current = null;
      }

      setSocket((currentSocket) => {
        return currentSocket === nextSocket ? null : currentSocket;
      });
    };
  }, [user?._id]);

  const connectSocket = useCallback(() => {
    const currentSocket = socketRef.current;

    if (!currentSocket || currentSocket.connected) {
      return;
    }

    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    if (!token) {
      setConnection((current) => ({
        ...current,

        status: "error",

        errorMessage: "Access token is missing",
      }));

      return;
    }

    currentSocket.auth = {
      token,
    };

    setConnection((current) => ({
      ...current,

      status: "connecting",

      errorMessage: "",
    }));

    currentSocket.connect();
  }, []);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    function claimNotificationFocus() {
      if (!socket.connected || document.visibilityState !== "visible") {
        return;
      }

      socket.emit(SOCKET_EVENTS.NOTIFICATION_FOCUS, {});
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        claimNotificationFocus();
      }
    }

    socket.on("connect", claimNotificationFocus);

    window.addEventListener("focus", claimNotificationFocus);
    window.addEventListener("pointerdown", claimNotificationFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    claimNotificationFocus();

    return () => {
      socket.off("connect", claimNotificationFocus);
      window.removeEventListener("focus", claimNotificationFocus);
      window.removeEventListener("pointerdown", claimNotificationFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [socket]);

  const disconnectSocket = useCallback(() => {
    const currentSocket = socketRef.current;

    if (!currentSocket) {
      return;
    }

    currentSocket.disconnect();
  }, []);

  const isUserOnline = useCallback(
    (userId) => {
      const normalizedUserId = normalizeUserId(userId);

      if (!normalizedUserId) {
        return false;
      }

      return onlineUserIds.includes(normalizedUserId);
    },
    [onlineUserIds],
  );

  const value = useMemo(
    () => ({
      socket,

      ...connection,

      onlineUserIds,

      onlineContactCount: onlineUserIds.length,

      isConnected: connection.status === "connected",

      isUserOnline,

      connectSocket,

      disconnectSocket,
    }),
    [
      socket,
      connection,
      onlineUserIds,
      isUserOnline,
      connectSocket,
      disconnectSocket,
    ],
  );

  return (
    <SocketContext.Provider value={value}>{children}</SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error("useSocket must be used inside SocketProvider");
  }

  return context;
}

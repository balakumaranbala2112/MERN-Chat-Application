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

export function SocketProvider({ children }) {
  const { user } = useAuth();

  const socketRef = useRef(null);

  const [socket, setSocket] = useState(null);

  const [connection, setConnection] = useState(initialConnectionState);

  useEffect(() => {
    if (!user) {
      socketRef.current = null;
      setSocket(null);

      setConnection(initialConnectionState);

      return undefined;
    }

    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    if (!token) {
      setConnection({
        ...initialConnectionState,

        status: "error",

        errorMessage: "Access token is missing",
      });

      return undefined;
    }

    const nextSocket = io(env.socketUrl, {
      autoConnect: false,

      auth: {
        token,
      },

      transports: ["polling", "websocket"],

      reconnection: true,

      reconnectionDelay: 1000,

      reconnectionDelayMax: 5000,

      timeout: 10000,
    });

    socketRef.current = nextSocket;

    setSocket(nextSocket);

    setConnection({
      ...initialConnectionState,
      status: "connecting",
    });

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

    function handleConnectError(error) {
      setConnection((current) => ({
        ...current,

        status: "error",

        socketId: "",

        transport: "",

        errorMessage: error.message || "Socket connection failed",
      }));

      console.error("Socket connection error:", {
        message: error.message,
        data: error.data,
        active: nextSocket.active,
      });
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

  const disconnectSocket = useCallback(() => {
    const currentSocket = socketRef.current;

    if (!currentSocket) {
      return;
    }

    currentSocket.disconnect();
  }, []);

  const value = useMemo(
    () => ({
      socket,

      ...connection,

      isConnected: connection.status === "connected",

      connectSocket,

      disconnectSocket,
    }),
    [socket, connection, connectSocket, disconnectSocket],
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

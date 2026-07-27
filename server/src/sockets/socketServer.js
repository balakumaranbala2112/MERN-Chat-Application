const { Server } = require("socket.io");

const env = require("../config/env");

const { isAllowedOrigin } = require("../config/cors");

const {
  getOnlinePresencePeerIds,
  notifyPresencePeers,
} = require("../services/presence.service");

const socketAuth = require("./socketAuth.middleware");

const SOCKET_EVENTS = require("./socket.events");

const { userRoom } = require("./roomNames");

const { addConnection, removeConnection } = require("./connectionRegistry");

const registerSocketHandlers = require("./registerSocketHandlers");

function initializeSocketServer(httpServer) {
  const io = new Server(httpServer, {
    serveClient: false,

    transports: ["polling", "websocket"],

    cors: {
      origin: env.clientOrigins,

      methods: ["GET", "POST"],

      credentials: false,
    },

    allowRequest(request, callback) {
      const origin = request.headers.origin;

      const allowed = isAllowedOrigin(origin);

      callback(null, allowed);
    },

    pingInterval: 25000,
    pingTimeout: 20000,

    maxHttpBufferSize: 1_000_000,
  });

  io.use(socketAuth);

  io.on("connection", (socket) => {
    const user = socket.data.user;

    const userId = String(user._id);

    const personalRoom = userRoom(userId);

    socket.join(personalRoom);

    const connectionState = addConnection(userId, socket.id);

    console.log(
      [
        "Socket connected",
        `user=${user.email}`,
        `socket=${socket.id}`,
        `transport=${socket.conn.transport.name}`,
        `connections=${connectionState.connectionCount}`,
      ].join(" | "),
    );

    socket.emit(SOCKET_EVENTS.CONNECTION_READY, {
      socketId: socket.id,

      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        pic: user.pic,
      },

      personalRoom,

      transport: socket.conn.transport.name,

      connectionCount: connectionState.connectionCount,

      connectedAt: new Date().toISOString(),
    });

    io.to(personalRoom).emit(SOCKET_EVENTS.USER_CONNECTION_COUNT, {
      userId,

      connectionCount: connectionState.connectionCount,
    });

    registerSocketHandlers(socket, io);

    async function initializePresence() {
      const onlineUserIds = await getOnlinePresencePeerIds(userId);

      socket.emit(SOCKET_EVENTS.PRESENCE_SYNC, {
        onlineUserIds,

        syncedAt: new Date().toISOString(),
      });

      if (connectionState.becameOnline) {
        await notifyPresencePeers({
          io,
          userId,

          eventName: SOCKET_EVENTS.PRESENCE_USER_ONLINE,
        });
      }
    }

    initializePresence().catch((error) => {
      console.error("Presence initialization failed:", {
        userId,
        message: error.message,
      });
    });

    socket.conn.once("upgrade", () => {
      const transport = socket.conn.transport.name;

      console.log(
        [
          "Socket transport upgraded",
          `user=${user.email}`,
          `socket=${socket.id}`,
          `transport=${transport}`,
        ].join(" | "),
      );

      socket.emit(SOCKET_EVENTS.CONNECTION_TRANSPORT, {
        transport,
      });
    });

    socket.on("disconnecting", (reason) => {
      console.log(
        [
          "Socket disconnecting",
          `user=${user.email}`,
          `socket=${socket.id}`,
          `reason=${reason}`,
          `rooms=${[...socket.rooms].join(",")}`,
        ].join(" | "),
      );
    });

    socket.on("disconnect", (reason) => {
      const remainingState = removeConnection(userId, socket.id);

      console.log(
        [
          "Socket disconnected",
          `user=${user.email}`,
          `socket=${socket.id}`,
          `reason=${reason}`,
          `remainingConnections=${remainingState.connectionCount}`,
        ].join(" | "),
      );

      if (remainingState.connectionCount > 0) {
        io.to(personalRoom).emit(SOCKET_EVENTS.USER_CONNECTION_COUNT, {
          userId,

          connectionCount: remainingState.connectionCount,
        });
      }

      if (remainingState.becameOffline) {
        notifyPresencePeers({
          io,
          userId,

          eventName: SOCKET_EVENTS.PRESENCE_USER_OFFLINE,
        }).catch((error) => {
          console.error("Offline presence notification failed:", {
            userId,

            message: error.message,
          });
        });
      }
    });
  });

  return io;
}

module.exports = initializeSocketServer;

const { assertObjectId } = require("../utils/mongo");

const { chatRoom } = require("./roomNames");

const SOCKET_EVENTS = require("./socket.events");

function getJoinedChatIds(socket) {
  if (!(socket.data.joinedChatIds instanceof Set)) {
    socket.data.joinedChatIds = new Set();
  }

  return socket.data.joinedChatIds;
}

function getTypingChatIds(socket) {
  if (!(socket.data.typingChatIds instanceof Set)) {
    socket.data.typingChatIds = new Set();
  }

  return socket.data.typingChatIds;
}

function createSafeTypingUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    pic: user.pic,
  };
}

function emitTypingStopped({ socket, chatId }) {
  socket.to(chatRoom(chatId)).volatile.emit(SOCKET_EVENTS.TYPING_STOPPED, {
    chatId,

    userId: String(socket.data.user._id),

    stoppedAt: new Date().toISOString(),
  });
}

function registerTypingHandlers(socket) {
  const joinedChatIds = getJoinedChatIds(socket);
  const typingChatIds = getTypingChatIds(socket);

  socket.on(
    SOCKET_EVENTS.TYPING_START,

    (payload = {}) => {
      try {
        const chatId = String(payload?.chatId || "").trim();

        assertObjectId(chatId, "Chat ID");

        if (!joinedChatIds.has(chatId)) {
          return;
        }

        if (typingChatIds.has(chatId)) {
          return;
        }

        typingChatIds.add(chatId);

        socket
          .to(chatRoom(chatId))
          .volatile.emit(SOCKET_EVENTS.TYPING_STARTED, {
            chatId,

            user: createSafeTypingUser(socket.data.user),

            startedAt: new Date().toISOString(),
          });
      } catch {
        // Typing is ephemeral.
        // Invalid typing packets are
        // ignored instead of crashing
        // the connection.
      }
    },
  );

  socket.on(
    SOCKET_EVENTS.TYPING_STOP,

    (payload = {}) => {
      try {
        const chatId = String(payload.chatId || "").trim();

        assertObjectId(chatId, "Chat ID");

        if (!typingChatIds.has(chatId)) {
          return;
        }

        typingChatIds.delete(chatId);

        emitTypingStopped({
          socket,
          chatId,
        });
      } catch {
        // Ignore malformed ephemeral
        // typing-stop packets.
      }
    },
  );

  socket.on("disconnecting", () => {
    for (const chatId of typingChatIds) {
      emitTypingStopped({
        socket,
        chatId,
      });
    }

    typingChatIds.clear();
  });
}

module.exports = registerTypingHandlers;

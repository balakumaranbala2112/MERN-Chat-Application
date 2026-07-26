const Chat = require("../models/chat.model");

const { assertObjectId } = require("../utils/mongo");

const { chatRoom } = require("./roomNames");

const SOCKET_EVENTS = require("./socket.events");

const { getAcknowledger, toSocketFailure } = require("./socket.response");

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

function emitTypingStopped({ socket, chatId }) {
  socket.to(chatRoom(chatId)).volatile.emit(SOCKET_EVENTS.TYPING_STOPPED, {
    chatId,

    userId: String(socket.data.user._id),

    stoppedAt: new Date().toISOString(),
  });
}

function registerChatHandlers(socket) {
  const joinedChatIds = getJoinedChatIds(socket);
  const typingChatIds = getTypingChatIds(socket);

  socket.on(
    SOCKET_EVENTS.CHAT_JOIN,

    async (payload = {}, ack) => {
      const respond = getAcknowledger(ack);

      try {
        const chatId = String(payload.chatId || "").trim();

        assertObjectId(chatId, "Chat ID");

        const userId = socket.data.user._id;

        const membership = await Chat.exists({
          _id: chatId,
          users: userId,
        });

        if (!membership) {
          return respond({
            ok: false,

            code: "CHAT_ACCESS_DENIED",

            message: "Chat was not found or you do not have access",
          });
        }

        const room = chatRoom(chatId);

        await socket.join(room);

        joinedChatIds.add(chatId);

        return respond({
          ok: true,
          chatId,
          room,
        });
      } catch (error) {
        return respond(toSocketFailure(error));
      }
    },
  );

  socket.on(
    SOCKET_EVENTS.CHAT_LEAVE,

    async (payload = {}, ack) => {
      const respond = getAcknowledger(ack);

      try {
        const chatId = String(payload.chatId || "").trim();

        assertObjectId(chatId, "Chat ID");

        if (typingChatIds.has(chatId)) {
          typingChatIds.delete(chatId);

          emitTypingStopped({
            socket,
            chatId,
          });
        }

        joinedChatIds.delete(chatId);

        const room = chatRoom(chatId);

        await socket.leave(room);

        return respond({
          ok: true,
          chatId,
          room,
        });
      } catch (error) {
        return respond(toSocketFailure(error));
      }
    },
  );
}

module.exports = registerChatHandlers;

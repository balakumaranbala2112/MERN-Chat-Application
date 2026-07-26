const Chat = require("../models/chat.model");

const { assertObjectId } = require("../utils/mongo");

const { chatRoom } = require("./roomNames");

const SOCKET_EVENTS = require("../sockets/socket.events");

const { getAcknowledger, toSocketFailure } = require("./socket.response");

function registerChatHandlers(socket) {
  socket.on(
    SOCKET_EVENTS.CHAT_JOIN,

    async (payload = {}, ack) => {
      const respond = getAcknowledger(ack);

      try {
        const chatId = String(payload?.chatId ?? "").trim();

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

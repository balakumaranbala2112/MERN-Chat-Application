const { createTextMessage } = require("../services/message.service");

const { deliverCreatedMessage } = require("./message.delivery");

const SOCKET_EVENTS = require("./socket.events");

const { getAcknowledger, toSocketFailure } = require("./socket.response");

function registerMessageHandlers(socket, io) {
  socket.on(
    SOCKET_EVENTS.MESSAGE_SEND,

    async (payload = {}, ack) => {
      const respond = getAcknowledger(ack);

      try {
        const senderId = socket.data.user._id;

        const result = await createTextMessage({
          senderId,
          chatId: payload.chatId,
          content: payload.content,
          clientMessageId: payload.clientMessageId,
        });

        if (result.created) {
          deliverCreatedMessage({
            io,
            sourceSocket: socket,
            senderId,
            memberIds: result.memberIds,
            message: result.message,
          });
        }

        return respond({
          ok: true,
          created: result.created,
          message: result.message,
        });
      } catch (error) {
        return respond(toSocketFailure(error));
      }
    },
  );
}

module.exports = registerMessageHandlers;

const { createTextMessage } = require("../services/message.service");

const { sameObjectId } = require("../utils/mongo");

const { userRoom } = require("./roomNames");

const { getNotificationSocketId } = require("./connectionRegistry");

const SOCKET_EVENTS = require("./socket.events");

const { getAcknowledger, toSocketFailure } = require("./socket.response");

function broadcastToOtherMemberTabs({ socket, senderId, memberIds, message }) {
  let broadcastOperator = socket.to(userRoom(senderId));

  for (const memberId of memberIds) {
    if (sameObjectId(memberId, senderId)) {
      continue;
    }

    broadcastOperator = broadcastOperator.to(userRoom(memberId));
  }

  broadcastOperator.emit(SOCKET_EVENTS.MESSAGE_NEW, {
    message,
  });
}

function sendRecipientNotifications({ io, senderId, memberIds, message }) {
  const notifiedUserIds = new Set();

  for (const memberId of memberIds) {
    if (sameObjectId(memberId, senderId)) {
      continue;
    }

    const normalizedMemberId = String(memberId);

    if (notifiedUserIds.has(normalizedMemberId)) {
      continue;
    }

    notifiedUserIds.add(normalizedMemberId);

    const notificationSocketId = getNotificationSocketId(normalizedMemberId);

    if (!notificationSocketId) {
      continue;
    }

    io.to(notificationSocketId).emit(SOCKET_EVENTS.NOTIFICATION_NEW, {
      message,

      notifiedAt: new Date().toISOString(),
    });
  }
}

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
          broadcastToOtherMemberTabs({
            socket,
            senderId,

            memberIds: result.memberIds,

            message: result.message,
          });

          sendRecipientNotifications({
            io,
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

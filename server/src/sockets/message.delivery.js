const { sameObjectId } = require("../utils/mongo");
const { userRoom } = require("./roomNames");
const { getNotificationSocketId } = require("./connectionRegistry");
const SOCKET_EVENTS = require("./socket.events");

function getUniqueMemberIds(memberIds) {
  return [
    ...new Set(
      memberIds.map((memberId) => {
        return String(memberId);
      }),
    ),
  ];
}

function broadcastMessageToMemberTabs({
  io,
  sourceSocket = null,
  senderId,
  memberIds,
  message,
}) {
  const uniqueMemberIds = getUniqueMemberIds(memberIds);

  for (const memberId of uniqueMemberIds) {
    if (sameObjectId(memberId, senderId)) {
      if (sourceSocket) {
        sourceSocket.to(userRoom(senderId)).emit(SOCKET_EVENTS.MESSAGE_NEW, {
          message,
        });
      } else {
        io.to(userRoom(senderId)).emit(SOCKET_EVENTS.MESSAGE_NEW, {
          message,
        });
      }
    } else {
      io.to(userRoom(memberId)).emit(SOCKET_EVENTS.MESSAGE_NEW, {
        message,
      });
    }
  }
}

function sendRecipientNotifications({ io, senderId, memberIds, message }) {
  const uniqueMemberIds = getUniqueMemberIds(memberIds);

  for (const memberId of uniqueMemberIds) {
    if (sameObjectId(memberId, senderId)) {
      continue;
    }

    const notificationSocketId = getNotificationSocketId(memberId);

    if (notificationSocketId) {
      io.to(notificationSocketId).emit(SOCKET_EVENTS.NOTIFICATION_NEW, {
        message,
        notifiedAt: new Date().toISOString(),
      });
    } else {
      io.to(userRoom(memberId)).emit(SOCKET_EVENTS.NOTIFICATION_NEW, {
        message,
        notifiedAt: new Date().toISOString(),
      });
    }
  }
}

function deliverCreatedMessage({
  io,
  sourceSocket = null,
  senderId,
  memberIds,
  message,
}) {
  broadcastMessageToMemberTabs({
    io,
    sourceSocket,
    senderId,
    memberIds,
    message,
  });

  sendRecipientNotifications({
    io,
    sourceSocket,
    senderId,
    memberIds,
    message,
  });
}

module.exports = {
  deliverCreatedMessage,
};

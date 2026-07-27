const { markNotificationSocket } = require("./connectionRegistry");

const SOCKET_EVENTS = require("./socket.events");

const { getAcknowledger } = require("./socket.response");

function registerNotificationHandlers(socket) {
  socket.on(
    SOCKET_EVENTS.NOTIFICATION_FOCUS,

    (payload = {}, ack) => {
      void payload;

      const respond = getAcknowledger(ack);
      const userId = socket.data.user._id;
      const selected = markNotificationSocket(userId, socket.id);

      return respond({
        ok: selected,
        socketId: selected ? socket.id : null,
      });
    },
  );
}

module.exports = registerNotificationHandlers;

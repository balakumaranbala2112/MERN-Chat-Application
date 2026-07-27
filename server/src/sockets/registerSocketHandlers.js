const registerChatHandlers = require("./chat.handlers");

const registerMessageHandlers = require("./message.handlers");

const registerTypingHandlers = require("./typing.handlers");

const registerNotificationHandlers = require("./notification.handlers");

function registerSocketHandlers(socket, io) {
  registerChatHandlers(socket);

  registerMessageHandlers(socket, io);

  registerTypingHandlers(socket);

  registerNotificationHandlers(socket);
}

module.exports = registerSocketHandlers;

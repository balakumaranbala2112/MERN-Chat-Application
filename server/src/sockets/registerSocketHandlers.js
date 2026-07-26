const registerChatHandlers = require("./chat.handlers");

const registerMessageHandlers = require("./message.handlers");

const registerTypingHandlers = require("./typing.handlers");

function registerSocketHandlers(socket) {
  registerChatHandlers(socket);

  registerMessageHandlers(socket);

  registerTypingHandlers(socket);
}

module.exports = registerSocketHandlers;

const registerChatHandlers = require("./chat.handlers");

const registerMessageHandlers = require("./message.handlers");

function registerSocketHandlers(socket) {
  registerChatHandlers(socket);

  registerMessageHandlers(socket);
}

module.exports = registerSocketHandlers;

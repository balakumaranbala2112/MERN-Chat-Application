const SOCKET_EVENTS = Object.freeze({
  CONNECTION_READY: "connection:ready",
  CONNECTION_TRANSPORT: "connection:transport",

  USER_CONNECTION_COUNT: "connection:user-count",

  CHAT_JOIN: "chat:join",
  CHAT_LEAVE: "chat:leave",

  MESSAGE_SEND: "message:send",
  MESSAGE_NEW: "message:new",
});

module.exports = SOCKET_EVENTS;

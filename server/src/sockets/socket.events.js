const SOCKET_EVENTS = Object.freeze({
  CONNECTION_READY: "connection:ready",

  CONNECTION_TRANSPORT: "connection:transport",

  USER_CONNECTION_COUNT: "connection:user-count",

  PRESENCE_SYNC: "presence:sync",

  PRESENCE_USER_ONLINE: "presence:user-online",

  PRESENCE_USER_OFFLINE: "presence:user-offline",

  CHAT_JOIN: "chat:join",

  CHAT_LEAVE: "chat:leave",

  CHAT_CREATED: "chat:created",

  CHAT_UPDATED: "chat:updated",

  CHAT_REMOVED: "chat:removed",

  MESSAGE_SEND: "message:send",

  MESSAGE_NEW: "message:new",

  NOTIFICATION_FOCUS: "notification:focus",

  NOTIFICATION_NEW: "notification:new",

  TYPING_START: "typing:start",

  TYPING_STOP: "typing:stop",

  TYPING_STARTED: "typing:started",

  TYPING_STOPPED: "typing:stopped",
});

module.exports = SOCKET_EVENTS;

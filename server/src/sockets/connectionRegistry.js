const socketIdsByUserId = new Map();
const notificationSocketIdByUserId = new Map();

function normalizeUserId(userId) {
  return String(userId);
}

function getFallbackSocketId(socketIds) {
  let fallbackSocketId = null;

  for (const socketId of socketIds) {
    fallbackSocketId = socketId;
  }

  return fallbackSocketId;
}

function addConnection(userId, socketId) {
  const normalizedUserId = normalizeUserId(userId);

  let socketIds = socketIdsByUserId.get(normalizedUserId);

  const wasOffline = !socketIds;

  if (!socketIds) {
    socketIds = new Set();

    socketIdsByUserId.set(normalizedUserId, socketIds);
  }

  socketIds.add(socketId);

  if (!notificationSocketIdByUserId.has(normalizedUserId)) {
    notificationSocketIdByUserId.set(normalizedUserId, socketId);
  }

  return {
    becameOnline: wasOffline,

    connectionCount: socketIds.size,

    notificationSocketId: notificationSocketIdByUserId.get(normalizedUserId),
  };
}

function markNotificationSocket(userId, socketId) {
  const normalizedUserId = normalizeUserId(userId);

  const socketIds = socketIdsByUserId.get(normalizedUserId);

  if (!socketIds || !socketIds.has(socketId)) {
    return false;
  }

  notificationSocketIdByUserId.set(normalizedUserId, socketId);

  return true;
}

function getNotificationSocketId(userId) {
  const normalizedUserId = normalizeUserId(userId);

  const socketIds = socketIdsByUserId.get(normalizedUserId);

  if (!socketIds || socketIds.size === 0) {
    return null;
  }

  const preferredSocketId = notificationSocketIdByUserId.get(normalizedUserId);

  if (preferredSocketId && socketIds.has(preferredSocketId)) {
    return preferredSocketId;
  }

  const fallbackSocketId = getFallbackSocketId(socketIds);

  if (fallbackSocketId) {
    notificationSocketIdByUserId.set(normalizedUserId, fallbackSocketId);
  }

  return fallbackSocketId;
}

function removeConnection(userId, socketId) {
  const normalizedUserId = normalizeUserId(userId);

  const socketIds = socketIdsByUserId.get(normalizedUserId);

  if (!socketIds) {
    return {
      becameOffline: false,
      connectionCount: 0,
      notificationSocketId: null,
    };
  }

  socketIds.delete(socketId);

  if (socketIds.size === 0) {
    socketIdsByUserId.delete(normalizedUserId);
    notificationSocketIdByUserId.delete(normalizedUserId);

    return {
      becameOffline: true,
      connectionCount: 0,
      notificationSocketId: null,
    };
  }

  const currentNotificationSocketId =
    notificationSocketIdByUserId.get(normalizedUserId);

  if (currentNotificationSocketId === socketId) {
    const fallbackSocketId = getFallbackSocketId(socketIds);

    notificationSocketIdByUserId.set(normalizedUserId, fallbackSocketId);
  }

  return {
    becameOffline: false,

    connectionCount: socketIds.size,

    notificationSocketId: notificationSocketIdByUserId.get(normalizedUserId),
  };
}

function getConnectionCount(userId) {
  const socketIds = socketIdsByUserId.get(normalizeUserId(userId));

  return socketIds?.size || 0;
}

function isUserConnected(userId) {
  return getConnectionCount(userId) > 0;
}

function getConnectedUserIds() {
  return [...socketIdsByUserId.keys()];
}

module.exports = {
  addConnection,
  markNotificationSocket,
  getNotificationSocketId,
  removeConnection,
  getConnectionCount,
  isUserConnected,
  getConnectedUserIds,
};

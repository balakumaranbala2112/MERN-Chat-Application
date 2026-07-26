const socketIdsByUserId = new Map();

function addConnection(userId, socketId) {
  const normalizedUserId = String(userId);

  let socketIds = socketIdsByUserId.get(normalizedUserId);

  const wasOffline = !socketIds;

  if (!socketIds) {
    socketIds = new Set();

    socketIdsByUserId.set(normalizedUserId, socketIds);
  }

  socketIds.add(socketId);

  return {
    becameOnline: wasOffline,

    connectionCount: socketIds.size,
  };
}

function removeConnection(userId, socketId) {
  const normalizedUserId = String(userId);

  const socketIds = socketIdsByUserId.get(normalizedUserId);

  if (!socketIds) {
    return {
      becameOffline: false,
      connectionCount: 0,
    };
  }

  socketIds.delete(socketId);

  if (socketIds.size === 0) {
    socketIdsByUserId.delete(normalizedUserId);

    return {
      becameOffline: true,
      connectionCount: 0,
    };
  }

  return {
    becameOffline: false,

    connectionCount: socketIds.size,
  };
}

function getConnectionCount(userId) {
  const socketIds = socketIdsByUserId.get(String(userId));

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
  removeConnection,
  getConnectionCount,
  isUserConnected,
  getConnectedUserIds,
};

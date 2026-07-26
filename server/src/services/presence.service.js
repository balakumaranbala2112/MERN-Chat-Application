const Chat = require("../models/chat.model");

const { sameObjectId } = require("../utils/mongo");
const { isUserConnected } = require("../sockets/connectionRegistry");
const { userRoom } = require("../sockets/roomNames");

async function getPresencePeerIds(userId) {
  const chats = await Chat.find({
    users: userId,
  })
    .select("users")
    .lean();

  const peerIdSet = new Set();

  for (const chat of chats) {
    for (const memberId of chat.users) {
      if (sameObjectId(memberId, userId)) {
        continue;
      }

      peerIdSet.add(String(memberId));
    }
  }

  return [...peerIdSet];
}

async function getOnlinePresencePeerIds(userId) {
  const peerIds = await getPresencePeerIds(userId);

  return peerIds.filter((peerId) => {
    return isUserConnected(peerId);
  });
}

async function notifyPresencePeers({ io, userId, eventName }) {
  const peerIds = await getPresencePeerIds(userId);

  const payload = {
    userId: String(userId),

    changedAt: new Date().toISOString(),
  };

  for (const peerId of peerIds) {
    io.to(userRoom(peerId)).emit(eventName, payload);
  }

  return {
    notifiedPeerCount: peerIds.length,
  };
}

module.exports = {
  getPresencePeerIds,
  getOnlinePresencePeerIds,
  notifyPresencePeers,
};

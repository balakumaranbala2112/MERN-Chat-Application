import { getDirectChatPartner, sameId } from "./chat.utils";

export function getOnlineMemberCount({
  chat,
  currentUserId,
  isConnected,
  isUserOnline,
}) {
  if (!chat || !Array.isArray(chat.users)) {
    return 0;
  }

  return chat.users.reduce((onlineCount, member) => {
    const memberIsCurrentUser = sameId(member, currentUserId);

    const memberIsOnline = memberIsCurrentUser
      ? isConnected
      : isUserOnline(member._id);

    return memberIsOnline ? onlineCount + 1 : onlineCount;
  }, 0);
}

export function getChatPresenceLabel({
  chat,
  currentUserId,
  isConnected,
  isUserOnline,
}) {
  if (!chat) {
    return "";
  }

  if (!chat.isGroupChat) {
    const partner = getDirectChatPartner(chat, currentUserId);

    if (!partner) {
      return "Offline";
    }

    return isUserOnline(partner._id) ? "Online" : "Offline";
  }

  const onlineCount = getOnlineMemberCount({
    chat,
    currentUserId,
    isConnected,
    isUserOnline,
  });

  return `${onlineCount} of ${chat.users.length} online`;
}

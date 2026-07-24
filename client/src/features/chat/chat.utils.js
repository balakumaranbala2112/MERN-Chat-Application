export function getDirectChatPartner(chat, currentUserId) {
  if (!chat || chat.isGroupChat || !Array.isArray(chat.users)) {
    return null;
  }

  return (
    chat.users.find((chatUser) => {
      return String(chatUser._id) !== String(currentUserId);
    }) || null
  );
}

export function getChatTitle(chat, currentUserId) {
  if (!chat) {
    return "Unknown chat";
  }

  if (chat.isGroupChat) {
    return chat.chatName || "Unnamed group";
  }

  const partner = getDirectChatPartner(chat, currentUserId);

  return partner?.name || "Unknown user";
}

export function getChatSubtitle(chat) {
  if (!chat) {
    return "";
  }

  if (chat.latestMessage) {
    return chat.latestMessage.content;
  }

  return chat.isGroupChat
    ? `${chat.users?.length || 0} members`
    : "No messages yet";
}

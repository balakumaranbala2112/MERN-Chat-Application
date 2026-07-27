export function getEntityId(value) {
  if (!value) {
    return "";
  }

  if (typeof value === "object" && value._id) {
    return String(value._id);
  }

  return String(value);
}

export function sameId(firstValue, secondValue) {
  return getEntityId(firstValue) === getEntityId(secondValue);
}

export function getDirectChatPartner(chat, currentUserId) {
  if (!chat || chat.isGroupChat || !Array.isArray(chat.users)) {
    return null;
  }

  return (
    chat.users.find((chatUser) => {
      return !sameId(chatUser, currentUserId);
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

  const latestMessage = chat.latestMessage;

  if (!latestMessage) {
    return chat.isGroupChat
      ? `${chat.users?.length || 0} members`
      : "No messages yet";
  }

  if (latestMessage.messageType === "image") {
    return latestMessage.content ? `Image: ${latestMessage.content}` : "Image";
  }

  if (latestMessage.messageType === "file") {
    const fileName = latestMessage.attachment?.originalName;

    return fileName ? `File: ${fileName}` : "File attachment";
  }

  return latestMessage.content || "New message";
}

export function upsertChatAtTop(chats, incomingChat) {
  return [
    incomingChat,

    ...chats.filter((chat) => {
      return !sameId(chat, incomingChat);
    }),
  ];
}

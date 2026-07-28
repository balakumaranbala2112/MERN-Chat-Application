import { getEntityId, sameId } from "./chat.utils.js";

export function generateClientMessageId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return [Date.now(), Math.random().toString(36).slice(2)].join("-");
}

export function messagesMatch(firstMessage, secondMessage) {
  if (
    firstMessage?._id &&
    secondMessage?._id &&
    sameId(firstMessage._id, secondMessage._id)
  ) {
    return true;
  }

  const firstClientId = firstMessage?.clientMessageId;

  const secondClientId = secondMessage?.clientMessageId;

  if (!firstClientId || !secondClientId) {
    return false;
  }

  return (
    firstClientId === secondClientId &&
    sameId(firstMessage.sender, secondMessage.sender)
  );
}

export function upsertMessage(messages, incomingMessage) {
  const existingIndex = messages.findIndex((message) => {
    return messagesMatch(message, incomingMessage);
  });

  let nextMessages;

  if (existingIndex === -1) {
    nextMessages = [...messages, incomingMessage];
  } else {
    nextMessages = [...messages];

    nextMessages[existingIndex] = {
      ...nextMessages[existingIndex],
      ...incomingMessage,
    };
  }

  return nextMessages.sort((first, second) => {
    const timeDifference =
      new Date(first.createdAt).getTime() -
      new Date(second.createdAt).getTime();

    if (timeDifference !== 0) {
      return timeDifference;
    }

    return getEntityId(first._id).localeCompare(getEntityId(second._id));
  });
}

export function mergeMessages(...messageGroups) {
  return messageGroups.flat().reduce((messages, message) => {
    return upsertMessage(messages, message);
  }, []);
}

export function createOptimisticMessage({
  currentUser,
  chatId,
  content,
  clientMessageId,
}) {
  return {
    _id: `temporary:${clientMessageId}`,

    clientMessageId,

    sender: {
      _id: currentUser._id,
      name: currentUser.name,
      email: currentUser.email,
      pic: currentUser.pic,
    },

    chat: chatId,
    content,

    createdAt: new Date().toISOString(),

    updatedAt: new Date().toISOString(),

    deliveryStatus: "sending",

    failureReason: "",
  };
}

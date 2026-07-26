const Chat = require("../models/chat.model");
const Message = require("../models/message.model");

const AppError = require("../utils/AppError");

const { assertObjectId, sameObjectId } = require("../utils/mongo");

const {
  encodeMessageCursor,
  decodeMessageCursor,
} = require("../utils/messageCursor");

const DEFAULT_MESSAGE_LIMIT = 30;
const MAX_MESSAGE_LIMIT = 50;

function populateMessageQuery(query) {
  return query.populate({
    path: "sender",
    select: "name email pic",
  });
}

function normalizeContent(value) {
  const content = String(value || "").trim();

  if (!content) {
    throw new AppError("Message content is required", 400);
  }

  if (content.length > 2000) {
    throw new AppError("Message cannot exceed 2000 characters", 400);
  }

  return content;
}

function normalizeClientMessageId(value) {
  const clientMessageId = String(value || "").trim();

  if (!/^[a-zA-Z0-9_-]{10,100}$/.test(clientMessageId)) {
    throw new AppError("Client message ID is invalid", 400);
  }

  return clientMessageId;
}

function parseMessageLimit(value) {
  if (value === undefined || value === null || value === "") {
    return DEFAULT_MESSAGE_LIMIT;
  }

  const limit = Number(value);

  if (!Number.isInteger(limit) || limit < 1) {
    throw new AppError("Message limit must be a positive integer", 400);
  }

  return Math.min(limit, MAX_MESSAGE_LIMIT);
}

async function getChatForMember({ chatId, userId }) {
  assertObjectId(chatId, "Chat ID");

  const chat = await Chat.findOne({
    _id: chatId,
    users: userId,
  })
    .select("_id users")
    .lean();

  if (!chat) {
    throw new AppError("Chat was not found or you do not have access", 404);
  }

  return chat;
}

async function findMessageByClientId({ senderId, clientMessageId }) {
  const message = await populateMessageQuery(
    Message.findOne({
      sender: senderId,
      clientMessageId,
    }),
  ).lean();

  return message;
}

function assertSameIdempotentRequest({ existingMessage, chatId, content }) {
  const sameChat = sameObjectId(existingMessage.chat, chatId);

  const sameContent = existingMessage.content === content;

  if (!sameChat || !sameContent) {
    throw new AppError(
      "This client message ID was already used for a different message",
      409,
    );
  }
}

async function listMessages({ currentUserId, chatId, cursor, limit }) {
  const chat = await getChatForMember({
    chatId,
    userId: currentUserId,
  });

  const pageSize = parseMessageLimit(limit);

  const decodedCursor = decodeMessageCursor(cursor);

  const filter = {
    chat: chat._id,
  };

  if (decodedCursor) {
    filter.$or = [
      {
        createdAt: {
          $lt: decodedCursor.createdAt,
        },
      },

      {
        createdAt: decodedCursor.createdAt,

        _id: {
          $lt: decodedCursor.id,
        },
      },
    ];
  }

  let messages = await populateMessageQuery(
    Message.find(filter)
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .limit(pageSize + 1),
  ).lean();

  const hasMore = messages.length > pageSize;

  if (hasMore) {
    messages = messages.slice(0, pageSize);
  }

  const oldestMessage = messages[messages.length - 1];

  const nextCursor =
    hasMore && oldestMessage ? encodeMessageCursor(oldestMessage) : null;

  messages.reverse();

  return {
    messages,

    pagination: {
      limit: pageSize,
      hasMore,
      nextCursor,
    },
  };
}

async function createTextMessage({
  senderId,
  chatId,
  content,
  clientMessageId,
}) {
  assertObjectId(chatId, "Chat ID");

  const normalizedContent = normalizeContent(content);

  const normalizedClientMessageId = normalizeClientMessageId(clientMessageId);

  const chat = await getChatForMember({
    chatId,
    userId: senderId,
  });

  const memberIds = chat.users.map((memberId) => {
    return String(memberId);
  });

  const existingMessage = await findMessageByClientId({
    senderId,
    clientMessageId: normalizedClientMessageId,
  });

  if (existingMessage) {
    assertSameIdempotentRequest({
      existingMessage,
      chatId,
      content: normalizedContent,
    });

    return {
      message: existingMessage,
      memberIds,
      created: false,
    };
  }

  let createdMessage = null;

  try {
    createdMessage = await Message.create({
      sender: senderId,
      chat: chat._id,

      clientMessageId: normalizedClientMessageId,

      content: normalizedContent,
    });
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const duplicateMessage = await findMessageByClientId({
      senderId,

      clientMessageId: normalizedClientMessageId,
    });

    if (!duplicateMessage) {
      throw error;
    }

    assertSameIdempotentRequest({
      existingMessage: duplicateMessage,

      chatId,

      content: normalizedContent,
    });

    return {
      message: duplicateMessage,
      memberIds,
      created: false,
    };
  }

  try {
    const updatedChat = await Chat.findOneAndUpdate(
      {
        _id: chat._id,
        users: senderId,
      },
      {
        $set: {
          latestMessage: createdMessage._id,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    ).select("_id");

    if (!updatedChat) {
      throw new AppError("You are no longer a member of this chat", 403);
    }
  } catch (error) {
    try {
      await Message.deleteOne({
        _id: createdMessage._id,
      });
    } catch (cleanupError) {
      console.error("Failed to roll back message:", cleanupError);
    }

    throw error;
  }

  const populatedMessage = await populateMessageQuery(
    Message.findById(createdMessage._id),
  ).lean();

  if (!populatedMessage) {
    throw new AppError("Message was saved but could not be loaded", 500);
  }

  return {
    message: populatedMessage,
    memberIds,
    created: true,
  };
}

module.exports = {
  listMessages,
  createTextMessage,
  getChatForMember,
};

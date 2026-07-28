const crypto = require("crypto");
const path = require("path");

const Chat = require("../models/chat.model");
const Message = require("../models/message.model");

const AppError = require("../utils/AppError");
const { assertObjectId, sameObjectId } = require("../utils/mongo");
const {
  encodeMessageCursor,
  decodeMessageCursor,
} = require("../utils/messageCursor");

const {
  uploadAttachmentBuffer,
  deleteCloudinaryAsset,
} = require("./cloudinary.service");

const DEFAULT_MESSAGE_LIMIT = 30;
const MAX_MESSAGE_LIMIT = 50;

function populateMessageQuery(query) {
  return query.populate({
    path: "sender",

    select: "name email pic",
  });
}

function normalizeTextContent(value) {
  const content = String(value || "").trim();

  if (!content) {
    throw new AppError("Message content is required", 400);
  }

  if (content.length > 2000) {
    throw new AppError("Message cannot exceed 2000 characters", 400);
  }

  return content;
}

function normalizeCaption(value) {
  const caption = String(value || "").trim();

  if (caption.length > 2000) {
    throw new AppError("Attachment caption cannot exceed 2000 characters", 400);
  }

  return caption;
}

function normalizeClientMessageId(value) {
  const clientMessageId = String(value || "").trim();

  if (!/^[a-zA-Z0-9_-]{10,100}$/.test(clientMessageId)) {
    throw new AppError("Client message ID is invalid", 400);
  }

  return clientMessageId;
}

function normalizeOriginalName(value) {
  const baseName = path.basename(String(value || "attachment"));

  const cleanedName = baseName.replace(/[\u0000-\u001f\u007f]/g, "").trim();

  return (cleanedName || "attachment").slice(0, 255);
}

function createFileHash(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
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
    isArchived: { $ne: true },
  })
    .select("_id users")
    .lean();

  if (!chat) {
    throw new AppError("Chat was not found, you do not have access, or the chat is archived", 404);
  }

  return chat;
}

async function findMessageByClientId({ senderId, clientMessageId }) {
  return populateMessageQuery(
    Message.findOne({
      sender: senderId,

      clientMessageId,
    }),
  ).lean();
}

function getChatMemberIds(chat) {
  return chat.users.map((memberId) => {
    return String(memberId);
  });
}

function assertSameTextRequest({ existingMessage, chatId, content }) {
  const sameChat = sameObjectId(existingMessage.chat, chatId);

  const sameType = existingMessage.messageType === "text";

  const sameContent = existingMessage.content === content;

  if (!sameChat || !sameType || !sameContent) {
    throw new AppError(
      "This client message ID was already used for a different message",
      409,
    );
  }
}

function assertSameAttachmentRequest({
  existingMessage,
  chatId,
  caption,
  fileHash,
  originalName,
  mimeType,
}) {
  const sameChat = sameObjectId(existingMessage.chat, chatId);

  const attachment = existingMessage.attachment;

  const attachmentMessage =
    existingMessage.messageType === "image" ||
    existingMessage.messageType === "file";

  const sameRequest =
    sameChat &&
    attachmentMessage &&
    existingMessage.content === caption &&
    attachment?.contentHash === fileHash &&
    attachment?.originalName === originalName &&
    attachment?.mimeType === mimeType;

  if (!sameRequest) {
    throw new AppError(
      "This client message ID was already used for a different message",
      409,
    );
  }
}

async function updateLatestMessage({ chatId, senderId, messageId }) {
  const updatedChat = await Chat.findOneAndUpdate(
    {
      _id: chatId,

      users: senderId,
    },

    {
      $set: {
        latestMessage: messageId,
      },
    },

    {
      new: true,

      runValidators: true,
    },
  )
    .select("_id")
    .lean();

  if (!updatedChat) {
    throw new AppError("You are no longer a member of this chat", 403);
  }
}

async function getPopulatedMessage(messageId) {
  const message = await populateMessageQuery(
    Message.findById(messageId),
  ).lean();

  if (!message) {
    throw new AppError("Message was saved but could not be loaded", 500);
  }

  return message;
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

  const normalizedContent = normalizeTextContent(content);
  const normalizedClientMessageId = normalizeClientMessageId(clientMessageId);

  const chat = await getChatForMember({
    chatId,
    userId: senderId,
  });

  const memberIds = getChatMemberIds(chat);

  const existingMessage = await findMessageByClientId({
    senderId,
    clientMessageId: normalizedClientMessageId,
  });

  if (existingMessage) {
    assertSameTextRequest({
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

  let createdMessage;

  try {
    createdMessage = await Message.create({
      sender: senderId,
      chat: chat._id,
      clientMessageId: normalizedClientMessageId,
      messageType: "text",
      content: normalizedContent,
      attachment: null,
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

    assertSameTextRequest({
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
    await updateLatestMessage({
      chatId: chat._id,
      senderId,
      messageId: createdMessage._id,
    });
  } catch (error) {
    await Message.deleteOne({
      _id: createdMessage._id,
    });

    throw error;
  }

  const populatedMessage = await getPopulatedMessage(createdMessage._id);

  return {
    message: populatedMessage,
    memberIds,
    created: true,
  };
}

async function createAttachmentMessage({
  senderId,
  chatId,
  caption,
  clientMessageId,
  file,
}) {
  assertObjectId(chatId, "Chat ID");

  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new AppError("Attachment file is required", 400);
  }

  if (file.size < 1) {
    throw new AppError("Attachment cannot be empty", 400);
  }

  const normalizedCaption = normalizeCaption(caption);

  const normalizedClientMessageId = normalizeClientMessageId(clientMessageId);

  const originalName = normalizeOriginalName(file.originalname);

  const mimeType = String(file.mimetype || "").trim();

  const fileHash = createFileHash(file.buffer);

  const chat = await getChatForMember({
    chatId,
    userId: senderId,
  });

  const memberIds = getChatMemberIds(chat);

  const existingMessage = await findMessageByClientId({
    senderId,
    clientMessageId: normalizedClientMessageId,
  });

  if (existingMessage) {
    assertSameAttachmentRequest({
      existingMessage,
      chatId,
      caption: normalizedCaption,
      fileHash,
      originalName,
      mimeType,
    });

    return {
      message: existingMessage,
      memberIds,
      created: false,
    };
  }

  const uploadedAsset = await uploadAttachmentBuffer({
    buffer: file.buffer,
    mimeType,
    originalName,
  });

  const messageType = mimeType.startsWith("image/") ? "image" : "file";

  let createdMessage;

  try {
    createdMessage = await Message.create({
      sender: senderId,
      chat: chat._id,
      clientMessageId: normalizedClientMessageId,
      messageType,
      content: normalizedCaption,
      attachment: {
        assetId: uploadedAsset.assetId,
        publicId: uploadedAsset.publicId,
        secureUrl: uploadedAsset.secureUrl,
        resourceType: uploadedAsset.resourceType,
        originalName,
        mimeType,
        size: uploadedAsset.bytes || file.size,
        format: uploadedAsset.format,
        width: uploadedAsset.width,
        height: uploadedAsset.height,
        contentHash: fileHash,
      },
    });
  } catch (error) {
    await deleteCloudinaryAsset({
      publicId: uploadedAsset.publicId,
      resourceType: uploadedAsset.resourceType,
    });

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

    assertSameAttachmentRequest({
      existingMessage: duplicateMessage,
      chatId,
      caption: normalizedCaption,
      fileHash,
      originalName,
      mimeType,
    });

    return {
      message: duplicateMessage,
      memberIds,
      created: false,
    };
  }

  try {
    await updateLatestMessage({
      chatId: chat._id,
      senderId,
      messageId: createdMessage._id,
    });
  } catch (error) {
    await Message.deleteOne({
      _id: createdMessage._id,
    });

    await deleteCloudinaryAsset({
      publicId: uploadedAsset.publicId,
      resourceType: uploadedAsset.resourceType,
    });

    throw error;
  }

  const populatedMessage = await getPopulatedMessage(createdMessage._id);

  return {
    message: populatedMessage,
    memberIds,
    created: true,
  };
}

module.exports = {
  listMessages,

  createTextMessage,

  createAttachmentMessage,

  getChatForMember,
};

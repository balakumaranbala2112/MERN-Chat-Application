const Chat = require("../models/chat.model");
const User = require("../models/user.model");
const Message = require("../models/message.model");

const AppError = require("../utils/AppError");

const { assertObjectId, sameObjectId } = require("../utils/mongo");

const MIN_GROUP_NAME_LENGTH = 3;
const MAX_GROUP_NAME_LENGTH = 80;

const MIN_GROUP_MEMBERS = 3;
const MAX_GROUP_MEMBERS = 50;

function populateChatQuery(query) {
  return query
    .populate({
      path: "users",
      select: "name email pic createdAt",
    })
    .populate({
      path: "groupAdmin",
      select: "name email pic",
    })
    .populate({
      path: "latestMessage",

      select: [
        "sender",
        "chat",
        "clientMessageId",
        "messageType",
        "content",
        "attachment",
        "createdAt",
        "updatedAt",
      ].join(" "),

      populate: {
        path: "sender",
        select: "name email pic",
      },
    });
}

async function getPopulatedChatById(chatId) {
  const chat = await populateChatQuery(Chat.findById(chatId)).lean();

  return chat;
}

function normalizeGroupName(value) {
  const groupName = String(value || "")
    .trim()
    .replace(/\s+/g, " ");

  if (groupName.length < MIN_GROUP_NAME_LENGTH) {
    throw new AppError(
      `Group name must contain at least ${MIN_GROUP_NAME_LENGTH} characters`,
      400,
    );
  }

  if (groupName.length > MAX_GROUP_NAME_LENGTH) {
    throw new AppError(
      `Group name cannot exceed ${MAX_GROUP_NAME_LENGTH} characters`,
      400,
    );
  }

  return groupName;
}

function normalizeGroupMemberIds({ userIds, currentUserId }) {
  if (!Array.isArray(userIds)) {
    throw new AppError("userIds must be an array", 400);
  }

  const normalizedIds = userIds
    .map((userId) => {
      return String(userId || "").trim();
    })
    .filter(Boolean);

  normalizedIds.forEach((userId) => {
    assertObjectId(userId, "Group member ID");
  });

  const uniqueIds = [...new Set(normalizedIds)];

  return uniqueIds.filter((userId) => {
    return !sameObjectId(userId, currentUserId);
  });
}

function isUserInChat(chat, userId) {
  return chat.users.some((memberId) => {
    return sameObjectId(memberId, userId);
  });
}

function assertGroupAdmin(chat, currentUserId) {
  if (!chat.groupAdmin || !sameObjectId(chat.groupAdmin, currentUserId)) {
    throw new AppError(
      "Only the group administrator can perform this action",
      403,
    );
  }
}

function assertGroupMember(chat, currentUserId) {
  if (!isUserInChat(chat, currentUserId)) {
    throw new AppError("You are not a member of this group", 403);
  }
}

async function getGroupChatDocument(chatId) {
  assertObjectId(chatId, "Group chat ID");

  const chat = await Chat.findOne({
    _id: chatId,
    isGroupChat: true,
  });

  if (!chat) {
    throw new AppError("Group chat was not found", 404);
  }

  return chat;
}

async function verifyUsersExist(userIds) {
  const users = await User.find({
    _id: {
      $in: userIds,
    },
  })
    .select("_id")
    .lean();

  const existingIdSet = new Set(
    users.map((user) => {
      return String(user._id);
    }),
  );

  const missingUserIds = userIds.filter((userId) => {
    return !existingIdSet.has(String(userId));
  });

  if (missingUserIds.length > 0) {
    throw new AppError("One or more selected users do not exist", 404, {
      missingUserIds,
    });
  }
}

async function accessDirectChat({ currentUserId, targetUserId }) {
  assertObjectId(targetUserId, "Target user ID");

  if (sameObjectId(currentUserId, targetUserId)) {
    throw new AppError("You cannot create a direct chat with yourself", 400);
  }

  const targetUserExists = await User.exists({
    _id: targetUserId,
  });

  if (!targetUserExists) {
    throw new AppError("Target user was not found", 404);
  }

  const directChatKey = [String(currentUserId), String(targetUserId)].sort().join(":");

  const existingChat = await populateChatQuery(
    Chat.findOne({
      $or: [
        { directChatKey },
        {
          isGroupChat: false,
          users: {
            $all: [currentUserId, targetUserId],
            $size: 2,
          },
        },
      ],
    }),
  ).lean();

  if (existingChat) {
    return {
      chat: existingChat,
      created: false,
    };
  }

  try {
    const createdChat = await Chat.create({
      chatName: "",
      isGroupChat: false,
      directChatKey,
      users: [currentUserId, targetUserId],
      groupAdmin: null,
      latestMessage: null,
    });

    const populatedChat = await getPopulatedChatById(createdChat._id);

    if (!populatedChat) {
      throw new AppError("Chat was created but could not be loaded", 500);
    }

    return {
      chat: populatedChat,
      created: true,
    };
  } catch (error) {
    if (error.code === 11000) {
      const fallbackChat = await populateChatQuery(
        Chat.findOne({ directChatKey })
      ).lean();
      if (fallbackChat) {
        return {
          chat: fallbackChat,
          created: false,
        };
      }
    }
    throw error;
  }
}

async function createGroupChat({ currentUserId, chatName, userIds }) {
  const normalizedName = normalizeGroupName(chatName);

  const memberIds = normalizeGroupMemberIds({
    userIds,
    currentUserId,
  });

  const allMemberIds = [String(currentUserId), ...memberIds];

  if (allMemberIds.length < MIN_GROUP_MEMBERS) {
    throw new AppError(
      `A group must contain at least ${MIN_GROUP_MEMBERS} total members, including you`,
      400,
    );
  }

  if (allMemberIds.length > MAX_GROUP_MEMBERS) {
    throw new AppError(
      `A group cannot contain more than ${MAX_GROUP_MEMBERS} members`,
      400,
    );
  }

  await verifyUsersExist(memberIds);

  const createdChat = await Chat.create({
    chatName: normalizedName,
    isGroupChat: true,
    users: allMemberIds,
    groupAdmin: currentUserId,
    latestMessage: null,
  });

  const populatedChat = await getPopulatedChatById(createdChat._id);

  if (!populatedChat) {
    throw new AppError("Group was created but could not be loaded", 500);
  }

  return populatedChat;
}

async function renameGroupChat({ currentUserId, chatId, chatName }) {
  const normalizedName = normalizeGroupName(chatName);

  const chat = await getGroupChatDocument(chatId);

  assertGroupAdmin(chat, currentUserId);

  chat.chatName = normalizedName;

  await chat.save();

  const populatedChat = await getPopulatedChatById(chat._id);

  return populatedChat;
}

async function addGroupMember({ currentUserId, chatId, targetUserId }) {
  assertObjectId(targetUserId, "Target user ID");

  const chat = await getGroupChatDocument(chatId);

  assertGroupAdmin(chat, currentUserId);

  if (chat.users.length >= MAX_GROUP_MEMBERS) {
    throw new AppError(
      `This group already contains the maximum of ${MAX_GROUP_MEMBERS} members`,
      409,
    );
  }

  if (isUserInChat(chat, targetUserId)) {
    throw new AppError("This user is already a member of the group", 409);
  }

  const targetUserExists = await User.exists({
    _id: targetUserId,
  });

  if (!targetUserExists) {
    throw new AppError("Target user was not found", 404);
  }

  const updatedChat = await populateChatQuery(
    Chat.findByIdAndUpdate(
      chat._id,
      {
        $addToSet: {
          users: targetUserId,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    ),
  ).lean();

  if (!updatedChat) {
    throw new AppError("Group could not be updated", 500);
  }

  return updatedChat;
}

async function removeGroupMember({ currentUserId, chatId, targetUserId }) {
  assertObjectId(targetUserId, "Target user ID");

  const chat = await getGroupChatDocument(chatId);

  assertGroupAdmin(chat, currentUserId);

  if (sameObjectId(currentUserId, targetUserId)) {
    throw new AppError(
      "The administrator must use the leave-group action instead of removing themselves",
      400,
    );
  }

  if (!isUserInChat(chat, targetUserId)) {
    throw new AppError("This user is not a member of the group", 404);
  }

  const updatedChat = await populateChatQuery(
    Chat.findByIdAndUpdate(
      chat._id,
      {
        $pull: {
          users: targetUserId,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    ),
  ).lean();

  if (!updatedChat) {
    throw new AppError("Group could not be updated", 500);
  }

  return updatedChat;
}

async function leaveGroupChat({ currentUserId, chatId }) {
  const chat = await getGroupChatDocument(chatId);

  assertGroupMember(chat, currentUserId);

  const currentUserWasAdmin = sameObjectId(chat.groupAdmin, currentUserId);

  if (chat.users.length === 1) {
    chat.users = [];
    chat.groupAdmin = null;
    chat.isArchived = true;
    await chat.save();

    const populatedChat = await getPopulatedChatById(chat._id);
    return {
      chat: populatedChat,
      adminReassigned: false,
      newAdminId: null,
      archived: true,
    };
  }

  const remainingMemberIds = chat.users.filter((memberId) => {
    return !sameObjectId(memberId, currentUserId);
  });

  chat.users = remainingMemberIds;

  let newAdminId = null;

  if (currentUserWasAdmin) {
    newAdminId = remainingMemberIds[0];

    chat.groupAdmin = newAdminId;
  }

  await chat.save();

  const populatedChat = await getPopulatedChatById(chat._id);

  return {
    chat: populatedChat,

    adminReassigned: currentUserWasAdmin,

    newAdminId: newAdminId ? String(newAdminId) : null,
    archived: false,
  };
}

async function listChats({ currentUserId }) {
  const chats = await populateChatQuery(
    Chat.find({
      users: currentUserId,
      isArchived: { $ne: true },
    }).sort({
      updatedAt: -1,
      _id: -1,
    }),
  ).lean();

  return chats;
}

module.exports = {
  accessDirectChat,
  createGroupChat,
  renameGroupChat,
  addGroupMember,
  removeGroupMember,
  leaveGroupChat,
  listChats,
};

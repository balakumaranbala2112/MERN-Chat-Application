const Chat = require("../models/chat.model");
const User = require("../models/user.model");

const AppError = require("../utils/AppError");

const { assertObjectId, sameObjectId } = require("../utils/mongo");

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
      select: "sender content chat createdAt updatedAt",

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

  const existingChat = await populateChatQuery(
    Chat.findOne({
      isGroupChat: false,

      users: {
        $all: [currentUserId, targetUserId],

        $size: 2,
      },
    }),
  ).lean();

  if (existingChat) {
    return {
      chat: existingChat,
      created: false,
    };
  }

  const createdChat = await Chat.create({
    chatName: "",
    isGroupChat: false,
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
}

async function listChats({ currentUserId }) {
  const chats = await populateChatQuery(
    Chat.find({
      users: currentUserId,
    }).sort({
      updatedAt: -1,
      _id: -1,
    }),
  ).lean();

  return chats;
}

module.exports = {
  accessDirectChat,
  listChats,
};

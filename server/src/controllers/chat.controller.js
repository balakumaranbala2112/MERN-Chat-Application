const {
  accessDirectChat: accessDirectChatService,

  listChats: listChatsService,
} = require("../services/chat.service");

const asyncHandler = require("../utils/asyncHandler");

const accessDirectChat = asyncHandler(
  async function accessDirectChat(req, res) {
    const result = await accessDirectChatService({
      currentUserId: req.user._id,
      targetUserId: req.body.userId,
    });

    res.status(result.created ? 201 : 200).json({
      success: true,
      created: result.created,
      chat: result.chat,
    });
  },
);

const listChats = asyncHandler(async function listChats(req, res) {
  const chats = await listChatsService({
    currentUserId: req.user._id,
  });

  res.status(200).json({
    success: true,
    count: chats.length,
    chats,
  });
});

module.exports = {
  accessDirectChat,
  listChats,
};

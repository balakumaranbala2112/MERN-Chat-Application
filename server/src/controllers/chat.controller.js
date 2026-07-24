const {
  accessDirectChat: accessDirectChatService,

  createGroupChat: createGroupChatService,

  renameGroupChat: renameGroupChatService,

  addGroupMember: addGroupMemberService,

  removeGroupMember: removeGroupMemberService,

  leaveGroupChat: leaveGroupChatService,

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

const createGroupChat = asyncHandler(async function createGroupChat(req, res) {
  const chat = await createGroupChatService({
    currentUserId: req.user._id,
    chatName: req.body.chatName,
    userIds: req.body.userIds,
  });

  res.status(201).json({
    success: true,
    chat,
  });
});

const renameGroupChat = asyncHandler(async function renameGroupChat(req, res) {
  const chat = await renameGroupChatService({
    currentUserId: req.user._id,
    chatId: req.params.chatId,
    chatName: req.body.chatName,
  });

  res.status(200).json({
    success: true,
    chat,
  });
});

const addGroupMember = asyncHandler(async function addGroupMember(req, res) {
  const chat = await addGroupMemberService({
    currentUserId: req.user._id,
    chatId: req.params.chatId,
    targetUserId: req.body.userId,
  });

  res.status(200).json({
    success: true,
    chat,
  });
});

const removeGroupMember = asyncHandler(
  async function removeGroupMember(req, res) {
    const chat = await removeGroupMemberService({
      currentUserId: req.user._id,

      chatId: req.params.chatId,

      targetUserId: req.params.userId,
    });

    res.status(200).json({
      success: true,
      chat,
    });
  },
);

const leaveGroupChat = asyncHandler(async function leaveGroupChat(req, res) {
  const result = await leaveGroupChatService({
    currentUserId: req.user._id,
    chatId: req.params.chatId,
  });

  res.status(200).json({
    success: true,

    message: result.adminReassigned
      ? "You left the group and administrator rights were reassigned"
      : "You left the group",

    chat: result.chat,

    adminReassigned: result.adminReassigned,

    newAdminId: result.newAdminId,
  });
});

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
  createGroupChat,
  renameGroupChat,
  addGroupMember,
  removeGroupMember,
  leaveGroupChat,
  listChats,
};

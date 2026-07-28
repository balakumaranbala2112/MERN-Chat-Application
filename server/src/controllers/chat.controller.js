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
const { userRoom, chatRoom } = require("../sockets/roomNames");
const SOCKET_EVENTS = require("../sockets/socket.events");

function emitChatEvent(req, eventName, chat, targetUserIds = null) {
  const io = req.app.get("io");
  if (!io || !chat) return;

  const memberIds = targetUserIds || (chat.users ? chat.users.map((u) => String(u._id || u)) : []);

  for (const memberId of memberIds) {
    if (memberId) {
      io.to(userRoom(memberId)).emit(eventName, { chat });
    }
  }
}

const accessDirectChat = asyncHandler(async function accessDirectChat(req, res) {
  const result = await accessDirectChatService({
    currentUserId: req.user._id,
    targetUserId: req.body.userId,
  });

  if (result.created) {
    emitChatEvent(req, SOCKET_EVENTS.CHAT_CREATED, result.chat);
  }

  res.status(result.created ? 201 : 200).json({
    success: true,
    created: result.created,
    chat: result.chat,
  });
});

const createGroupChat = asyncHandler(async function createGroupChat(req, res) {
  const chat = await createGroupChatService({
    currentUserId: req.user._id,
    chatName: req.body.chatName,
    userIds: req.body.userIds,
  });

  emitChatEvent(req, SOCKET_EVENTS.CHAT_CREATED, chat);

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

  emitChatEvent(req, SOCKET_EVENTS.CHAT_UPDATED, chat);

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

  emitChatEvent(req, SOCKET_EVENTS.CHAT_UPDATED, chat);

  res.status(200).json({
    success: true,
    chat,
  });
});

const removeGroupMember = asyncHandler(async function removeGroupMember(req, res) {
  const targetUserId = req.params.userId;
  const chat = await removeGroupMemberService({
    currentUserId: req.user._id,
    chatId: req.params.chatId,
    targetUserId,
  });

  const io = req.app.get("io");
  if (io) {
    io.in(userRoom(targetUserId)).socketsLeave(chatRoom(req.params.chatId));
  }

  emitChatEvent(req, SOCKET_EVENTS.CHAT_UPDATED, chat);
  emitChatEvent(req, SOCKET_EVENTS.CHAT_REMOVED, chat, [targetUserId]);

  res.status(200).json({
    success: true,
    chat,
  });
});

const leaveGroupChat = asyncHandler(async function leaveGroupChat(req, res) {
  const currentUserId = String(req.user._id);
  const result = await leaveGroupChatService({
    currentUserId,
    chatId: req.params.chatId,
  });

  const io = req.app.get("io");
  if (io) {
    io.in(userRoom(currentUserId)).socketsLeave(chatRoom(req.params.chatId));
  }

  emitChatEvent(req, SOCKET_EVENTS.CHAT_UPDATED, result.chat);
  emitChatEvent(req, SOCKET_EVENTS.CHAT_REMOVED, result.chat, [currentUserId]);

  res.status(200).json({
    success: true,
    message: result.archived
      ? "You left the group and it has been archived since you were the final member."
      : result.adminReassigned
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

const {
  listMessages: listMessagesService,
  createTextMessage: createTextMessageService,
  createAttachmentMessage: createAttachmentMessageService,
} = require("../services/message.service");

const { deliverCreatedMessage } = require("../sockets/message.delivery");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");

const listMessages = asyncHandler(async function listMessages(req, res) {
  const result = await listMessagesService({
    currentUserId: req.user._id,
    chatId: req.params.chatId,
    cursor: req.query.cursor,
    limit: req.query.limit,
  });

  res.status(200).json({
    success: true,
    messages: result.messages,
    pagination: result.pagination,
  });
});

const sendTextMessage = asyncHandler(async function sendTextMessage(req, res) {
  const result = await createTextMessageService({
    senderId: req.user._id,
    chatId: req.params.chatId,
    content: req.body.content,
    clientMessageId: req.body.clientMessageId,
  });

  if (result.created) {
    const io = req.app.get("io");
    if (io) {
      deliverCreatedMessage({
        io,
        senderId: req.user._id,
        memberIds: result.memberIds,
        message: result.message,
      });
    }
  }

  res.status(result.created ? 201 : 200).json({
    success: true,
    created: result.created,
    message: result.message,
  });
});

const uploadAttachment = asyncHandler(async function uploadAttachment(req, res) {
  if (!req.file) {
    throw new AppError("Attachment file is required", 400);
  }

  const result = await createAttachmentMessageService({
    senderId: req.user._id,
    chatId: req.params.chatId,
    caption: req.body.caption,
    clientMessageId: req.body.clientMessageId,
    file: req.file,
  });

  if (result.created) {
    const io = req.app.get("io");
    if (io) {
      deliverCreatedMessage({
        io,
        senderId: req.user._id,
        memberIds: result.memberIds,
        message: result.message,
      });
    }
  }

  res.status(result.created ? 201 : 200).json({
    success: true,
    created: result.created,
    message: result.message,
  });
});

module.exports = {
  listMessages,
  sendTextMessage,
  uploadAttachment,
};

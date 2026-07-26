const {
  listMessages: listMessagesService,
} = require("../services/message.service");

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

module.exports = {
  listMessages,
};

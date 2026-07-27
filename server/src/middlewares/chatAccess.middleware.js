const Chat = require("../models/chat.model");

const AppError = require("../utils/AppError");

const asyncHandler = require("../utils/asyncHandler");

const { assertObjectId } = require("../utils/mongo");

const requireChatMembership = asyncHandler(
  async function requireChatMembership(req, res, next) {
    void res;

    const chatId = req.params.chatId;

    assertObjectId(chatId, "Chat ID");

    const chat = await Chat.findOne({
      _id: chatId,

      users: req.user._id,
    })
      .select("_id users")
      .lean();

    if (!chat) {
      throw new AppError("Chat was not found or you do not have access", 404);
    }

    req.chatMembership = chat;

    next();
  },
);

module.exports = {
  requireChatMembership,
};

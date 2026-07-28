const express = require("express");

const {
  listMessages,
  sendTextMessage,
  uploadAttachment,
} = require("../controllers/message.controller");

const { protect } = require("../middlewares/auth.middleware");

const {
  requireChatMembership,
} = require("../middlewares/chatAccess.middleware");

const { uploadSingleAttachment } = require("../middlewares/upload.middleware");

const router = express.Router();

router.use(protect);

router.get("/:chatId", listMessages);

router.post("/:chatId", requireChatMembership, sendTextMessage);

router.post(
  "/:chatId/attachments",
  requireChatMembership,
  uploadSingleAttachment,
  uploadAttachment,
);

module.exports = router;

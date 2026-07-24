const express = require("express");

const {
  accessDirectChat,
  createGroupChat,
  renameGroupChat,
  addGroupMember,
  removeGroupMember,
  leaveGroupChat,
  listChats,
} = require("../controllers/chat.controller");

const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(protect);

router.get("/", listChats);

router.post("/direct", accessDirectChat);

router.post("/group", createGroupChat);

router.patch("/group/:chatId/name", renameGroupChat);

router.post("/group/:chatId/members", addGroupMember);

router.delete("/group/:chatId/members/:userId", removeGroupMember);

router.post("/group/:chatId/leave", leaveGroupChat);

module.exports = router;

const express = require("express");

const {
  accessDirectChat,
  listChats,
} = require("../controllers/chat.controller");

const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(protect);

router.get("/", listChats);

router.post("/direct", accessDirectChat);

module.exports = router;

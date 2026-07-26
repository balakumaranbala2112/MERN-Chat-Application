const express = require("express");

const { listMessages } = require("../controllers/message.controller");

const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(protect);

router.get("/:chatId", listMessages);

module.exports = router;

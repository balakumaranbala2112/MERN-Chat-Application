const express = require("express");

const { searchUsers } = require("../controllers/user.controller");

const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.use(protect);

router.get("/", searchUsers);

module.exports = router;

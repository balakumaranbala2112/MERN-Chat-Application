const { searchUsers: searchUsersService } = require("../services/user.service");

const asyncHandler = require("../utils/asyncHandler");

const searchUsers = asyncHandler(async function searchUsers(req, res) {
  const users = await searchUsersService({
    search: req.query.search,
    currentUserId: req.user._id,
  });

  res.status(200).json({
    success: true,
    count: users.length,
    users,
  });
});

module.exports = {
  searchUsers,
};

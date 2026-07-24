const User = require("../models/user.model");
const AppError = require("../utils/AppError");
const escapeRegex = require("../utils/escapeRegex");

const MIN_SEARCH_LENGTH = 2;
const MAX_SEARCH_LENGTH = 50;
const SEARCH_RESULT_LIMIT = 20;

async function searchUsers({ search, currentUserId }) {
  const normalizedSearch = String(search || "").trim();

  if (normalizedSearch.length < MIN_SEARCH_LENGTH) {
    return [];
  }

  if (normalizedSearch.length > MAX_SEARCH_LENGTH) {
    throw new AppError(
      `Search text cannot exceed ${MAX_SEARCH_LENGTH} characters`,
      400,
    );
  }

  const safeSearchPattern = escapeRegex(normalizedSearch);

  const users = await User.find({
    _id: {
      $ne: currentUserId,
    },

    $or: [
      {
        name: {
          $regex: safeSearchPattern,
          $options: "i",
        },
      },
      {
        email: {
          $regex: safeSearchPattern,
          $options: "i",
        },
      },
    ],
  })
    .select("name email pic createdAt")
    .sort({
      name: 1,
      _id: 1,
    })
    .limit(SEARCH_RESULT_LIMIT)
    .lean();

  return users;
}

module.exports = {
  searchUsers,
};

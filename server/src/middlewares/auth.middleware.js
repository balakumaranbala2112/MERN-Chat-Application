const User = require("../models/user.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyAccessToken } = require("../utils/jwt");

const protect = asyncHandler(async function protect(req, res, next) {
  const authorization = req.headers.authorization || "";

  if (!authorization.startsWith("Bearer ")) {
    throw new AppError("Authentication required", 401);
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    throw new AppError("Authentication required", 401);
  }

  let payload;

  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new AppError("Invalid or expired access token", 401);
  }

  const user = await User.findById(payload.sub).select(
    "name email pic createdAt updatedAt",
  );

  if (!user) {
    throw new AppError("User no longer exists", 401);
  }

  req.user = user;

  next();
});

module.exports = {
  protect,
};

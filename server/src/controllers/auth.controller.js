const User = require("../models/user.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { signAccessToken } = require("../utils/jwt");

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    pic: user.pic,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function createAuthPayload(user) {
  return {
    user: sanitizeUser(user),
    token: signAccessToken(user._id),
  };
}

const register = asyncHandler(async function register(req, res) {
  const name = String(req.body.name || "").trim();

  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();

  const password = String(req.body.password || "");

  const pic = String(req.body.pic || "").trim() || undefined;

  if (!name || !email || !password) {
    throw new AppError("Name, email, and password are required", 400);
  }

  if (password.length < 6 || password.length > 128) {
    throw new AppError(
      "Password must contain between 6 and 128 characters",
      400,
    );
  }

  if (pic && !/^https?:\/\//i.test(pic)) {
    throw new AppError("Profile picture must be an HTTP or HTTPS URL", 400);
  }

  const existingUser = await User.findOne({
    email,
  });

  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const user = await User.create({
    name,
    email,
    password,
    pic,
  });

  res.status(201).json({
    success: true,
    ...createAuthPayload(user),
  });
});

const login = asyncHandler(async function login(req, res) {
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();

  const password = String(req.body.password || "");

  if (!email || !password) {
    throw new AppError("Email and password are required", 400);
  }

  const user = await User.findOne({
    email,
  }).select("+password");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const passwordMatches = await user.matchPassword(password);

  if (!passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  res.status(200).json({
    success: true,
    ...createAuthPayload(user),
  });
});

const getMe = asyncHandler(async function getMe(req, res) {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

module.exports = {
  register,
  login,
  getMe,
};

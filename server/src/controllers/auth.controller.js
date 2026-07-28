const User = require("../models/user.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { signAccessToken } = require("../utils/jwt");
const crypto = require("crypto");
const https = require("https");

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

  if (password.length < 8 || password.length > 128) {
    throw new AppError(
      "Password must contain between 8 and 128 characters",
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

const { OAuth2Client } = require("google-auth-library");
const env = require("../config/env");

const googleLogin = asyncHandler(async function googleLogin(req, res) {
  const token = String(req.body.token || "").trim();

  if (!token) {
    throw new AppError("Google token is required", 400);
  }

  const googleClientId = env.googleClientId || process.env.GOOGLE_CLIENT_ID;
  if (!googleClientId || googleClientId.includes("PLACEHOLDER")) {
    throw new AppError("Google authentication is not configured on the server", 500);
  }

  const oauthClient = new OAuth2Client(googleClientId);
  let ticket;
  try {
    ticket = await oauthClient.verifyIdToken({
      idToken: token,
      audience: googleClientId,
    });
  } catch (err) {
    throw new AppError(`Google token verification failed: ${err.message}`, 400);
  }

  const payload = ticket.getPayload();
  if (!payload) {
    throw new AppError("Invalid Google token payload", 400);
  }

  const sub = payload.sub;
  const email = String(payload.email || "").trim().toLowerCase();
  const name = String(payload.name || "").trim();
  const pic = String(payload.picture || "").trim();
  const isEmailVerified = payload.email_verified;

  if (!email) {
    throw new AppError("Email is required from Google profile", 400);
  }

  if (!isEmailVerified) {
    throw new AppError("Google email is not verified", 400);
  }

  let user = await User.findOne({ email });

  if (user) {
    if (user.authProvider === "local" && !user.googleSub) {
      throw new AppError(
        "An account with this email is already registered using a password. Please log in using password.",
        409
      );
    }

    if (user.googleSub && user.googleSub !== sub) {
      throw new AppError("Google identity mismatch. Please try again.", 403);
    }

    if (!user.googleSub) {
      user.googleSub = sub;
      user.authProvider = "google";
      await user.save();
    }
  } else {
    const randomPassword = crypto.randomBytes(32).toString("hex");
    user = await User.create({
      name: name || email.split("@")[0],
      email,
      password: randomPassword,
      pic: pic || "",
      authProvider: "google",
      googleSub: sub,
    });
  }

  res.status(200).json({
    success: true,
    ...createAuthPayload(user),
  });
});

module.exports = {
  register,
  login,
  googleLogin,
  getMe,
};

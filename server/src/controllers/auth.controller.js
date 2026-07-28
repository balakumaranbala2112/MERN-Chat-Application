const User = require("../models/user.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { signAccessToken } = require("../utils/jwt");
const env = require("../config/env");

const crypto = require("crypto");
const https = require("https");

const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client(env.googleClientId);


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

const googleLogin = asyncHandler(async function googleLogin(
  req,
  res,
) {
  const token = String(req.body.token || "").trim();

  if (!token) {
    throw new AppError("Google token is required", 400);
  }

  let payload;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: env.googleClientId,
    });

    payload = ticket.getPayload();
  } catch {
    throw new AppError(
      "Google authentication could not be verified",
      401,
    );
  }

  const googleSub = String(payload?.sub || "").trim();

  const email = String(payload?.email || "")
    .trim()
    .toLowerCase();

  const name = String(payload?.name || "").trim();
  const pic = String(payload?.picture || "").trim();

  if (!googleSub || !email) {
    throw new AppError(
      "Google account information is incomplete",
      401,
    );
  }

  if (payload.email_verified !== true) {
    throw new AppError(
      "Google email address is not verified",
      401,
    );
  }

  let user = await User.findOne({
    $or: [
      {
        googleSub,
      },
      {
        email,
      },
    ],
  });

  if (!user) {
    user = await User.create({
      name: name || email.split("@")[0],
      email,
      googleSub,
      authProvider: "google",
      password: crypto.randomBytes(32).toString("hex"),
      pic,
    });
  } else if (!user.googleSub) {
    user.googleSub = googleSub;

    if (!user.authProvider) {
      user.authProvider = "google";
    }

    if (!user.pic && pic) {
      user.pic = pic;
    }

    await user.save();
  } else if (user.googleSub !== googleSub) {
    throw new AppError(
      "This email is already associated with another identity",
      409,
    );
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

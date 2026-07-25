const User = require("../models/user.model");

const { verifyAccessToken } = require("../utils/jwt");

function createSocketAuthError(message, code) {
  const error = new Error(message);

  error.data = {
    code,
  };

  return error;
}

async function socketAuth(socket, next) {
  try {
    const token = String(socket.handshake.auth?.token || "").trim();

    if (!token) {
      return next(
        createSocketAuthError(
          "Socket authentication required",
          "SOCKET_AUTH_REQUIRED",
        ),
      );
    }

    const payload = verifyAccessToken(token);

    const user = await User.findById(payload.sub)
      .select("name email pic createdAt updatedAt")
      .lean();

    if (!user) {
      return next(
        createSocketAuthError(
          "Socket user no longer exists",
          "SOCKET_USER_NOT_FOUND",
        ),
      );
    }

    socket.data.user = user;

    return next();
  } catch (error) {
    return next(
      createSocketAuthError(
        "Invalid or expired socket token",
        "SOCKET_AUTH_INVALID",
      ),
    );
  }
}

module.exports = socketAuth;

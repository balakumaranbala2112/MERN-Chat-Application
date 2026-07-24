const jwt = require("jsonwebtoken");

const env = require("../config/env");

function signAccessToken(userId) {
  return jwt.sign(
    {
      sub: userId.toString(),
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    },
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
};

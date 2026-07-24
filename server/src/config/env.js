const dotenv = require("dotenv");

dotenv.config();

const requiredVariables = ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"];

const missingVariables = requiredVariables.filter((key) => {
  return !process.env[key]?.trim();
});

if (missingVariables.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingVariables.join(", ")}`,
  );
}

function parsePort(value) {
  const port = Number(value || 5000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return port;
}

function parseOrigins(value) {
  return value
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV?.trim() || "development",

  port: parsePort(process.env.PORT),

  mongoUri: process.env.MONGO_URI.trim(),

  jwtSecret: process.env.JWT_SECRET.trim(),

  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || "7d",

  clientOrigins: parseOrigins(process.env.CLIENT_URL),

  jsonBodyLimit: process.env.JSON_BODY_LIMIT?.trim() || "100kb",
});

module.exports = env;

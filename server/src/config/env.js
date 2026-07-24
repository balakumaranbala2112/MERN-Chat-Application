const dotenv = require("dotenv");

dotenv.config();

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

  clientOrigins: parseOrigins(
    process.env.CLIENT_URL || "http://localhost:5173",
  ),

  jsonBodyLimit: process.env.JSON_BODY_LIMIT?.trim() || "100kb",
});

module.exports = env;

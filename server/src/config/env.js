const dotenv = require("dotenv");

dotenv.config();

function requireEnvironmentVariable(key) {
  const value = process.env[key]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  const placeholders = [
    "YOUR_SECRET",
    "YOUR_GOOGLE_CLIENT_ID_PLACEHOLDER",
    "change-me",
    "localhost",
  ];

  if (
    (process.env.NODE_ENV || "").trim().toLowerCase() === "production" &&
    placeholders.some((p) => value.includes(p))
  ) {
    throw new Error(
      `Required environment variable ${key} contains an insecure placeholder or development value: "${value}"`
    );
  }

  return value;
}

function parsePort(value) {
  const port = Number(value || 5000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return port;
}

function parseOrigins(value) {
  const origins = value
    .split(",")
    .map((origin) => {
      return origin.trim().replace(/\/+$/, "");
    })
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error("CLIENT_URL must contain at least one valid origin");
  }

  return origins;
}

const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV?.trim() || "development",

  port: parsePort(process.env.PORT),

  mongoUri: requireEnvironmentVariable("MONGO_URI"),

  jwtSecret: requireEnvironmentVariable("JWT_SECRET"),

  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || "7d",

  clientOrigins: parseOrigins(requireEnvironmentVariable("CLIENT_URL")),

  jsonBodyLimit: process.env.JSON_BODY_LIMIT?.trim() || "100kb",

  cloudinaryCloudName: requireEnvironmentVariable("CLOUDINARY_CLOUD_NAME"),

  cloudinaryApiKey: requireEnvironmentVariable("CLOUDINARY_API_KEY"),

  cloudinaryApiSecret: requireEnvironmentVariable("CLOUDINARY_API_SECRET"),

  googleClientId: requireEnvironmentVariable("GOOGLE_CLIENT_ID"),
});

module.exports = env;

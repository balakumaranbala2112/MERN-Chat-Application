const dotenv = require("dotenv");

dotenv.config();

const isProduction = (process.env.NODE_ENV || "").trim().toLowerCase() === "production";

function normalizeOriginValue(value) {
  return String(value || "")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .replace(/\/+$/, "");
}

function parseOrigins(value) {
  const origins = String(value || "")
    .split(",")
    .map(normalizeOriginValue)
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error("CLIENT_URL must contain at least one valid frontend origin");
  }

  return [...new Set(origins)];
}

function requireEnvironmentVariable(key, developmentFallback = "") {
  const value = (process.env[key] || "").trim();

  if (isProduction) {
    if (!value) {
      throw new Error(`Missing required production environment variable: ${key}`);
    }

    const placeholders = [
      "YOUR_SECRET",
      "YOUR_GOOGLE_CLIENT_ID_PLACEHOLDER",
      "YOUR_CLOUDINARY_NAME",
      "YOUR_CLOUDINARY_API_KEY",
      "YOUR_CLOUDINARY_API_SECRET",
      "change-me",
      "placeholder",
      "localhost",
    ];

    if (placeholders.some((p) => value.toLowerCase().includes(p.toLowerCase()))) {
      throw new Error(
        `Production environment variable ${key} contains an insecure placeholder or development value: "${value}"`
      );
    }
    return value;
  }

  return value || developmentFallback;
}

function parsePort(value) {
  const port = Number(value || 5000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return port;
}

function requireMongoUri() {
  const value = requireEnvironmentVariable("MONGO_URI", "mongodb://127.0.0.1:27017/talkative")
    .replace(/^["']|["']$/g, "")
    .trim();

  if (
    !value.startsWith("mongodb://") &&
    !value.startsWith("mongodb+srv://")
  ) {
    throw new Error(
      "MONGO_URI must be a valid MongoDB connection string",
    );
  }

  if (
    isProduction &&
    value.includes("localhost")
  ) {
    throw new Error(
      "Production MONGO_URI cannot use localhost",
    );
  }

  if (
    value.includes("<username>") ||
    value.includes("<password>") ||
    value.includes("<cluster")
  ) {
    throw new Error(
      "MONGO_URI still contains placeholder values",
    );
  }

  return value;
}

const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV?.trim() || "development",

  port: parsePort(process.env.PORT),

  mongoUri: requireMongoUri(),

  jwtSecret: requireEnvironmentVariable("JWT_SECRET", "dev-secret-change-me-in-production-1234567890"),

  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || "7d",

  clientOrigins: parseOrigins(requireEnvironmentVariable("CLIENT_URL", "http://localhost:5173")),

  jsonBodyLimit: process.env.JSON_BODY_LIMIT?.trim() || "100kb",

  cloudinaryCloudName: requireEnvironmentVariable("CLOUDINARY_CLOUD_NAME", "dev-cloudinary-name"),

  cloudinaryApiKey: requireEnvironmentVariable("CLOUDINARY_API_KEY", "dev-cloudinary-api-key"),

  cloudinaryApiSecret: requireEnvironmentVariable("CLOUDINARY_API_SECRET", "dev-cloudinary-api-secret"),

  googleClientId: requireEnvironmentVariable("GOOGLE_CLIENT_ID", "dev-google-client-id"),
});

module.exports = env;

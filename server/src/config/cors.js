const env = require("./env");

function normalizeOrigin(value) {
  return String(value || "")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .replace(/\/+$/, "");
}

function isAllowedOrigin(origin) {
  if (!origin) {
    return true;
  }

  const normalized = normalizeOrigin(origin);
  const allowedSet = new Set(env.clientOrigins.map(normalizeOrigin));

  return allowedSet.has(normalized);
}

const corsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    console.warn("CORS origin rejected", {
      receivedOrigin: normalizeOrigin(origin),
      allowedOrigins: env.clientOrigins.map(normalizeOrigin),
    });

    const error = new Error("Origin is not allowed by CORS");
    error.statusCode = 403;
    error.code = "CORS_ORIGIN_DENIED";

    return callback(error);
  },

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Accept",
    "Origin",
    "X-Requested-With",
  ],

  exposedHeaders: [
    "RateLimit-Limit",
    "RateLimit-Remaining",
    "RateLimit-Reset",
  ],

  credentials: false,

  optionsSuccessStatus: 204,

  maxAge: 86400,
};

module.exports = {
  corsOptions,
  isAllowedOrigin,
  normalizeOrigin,
};

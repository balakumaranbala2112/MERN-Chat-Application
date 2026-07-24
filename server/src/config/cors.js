const env = require("./env");

function normalizeOrigin(origin) {
  return origin.replace(/\/$/, "");
}

function isAllowedOrigin(origin) {
  if (!origin) {
    return true;
  }

  return env.clientOrigins.includes(normalizeOrigin(origin));
}

const corsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }

    const error = new Error(`CORS blocked origin: ${origin}`);
    error.statusCode = 403;

    return callback(error);
  },

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

  allowedHeaders: ["Content-Type", "Authorization"],

  credentials: false,

  optionsSuccessStatus: 204,
};

module.exports = {
  corsOptions,
  isAllowedOrigin,
};

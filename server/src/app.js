const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");

const env = require("./config/env");
const { corsOptions } = require("./config/cors");

/* Routes */
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const chatRoutes = require("./routes/chat.routes");
const messageRoutes = require("./routes/message.routes");

/* Middlewares */
const { notFound, errorHandler } = require("./middlewares/error.middleware");

const app = express();

app.disable("x-powered-by");

// 1. CORS
app.use(cors(corsOptions));

// 2. Helmet with cross-origin resource policy for Cloudinary / asset sharing
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

// 3. Body parsers
app.use(
  express.json({
    limit: env.jsonBodyLimit || "100kb",
  }),
);

app.use(
  express.urlencoded({
    extended: false,
    limit: env.jsonBodyLimit || "100kb",
  }),
);

// 4. Rate limiters
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Try again later.",
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many authentication attempts. Try again later.",
  },
});

// Informational Root Route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Talkative backend is running",
    healthCheck: "/api/health",
  });
});

// Health Check Route — verifies real database state for Render
app.get("/api/health", async (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  return res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "Talkative API is healthy"
      : "Talkative API is running but MongoDB is unavailable",
    database: databaseConnected ? "connected" : "disconnected",
    socketTransport: "enabled",
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

// 5. Rate limiter for all /api routes
app.use("/api", apiLimiter);

// 6. API routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/messages", messageRoutes);

app.use(notFound);

app.use(errorHandler);

module.exports = app;

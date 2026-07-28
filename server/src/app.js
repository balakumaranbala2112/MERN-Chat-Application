const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");

const env = require("./config/env");
const { corsOptions } = require("./config/cors");
const connectDB = require("./config/db");
const { ensureDatabaseConnection } = require("./middlewares/database.middleware");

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

// 2. Helmet
app.use(helmet());

// 3. Body parsers
app.use(
  express.json({
    limit: env.jsonBodyLimit,
  }),
);

app.use(
  express.urlencoded({
    extended: false,
    limit: env.jsonBodyLimit,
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

// Informational Root Route (Does not require Database)
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Talkative backend is running",
    healthCheck: "/api/health",
  });
});

// Real Health Check Route (Checks DB and pings)
app.get("/api/health", async (req, res) => {
  try {
    await connectDB();
    await mongoose.connection.db.admin().ping();

    return res.status(200).json({
      success: true,
      message: "Talkative API is healthy",
      environment: env.nodeEnv,
      database: "connected",
      mongooseReadyState: mongoose.connection.readyState,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check database failure", {
      name: error.name,
      message: error.message,
    });

    return res.status(503).json({
      success: false,
      message: "Talkative API is running but MongoDB is unavailable",
      database: "disconnected",
      mongooseReadyState: mongoose.connection.readyState,
      timestamp: new Date().toISOString(),
    });
  }
});

// 5. Database connection middleware & limiter for all remaining /api routes
app.use("/api", apiLimiter);
app.use("/api", ensureDatabaseConnection);

// 6. API routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/messages", messageRoutes);

app.use(notFound);

app.use(errorHandler);

module.exports = app;

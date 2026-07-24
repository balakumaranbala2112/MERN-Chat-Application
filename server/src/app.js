const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const env = require("./config/env");
const { corsOptions } = require("./config/cors");
const { notFound, errorHandler } = require("./middlewares/error.middleware");

const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(cors(corsOptions));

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

app.use("/api", apiLimiter);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Talkative API is running",
    environment: env.nodeEnv,
    transport: "REST",
    timestamp: new Date().toISOString(),
  });
});

/*
Later routes will be mounted here:

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/messages", messageRoutes);
*/

app.use(notFound);

app.use(errorHandler);

module.exports = app;

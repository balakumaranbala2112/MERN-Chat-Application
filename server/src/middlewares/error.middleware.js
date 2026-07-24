const env = require("../config/env");

function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);

  error.statusCode = 404;

  next(error);
}

function errorHandler(error, req, res, next) {
  void next;

  const statusCode =
    error.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);

  const message = error.message || "Internal server error";

  res.status(statusCode).json({
    success: false,
    message,

    ...(env.nodeEnv !== "production" && {
      stack: error.stack,
    }),
  });
}

module.exports = {
  notFound,
  errorHandler,
};

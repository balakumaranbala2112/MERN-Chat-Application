const env = require("../config/env");

function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);

  error.statusCode = 404;

  next(error);
}

function errorHandler(error, req, res, next) {
  void next;

  let statusCode =
    error.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);

  let message = error.message || "Internal server error";

  let details = error.details;

  if (error.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";

    details = Object.values(error.errors).map(
      (validationError) => validationError.message,
    );
  }

  if (error.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${error.path}: ${error.value}`;
  }

  if (error.code === 11000) {
    statusCode = 409;

    const duplicateField = Object.keys(error.keyPattern || {})[0] || "field";

    message = `${duplicateField} already exists`;
  }

  const response = {
    success: false,
    message,
  };

  if (details !== undefined) {
    response.details = details;
  }

  if (env.nodeEnv !== "production") {
    response.stack = error.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = {
  notFound,
  errorHandler,
};

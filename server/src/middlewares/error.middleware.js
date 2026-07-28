const env = require("../config/env");
const multer = require("multer");

function notFound(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);

  error.statusCode = 404;
  error.code = "ROUTE_NOT_FOUND";

  next(error);
}

function errorHandler(error, req, res, next) {
  void next;

  let statusCode =
    Number(error.statusCode) >= 400
      ? Number(error.statusCode)
      : res.statusCode >= 400
      ? res.statusCode
      : 500;

  const production = env.nodeEnv === "production";

  let message =
    production && statusCode >= 500
      ? "An unexpected server error occurred"
      : error.message || "Request failed";

  let details = error.details;

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      statusCode = 413;
      message = "Attachment cannot exceed 10 MB";
    } else if (error.code === "LIMIT_UNEXPECTED_FILE") {
      statusCode = 400;
      message = "Only one file using the field name 'file' is allowed";
    } else {
      statusCode = 400;
      message = error.message || "Invalid attachment upload";
    }
  }

  if (error.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";

    details = Object.values(error.errors || {}).map(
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

  if (error.code && typeof error.code === "string") {
    response.code = error.code;
  }

  if (details !== undefined) {
    response.details = details;
  }

  if (!production && error.stack) {
    response.stack = error.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = {
  notFound,
  errorHandler,
};

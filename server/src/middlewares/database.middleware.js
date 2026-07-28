const connectDB = require("../config/db");

async function ensureDatabaseConnection(req, res, next) {
  try {
    await connectDB();
    return next();
  } catch (error) {
    console.error("Request blocked because MongoDB is unavailable", {
      method: req.method,
      path: req.originalUrl,
      errorName: error.name,
      errorMessage: error.message,
    });

    return res.status(503).json({
      success: false,
      message: "Database is temporarily unavailable. Please try again.",
    });
  }
}

module.exports = {
  ensureDatabaseConnection,
};

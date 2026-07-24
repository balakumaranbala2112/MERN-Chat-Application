const mongoose = require("mongoose");

const AppError = require("./AppError");

function assertObjectId(value, label = "Resource ID") {
  if (!mongoose.isValidObjectId(value)) {
    throw new AppError(`${label} is invalid`, 400);
  }

  return value;
}

function sameObjectId(firstId, secondId) {
  return String(firstId) === String(secondId);
}

module.exports = {
  assertObjectId,
  sameObjectId,
};

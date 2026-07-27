const multer = require("multer");

const AppError = require("../utils/AppError");

const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",

  "application/pdf",

  "text/plain",

  "application/msword",

  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

  "application/vnd.ms-excel",

  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

  "application/zip",

  "application/x-zip-compressed",
]);

const storage = multer.memoryStorage();

function attachmentFileFilter(req, file, callback) {
  void req;

  if (!ALLOWED_ATTACHMENT_TYPES.has(file.mimetype)) {
    return callback(
      new AppError(`Unsupported attachment type: ${file.mimetype}`, 415),
    );
  }

  return callback(null, true);
}

const attachmentUpload = multer({
  storage,

  fileFilter: attachmentFileFilter,

  limits: {
    fileSize: MAX_ATTACHMENT_SIZE_BYTES,

    files: 1,

    fields: 3,

    parts: 4,
  },
});

const uploadSingleAttachment = attachmentUpload.single("file");

module.exports = {
  uploadSingleAttachment,

  MAX_ATTACHMENT_SIZE_BYTES,

  ALLOWED_ATTACHMENT_TYPES,
};

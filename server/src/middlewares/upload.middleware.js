const multer = require("multer");

const AppError = require("../utils/AppError");

const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_ATTACHMENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
]);

function verifyFileSignature(buffer, mimetype) {
  if (!buffer || buffer.length < 4) {
    return false;
  }

  const hex = buffer.slice(0, 8).toString("hex").toUpperCase();

  if (mimetype === "image/jpeg") {
    return hex.startsWith("FFD8FF");
  }
  if (mimetype === "image/png") {
    return hex.startsWith("89504E47");
  }
  if (mimetype === "image/gif") {
    return hex.startsWith("47494638");
  }
  if (mimetype === "application/pdf") {
    return hex.startsWith("25504446");
  }
  if (mimetype === "image/webp") {
    const isRiff = hex.startsWith("52494646");
    const webpPart = buffer.slice(8, 12).toString("ascii");
    return isRiff && webpPart === "WEBP";
  }

  return false;
}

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

const uploadSingleAttachment = (req, res, next) => {
  attachmentUpload.single("file")(req, res, (err) => {
    if (err) {
      return next(err);
    }

    if (req.file) {
      if (!verifyFileSignature(req.file.buffer, req.file.mimetype)) {
        return next(
          new AppError(
            "File content signature does not match its declared file extension or MIME type.",
            400
          )
        );
      }
    }
    next();
  });
};

module.exports = {
  uploadSingleAttachment,

  MAX_ATTACHMENT_SIZE_BYTES,

  ALLOWED_ATTACHMENT_TYPES,
};

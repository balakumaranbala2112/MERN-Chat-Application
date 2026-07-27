const crypto = require("crypto");
const path = require("path");

const cloudinary = require("../config/cloudinary");

const AppError = require("../utils/AppError");

const ATTACHMENT_FOLDER = "talkative/chat-attachments";

function getCloudinaryResourceType(mimeType) {
  return String(mimeType).startsWith("image/") ? "image" : "raw";
}

function getSafeExtension(originalName) {
  const extension = path.extname(String(originalName || "")).toLowerCase();

  if (!/^\.[a-z0-9]{1,10}$/.test(extension)) {
    return "";
  }

  return extension;
}

function createCloudinaryPublicId({ resourceType, originalName }) {
  const randomId = crypto.randomUUID();

  if (resourceType !== "raw") {
    return randomId;
  }

  return randomId + getSafeExtension(originalName);
}

function uploadAttachmentBuffer({ buffer, mimeType, originalName }) {
  const resourceType = getCloudinaryResourceType(mimeType);

  const publicId = createCloudinaryPublicId({
    resourceType,
    originalName,
  });

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: ATTACHMENT_FOLDER,

        resource_type: resourceType,

        public_id: publicId,

        type: "upload",

        overwrite: false,
      },

      (error, result) => {
        if (error) {
          console.error("Cloudinary upload failed:", error);

          reject(
            new AppError(
              "Attachment storage service could not upload the file",
              502,
            ),
          );

          return;
        }

        resolve({
          assetId: result.asset_id,

          publicId: result.public_id,

          secureUrl: result.secure_url,

          resourceType: result.resource_type,

          format: result.format || "",

          bytes: result.bytes,

          width: result.width || null,

          height: result.height || null,
        });
      },
    );

    uploadStream.end(buffer);
  });
}

async function deleteCloudinaryAsset({ publicId, resourceType }) {
  if (!publicId || !resourceType) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,

      invalidate: true,
    });
  } catch (error) {
    console.error("Cloudinary cleanup failed:", {
      publicId,
      resourceType,
      message: error.message,
    });
  }
}

module.exports = {
  uploadAttachmentBuffer,
  deleteCloudinaryAsset,
};

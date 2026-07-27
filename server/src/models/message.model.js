const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
  {
    assetId: {
      type: String,
      required: [true, "Attachment asset ID is required"],
      trim: true,
    },

    publicId: {
      type: String,
      required: [true, "Attachment public ID is required"],
      trim: true,
    },

    secureUrl: {
      type: String,
      required: [true, "Attachment URL is required"],
      trim: true,
    },

    resourceType: {
      type: String,
      required: true,
      enum: ["image", "raw"],
    },

    originalName: {
      type: String,
      required: [true, "Original filename is required"],
      trim: true,
      maxlength: [255, "Filename is too long"],
    },

    mimeType: {
      type: String,
      required: [true, "Attachment MIME type is required"],
      trim: true,
    },

    size: {
      type: Number,
      required: [true, "Attachment size is required"],
      min: [1, "Attachment cannot be empty"],
    },

    format: {
      type: String,
      trim: true,
      default: "",
    },

    width: {
      type: Number,
      default: null,
    },

    height: {
      type: Number,
      default: null,
    },

    contentHash: {
      type: String,
      required: [true, "Attachment content hash is required"],
      trim: true,
    },
  },
  {
    _id: false,
  },
);

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Message sender is required"],
    },

    chat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
      required: [true, "Message chat is required"],
    },

    clientMessageId: {
      type: String,
      required: [true, "Client message ID is required"],
      trim: true,
      minlength: [10, "Client message ID is too short"],
      maxlength: [100, "Client message ID is too long"],
    },

    messageType: {
      type: String,
      enum: ["text", "image", "file"],
      default: "text",
      required: true,
    },

    content: {
      type: String,
      trim: true,
      default: "",
      maxlength: [2000, "Message cannot exceed 2000 characters"],
    },

    attachment: {
      type: attachmentSchema,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

messageSchema.pre(
  "validate",

  function validateMessageShape(next) {
    const hasContent = Boolean(String(this.content || "").trim());

    if (this.messageType === "text") {
      if (!hasContent) {
        this.invalidate(
          "content",

          "Text message content is required",
        );
      }

      if (this.attachment) {
        this.invalidate(
          "attachment",

          "Text messages cannot contain attachment metadata",
        );
      }
    }

    if (this.messageType === "image" || this.messageType === "file") {
      if (!this.attachment) {
        this.invalidate(
          "attachment",

          "Attachment metadata is required",
        );
      }
    }

    next();
  },
);

messageSchema.index({
  chat: 1,
  createdAt: -1,
  _id: -1,
});

messageSchema.index(
  {
    sender: 1,

    clientMessageId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      clientMessageId: {
        $type: "string",
      },
    },
  },
);

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;

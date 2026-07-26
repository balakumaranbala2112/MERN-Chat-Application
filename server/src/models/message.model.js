const mongoose = require("mongoose");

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

    content: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
      maxlength: [2000, "Message cannot exceed 2000 characters"],
    },
  },
  {
    timestamps: true,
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

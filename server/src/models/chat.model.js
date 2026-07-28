const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    chatName: {
      type: String,
      trim: true,
      maxlength: [80, "Chat name cannot exceed 80 characters"],
      default: "",
    },

    isGroupChat: {
      type: Boolean,
      default: false,
    },

    directChatKey: {
      type: String,
      default: null,
      sparse: true,
      unique: true,
    },

    users: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],

    latestMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    groupAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

chatSchema.index({
  users: 1,
  updatedAt: -1,
});

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;

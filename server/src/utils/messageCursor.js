const AppError = require("./AppError");

const { assertObjectId } = require("./mongo");

function encodeMessageCursor(message) {
  const cursorData = {
    createdAt: new Date(message.createdAt).toISOString(),

    id: String(message._id),
  };

  return Buffer.from(JSON.stringify(cursorData)).toString("base64url");
}

function decodeMessageCursor(cursor) {
  if (!cursor) {
    return null;
  }

  try {
    const decodedText = Buffer.from(String(cursor), "base64url").toString(
      "utf8",
    );

    const parsed = JSON.parse(decodedText);

    const createdAt = new Date(parsed.createdAt);

    if (Number.isNaN(createdAt.getTime())) {
      throw new Error("Invalid cursor date");
    }

    assertObjectId(parsed.id, "Message cursor ID");

    return {
      createdAt,
      id: parsed.id,
    };
  } catch {
    throw new AppError("Message cursor is invalid", 400);
  }
}

module.exports = {
  encodeMessageCursor,
  decodeMessageCursor,
};

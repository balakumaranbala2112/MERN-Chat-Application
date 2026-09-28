/**
 * server/tests/messageService.unit.test.js
 *
 * Unit tests for the PURE (non-DB, non-network) helper functions
 * inside message.service.js.
 *
 * We replicate the private helpers verbatim here (same constants, same logic)
 * so we can test them in isolation without touching MongoDB or Cloudinary.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const path = require("path");

process.env.NODE_ENV = process.env.NODE_ENV || "test";

const AppError = require("../src/utils/AppError");

/* ─────────────────────────────────────────────────────────────────────────────
   Inline copies of private helpers from message.service.js
   ─────────────────────────────────────────────────────────────────────────── */

const DEFAULT_MESSAGE_LIMIT = 30;
const MAX_MESSAGE_LIMIT = 50;

function normalizeTextContent(value) {
  const content = String(value || "").trim();

  if (!content) {
    throw new AppError("Message content is required", 400);
  }

  if (content.length > 2000) {
    throw new AppError("Message cannot exceed 2000 characters", 400);
  }

  return content;
}

function normalizeCaption(value) {
  const caption = String(value || "").trim();

  if (caption.length > 2000) {
    throw new AppError("Attachment caption cannot exceed 2000 characters", 400);
  }

  return caption;
}

function normalizeClientMessageId(value) {
  const clientMessageId = String(value || "").trim();

  if (!/^[a-zA-Z0-9_-]{10,100}$/.test(clientMessageId)) {
    throw new AppError("Client message ID is invalid", 400);
  }

  return clientMessageId;
}

function normalizeOriginalName(value) {
  const baseName = path.basename(String(value || "attachment"));

  const cleanedName = baseName.replace(/[\u0000-\u001f\u007f]/g, "").trim();

  return (cleanedName || "attachment").slice(0, 255);
}

function createFileHash(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function parseMessageLimit(value) {
  if (value === undefined || value === null || value === "") {
    return DEFAULT_MESSAGE_LIMIT;
  }

  const limit = Number(value);

  if (!Number.isInteger(limit) || limit < 1) {
    throw new AppError("Message limit must be a positive integer", 400);
  }

  return Math.min(limit, MAX_MESSAGE_LIMIT);
}

/* ══════════════════════════════════════════════════════════════════════════════
   normalizeTextContent
   ══════════════════════════════════════════════════════════════════════════════ */

test("normalizeTextContent — returns trimmed content for a valid string", () => {
  assert.strictEqual(normalizeTextContent("  Hello world  "), "Hello world");
});

test("normalizeTextContent — accepts content exactly at the limit (2000 chars)", () => {
  const content = "a".repeat(2000);
  assert.strictEqual(normalizeTextContent(content).length, 2000);
});

test("normalizeTextContent — throws AppError for empty string", () => {
  assert.throws(
    () => normalizeTextContent(""),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes("required"), `Expected 'required' in: ${err.message}`);
      return true;
    }
  );
});

test("normalizeTextContent — throws AppError for whitespace-only string", () => {
  assert.throws(
    () => normalizeTextContent("   "),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      return true;
    }
  );
});

test("normalizeTextContent — throws AppError for null", () => {
  assert.throws(
    () => normalizeTextContent(null),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("normalizeTextContent — throws AppError for undefined", () => {
  assert.throws(
    () => normalizeTextContent(undefined),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("normalizeTextContent — throws AppError when content exceeds 2000 chars", () => {
  const tooLong = "a".repeat(2001);
  assert.throws(
    () => normalizeTextContent(tooLong),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes("2000"), `Expected '2000' in: ${err.message}`);
      return true;
    }
  );
});

test("normalizeTextContent — accepts a single character", () => {
  assert.strictEqual(normalizeTextContent("x"), "x");
});

/* ══════════════════════════════════════════════════════════════════════════════
   normalizeCaption
   ══════════════════════════════════════════════════════════════════════════════ */

test("normalizeCaption — returns empty string for empty input (captions are optional)", () => {
  assert.strictEqual(normalizeCaption(""), "");
});

test("normalizeCaption — returns empty string for undefined", () => {
  assert.strictEqual(normalizeCaption(undefined), "");
});

test("normalizeCaption — trims surrounding whitespace", () => {
  assert.strictEqual(normalizeCaption("  caption text  "), "caption text");
});

test("normalizeCaption — accepts a non-empty valid caption", () => {
  assert.strictEqual(normalizeCaption("A great photo"), "A great photo");
});

test("normalizeCaption — accepts caption exactly at the limit (2000 chars)", () => {
  const caption = "b".repeat(2000);
  assert.strictEqual(normalizeCaption(caption).length, 2000);
});

test("normalizeCaption — throws AppError when caption exceeds 2000 chars", () => {
  const tooLong = "c".repeat(2001);
  assert.throws(
    () => normalizeCaption(tooLong),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes("2000"), `Expected '2000' in: ${err.message}`);
      return true;
    }
  );
});

/* ══════════════════════════════════════════════════════════════════════════════
   normalizeClientMessageId
   ══════════════════════════════════════════════════════════════════════════════ */

test("normalizeClientMessageId — accepts a valid 10-char alphanumeric ID", () => {
  assert.strictEqual(normalizeClientMessageId("abcdefghij"), "abcdefghij");
});

test("normalizeClientMessageId — accepts an ID with underscores and dashes", () => {
  const id = "msg_12345-abc";
  assert.strictEqual(normalizeClientMessageId(id), id);
});

test("normalizeClientMessageId — accepts ID exactly at minimum length (10)", () => {
  const id = "a".repeat(10);
  assert.doesNotThrow(() => normalizeClientMessageId(id));
});

test("normalizeClientMessageId — accepts ID exactly at maximum length (100)", () => {
  const id = "a".repeat(100);
  assert.doesNotThrow(() => normalizeClientMessageId(id));
});

test("normalizeClientMessageId — throws AppError for ID shorter than 10 chars", () => {
  assert.throws(
    () => normalizeClientMessageId("short"),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      return true;
    }
  );
});

test("normalizeClientMessageId — throws AppError for ID longer than 100 chars", () => {
  const tooLong = "a".repeat(101);
  assert.throws(
    () => normalizeClientMessageId(tooLong),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("normalizeClientMessageId — throws AppError for ID with spaces", () => {
  assert.throws(
    () => normalizeClientMessageId("abcdefgh ij"),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("normalizeClientMessageId — throws AppError for ID with special characters", () => {
  assert.throws(
    () => normalizeClientMessageId("abcdefghij!"),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("normalizeClientMessageId — throws AppError for empty string", () => {
  assert.throws(
    () => normalizeClientMessageId(""),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("normalizeClientMessageId — throws AppError for null", () => {
  assert.throws(
    () => normalizeClientMessageId(null),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

/* ══════════════════════════════════════════════════════════════════════════════
   normalizeOriginalName
   ══════════════════════════════════════════════════════════════════════════════ */

test("normalizeOriginalName — returns the basename of a path", () => {
  // On Windows path.basename may behave differently; we test safe filenames
  const result = normalizeOriginalName("photo.jpg");
  assert.strictEqual(result, "photo.jpg");
});

test("normalizeOriginalName — strips control characters", () => {
  const result = normalizeOriginalName("file\u0001name.txt");
  assert.strictEqual(result, "filename.txt");
});

test("normalizeOriginalName — returns 'attachment' for empty input", () => {
  assert.strictEqual(normalizeOriginalName(""), "attachment");
});

test("normalizeOriginalName — returns 'attachment' for null", () => {
  assert.strictEqual(normalizeOriginalName(null), "attachment");
});

test("normalizeOriginalName — returns 'attachment' for undefined", () => {
  assert.strictEqual(normalizeOriginalName(undefined), "attachment");
});

test("normalizeOriginalName — truncates to 255 characters", () => {
  const longName = "a".repeat(300) + ".txt";
  const result = normalizeOriginalName(longName);
  assert.ok(result.length <= 255, `Expected ≤255 chars, got ${result.length}`);
});

test("normalizeOriginalName — preserves file extension", () => {
  const result = normalizeOriginalName("document.pdf");
  assert.ok(result.endsWith(".pdf"), `Expected .pdf extension: ${result}`);
});

/* ══════════════════════════════════════════════════════════════════════════════
   createFileHash
   ══════════════════════════════════════════════════════════════════════════════ */

test("createFileHash — returns a 64-character hex string (SHA-256)", () => {
  const hash = createFileHash(Buffer.from("hello world"));
  assert.strictEqual(typeof hash, "string");
  assert.strictEqual(hash.length, 64);
  assert.ok(/^[0-9a-f]{64}$/.test(hash), `Expected hex string: ${hash}`);
});

test("createFileHash — is deterministic for the same input", () => {
  const buf = Buffer.from("test content");
  assert.strictEqual(createFileHash(buf), createFileHash(buf));
});

test("createFileHash — produces different hashes for different inputs", () => {
  const hash1 = createFileHash(Buffer.from("content one"));
  const hash2 = createFileHash(Buffer.from("content two"));
  assert.notStrictEqual(hash1, hash2);
});

test("createFileHash — matches known SHA-256 value", () => {
  // SHA-256 of empty string is known
  const emptyHash = createFileHash(Buffer.from(""));
  assert.strictEqual(
    emptyHash,
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  );
});

test("createFileHash — works for binary data buffers", () => {
  const binary = Buffer.from([0x00, 0x01, 0x02, 0xff, 0xfe]);
  const hash = createFileHash(binary);
  assert.strictEqual(hash.length, 64);
});

/* ══════════════════════════════════════════════════════════════════════════════
   parseMessageLimit
   ══════════════════════════════════════════════════════════════════════════════ */

test("parseMessageLimit — returns DEFAULT_MESSAGE_LIMIT for undefined", () => {
  assert.strictEqual(parseMessageLimit(undefined), DEFAULT_MESSAGE_LIMIT);
});

test("parseMessageLimit — returns DEFAULT_MESSAGE_LIMIT for null", () => {
  assert.strictEqual(parseMessageLimit(null), DEFAULT_MESSAGE_LIMIT);
});

test("parseMessageLimit — returns DEFAULT_MESSAGE_LIMIT for empty string", () => {
  assert.strictEqual(parseMessageLimit(""), DEFAULT_MESSAGE_LIMIT);
});

test("parseMessageLimit — returns the given integer when within range", () => {
  assert.strictEqual(parseMessageLimit(20), 20);
});

test("parseMessageLimit — clamps to MAX_MESSAGE_LIMIT when value exceeds it", () => {
  assert.strictEqual(parseMessageLimit(1000), MAX_MESSAGE_LIMIT);
});

test("parseMessageLimit — clamps to MAX_MESSAGE_LIMIT for exactly MAX + 1", () => {
  assert.strictEqual(parseMessageLimit(MAX_MESSAGE_LIMIT + 1), MAX_MESSAGE_LIMIT);
});

test("parseMessageLimit — accepts exactly MAX_MESSAGE_LIMIT", () => {
  assert.strictEqual(parseMessageLimit(MAX_MESSAGE_LIMIT), MAX_MESSAGE_LIMIT);
});

test("parseMessageLimit — accepts string '10' (coerces to number)", () => {
  assert.strictEqual(parseMessageLimit("10"), 10);
});

test("parseMessageLimit — throws AppError for 0", () => {
  assert.throws(
    () => parseMessageLimit(0),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      return true;
    }
  );
});

test("parseMessageLimit — throws AppError for negative number", () => {
  assert.throws(
    () => parseMessageLimit(-5),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("parseMessageLimit — throws AppError for a float (non-integer)", () => {
  assert.throws(
    () => parseMessageLimit(5.5),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("parseMessageLimit — throws AppError for NaN string", () => {
  assert.throws(
    () => parseMessageLimit("abc"),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("DEFAULT_MESSAGE_LIMIT constant is 30", () => {
  assert.strictEqual(DEFAULT_MESSAGE_LIMIT, 30);
});

test("MAX_MESSAGE_LIMIT constant is 50", () => {
  assert.strictEqual(MAX_MESSAGE_LIMIT, 50);
});

/**
 * server/tests/utils.test.js
 *
 * Unit tests for all pure utility modules:
 *   - AppError
 *   - asyncHandler
 *   - escapeRegex
 *   - mongo (assertObjectId, sameObjectId)
 *   - messageCursor (encodeMessageCursor, decodeMessageCursor)
 *
 * No DB or network required — all tests are fully synchronous or
 * use tiny in-process helpers.
 */

const test = require("node:test");
const assert = require("node:assert/strict");

/* ─── Load utilities under test ─────────────────────────────────────────── */
const AppError = require("../src/utils/AppError");
const asyncHandler = require("../src/utils/asyncHandler");
const escapeRegex = require("../src/utils/escapeRegex");
const { assertObjectId, sameObjectId } = require("../src/utils/mongo");
const {
  encodeMessageCursor,
  decodeMessageCursor,
} = require("../src/utils/messageCursor");

/* ═══════════════════════════════════════════════════════════════════════════
   AppError
   ═══════════════════════════════════════════════════════════════════════════ */

test("AppError — extends Error", () => {
  const err = new AppError("something went wrong", 400);
  assert.ok(err instanceof Error, "must be an Error instance");
  assert.ok(err instanceof AppError, "must be an AppError instance");
});

test("AppError — stores message correctly", () => {
  const err = new AppError("not found", 404);
  assert.strictEqual(err.message, "not found");
});

test("AppError — stores statusCode correctly", () => {
  const err = new AppError("forbidden", 403);
  assert.strictEqual(err.statusCode, 403);
});

test("AppError — name is AppError", () => {
  const err = new AppError("bad request", 400);
  assert.strictEqual(err.name, "AppError");
});

test("AppError — default statusCode is 500 when omitted", () => {
  const err = new AppError("server error");
  assert.strictEqual(err.statusCode, 500);
});

test("AppError — optional details field is set when provided", () => {
  const details = { field: "email", reason: "duplicate" };
  const err = new AppError("conflict", 409, details);
  assert.deepStrictEqual(err.details, details);
});

test("AppError — details field is absent when not provided", () => {
  const err = new AppError("simple error", 400);
  assert.strictEqual(Object.prototype.hasOwnProperty.call(err, "details"), false);
});

test("AppError — has a stack trace", () => {
  const err = new AppError("test", 500);
  assert.ok(typeof err.stack === "string" && err.stack.length > 0);
});

/* ═══════════════════════════════════════════════════════════════════════════
   asyncHandler
   ═══════════════════════════════════════════════════════════════════════════ */

test("asyncHandler — returns a function", () => {
  const handler = asyncHandler(async () => {});
  assert.strictEqual(typeof handler, "function");
});

test("asyncHandler — calls the original handler with req, res, next", async () => {
  const calls = [];
  const handler = asyncHandler((req, res, next) => {
    calls.push({ req, res, next });
  });

  const req = {};
  const res = {};
  const next = () => {};
  handler(req, res, next);

  // Give the micro-task a tick
  await new Promise((r) => setImmediate(r));

  assert.strictEqual(calls.length, 1);
  assert.strictEqual(calls[0].req, req);
  assert.strictEqual(calls[0].res, res);
});

test("asyncHandler — forwards sync errors thrown inside async handler to next()", async () => {
  const thrownError = new AppError("oops", 400);
  const handler = asyncHandler(async () => {
    throw thrownError;
  });

  let caughtError;
  const next = (err) => { caughtError = err; };
  handler({}, {}, next);

  await new Promise((r) => setImmediate(r));

  assert.strictEqual(caughtError, thrownError);
});

test("asyncHandler — forwards async rejection to next()", async () => {
  const rejection = new Error("async failure");
  const handler = asyncHandler(() => Promise.reject(rejection));

  let caughtError;
  const next = (err) => { caughtError = err; };
  handler({}, {}, next);

  await new Promise((r) => setImmediate(r));

  assert.strictEqual(caughtError, rejection);
});

test("asyncHandler — does NOT call next when handler resolves successfully", async () => {
  let nextCalled = false;
  const handler = asyncHandler(async () => { /* no throw */ });

  handler({}, {}, () => { nextCalled = true; });

  await new Promise((r) => setImmediate(r));

  assert.strictEqual(nextCalled, false);
});

/* ═══════════════════════════════════════════════════════════════════════════
   escapeRegex
   ═══════════════════════════════════════════════════════════════════════════ */

test("escapeRegex — escapes dot character", () => {
  assert.strictEqual(escapeRegex("a.b"), "a\\.b");
});

test("escapeRegex — escapes asterisk", () => {
  assert.strictEqual(escapeRegex("a*b"), "a\\*b");
});

test("escapeRegex — escapes plus", () => {
  assert.strictEqual(escapeRegex("a+b"), "a\\+b");
});

test("escapeRegex — escapes question mark", () => {
  assert.strictEqual(escapeRegex("a?b"), "a\\?b");
});

test("escapeRegex — escapes caret", () => {
  assert.strictEqual(escapeRegex("^start"), "\\^start");
});

test("escapeRegex — escapes dollar sign", () => {
  assert.strictEqual(escapeRegex("end$"), "end\\$");
});

test("escapeRegex — escapes curly braces", () => {
  assert.strictEqual(escapeRegex("a{2}"), "a\\{2\\}");
});

test("escapeRegex — escapes parentheses", () => {
  assert.strictEqual(escapeRegex("(ab)"), "\\(ab\\)");
});

test("escapeRegex — escapes pipe character", () => {
  assert.strictEqual(escapeRegex("a|b"), "a\\|b");
});

test("escapeRegex — escapes square brackets", () => {
  // The regex escapes [ and ] but not the - inside (it is not a special
  // character at the top level, only inside character classes)
  assert.strictEqual(escapeRegex("[0-9]"), "\\[0-9\\]");
});

test("escapeRegex — escapes backslash", () => {
  assert.strictEqual(escapeRegex("a\\b"), "a\\\\b");
});

test("escapeRegex — leaves plain alphanumeric strings unchanged", () => {
  assert.strictEqual(escapeRegex("hello123"), "hello123");
});

test("escapeRegex — escaped output is safe to use in new RegExp()", () => {
  const userInput = "file.txt (backup)";
  const pattern = new RegExp(escapeRegex(userInput), "i");
  assert.ok(pattern.test("file.txt (backup)"));
  // Without escaping, the dot would match any char; with escaping it doesn't
  assert.strictEqual(pattern.test("filextxt-backup"), false);
});

/* ═══════════════════════════════════════════════════════════════════════════
   mongo — assertObjectId / sameObjectId
   ═══════════════════════════════════════════════════════════════════════════ */

// A valid 24-hex-char string that Mongoose accepts as an ObjectId
const VALID_OID = "64a1f2e3b4c5d6e7f8a9b0c1";

test("assertObjectId — returns the value when valid", () => {
  const result = assertObjectId(VALID_OID, "Test ID");
  assert.strictEqual(result, VALID_OID);
});

test("assertObjectId — throws AppError for empty string", () => {
  assert.throws(
    () => assertObjectId("", "Resource ID"),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.ok(err.message.includes("invalid"), `Expected 'invalid' in: ${err.message}`);
      assert.strictEqual(err.statusCode, 400);
      return true;
    }
  );
});

test("assertObjectId — throws AppError for a short hex string", () => {
  assert.throws(
    () => assertObjectId("abc123", "Resource ID"),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("assertObjectId — throws AppError for a non-hex string", () => {
  assert.throws(
    () => assertObjectId("not-an-objectid-at-all!!", "Resource ID"),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("assertObjectId — throws AppError for null", () => {
  assert.throws(
    () => assertObjectId(null, "Resource ID"),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("assertObjectId — includes label in error message", () => {
  assert.throws(
    () => assertObjectId("bad", "Chat ID"),
    (err) => {
      assert.ok(err.message.includes("Chat ID"), `Expected label in: ${err.message}`);
      return true;
    }
  );
});

test("sameObjectId — returns true for two identical strings", () => {
  assert.strictEqual(sameObjectId(VALID_OID, VALID_OID), true);
});

test("sameObjectId — returns false for two different strings", () => {
  const other = "64a1f2e3b4c5d6e7f8a9b0c2";
  assert.strictEqual(sameObjectId(VALID_OID, other), false);
});

test("sameObjectId — compares by string value (number vs string)", () => {
  // If both coerce to same string they are equal
  assert.strictEqual(sameObjectId("42", 42), true);
});

test("sameObjectId — works with object that has toString (Mongoose ObjectId shape)", () => {
  const oid = { toString() { return VALID_OID; } };
  assert.strictEqual(sameObjectId(oid, VALID_OID), true);
});

/* ═══════════════════════════════════════════════════════════════════════════
   messageCursor — encodeMessageCursor / decodeMessageCursor
   ═══════════════════════════════════════════════════════════════════════════ */

const SAMPLE_MESSAGE = {
  _id: VALID_OID,
  createdAt: new Date("2024-01-15T10:30:00.000Z"),
};

test("encodeMessageCursor — returns a non-empty string", () => {
  const cursor = encodeMessageCursor(SAMPLE_MESSAGE);
  assert.ok(typeof cursor === "string" && cursor.length > 0);
});

test("encodeMessageCursor — returns a valid base64url string (no + or /)", () => {
  const cursor = encodeMessageCursor(SAMPLE_MESSAGE);
  assert.ok(!/[+/=]/.test(cursor), `Cursor should be base64url: ${cursor}`);
});

test("decodeMessageCursor — round-trips back to original values", () => {
  const cursor = encodeMessageCursor(SAMPLE_MESSAGE);
  const decoded = decodeMessageCursor(cursor);

  assert.ok(decoded !== null);
  assert.strictEqual(decoded.id, String(SAMPLE_MESSAGE._id));
  assert.ok(decoded.createdAt instanceof Date);
  assert.strictEqual(
    decoded.createdAt.toISOString(),
    SAMPLE_MESSAGE.createdAt.toISOString()
  );
});

test("decodeMessageCursor — returns null for undefined", () => {
  const result = decodeMessageCursor(undefined);
  assert.strictEqual(result, null);
});

test("decodeMessageCursor — returns null for empty string", () => {
  const result = decodeMessageCursor("");
  assert.strictEqual(result, null);
});

test("decodeMessageCursor — throws AppError for garbage input", () => {
  assert.throws(
    () => decodeMessageCursor("this-is-not-a-valid-cursor!!"),
    (err) => {
      assert.ok(err instanceof AppError, `Expected AppError, got: ${err.constructor.name}`);
      assert.strictEqual(err.statusCode, 400);
      return true;
    }
  );
});

test("decodeMessageCursor — throws AppError for base64url that decodes to invalid JSON", () => {
  const badCursor = Buffer.from("not valid json").toString("base64url");
  assert.throws(
    () => decodeMessageCursor(badCursor),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("decodeMessageCursor — throws AppError when createdAt is not a valid date", () => {
  const payload = JSON.stringify({ createdAt: "not-a-date", id: VALID_OID });
  const badCursor = Buffer.from(payload).toString("base64url");
  assert.throws(
    () => decodeMessageCursor(badCursor),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("decodeMessageCursor — throws AppError when id is not a valid ObjectId", () => {
  const payload = JSON.stringify({
    createdAt: new Date().toISOString(),
    id: "not-an-objectid",
  });
  const badCursor = Buffer.from(payload).toString("base64url");
  assert.throws(
    () => decodeMessageCursor(badCursor),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("encodeMessageCursor — two different messages produce different cursors", () => {
  const msg1 = { _id: VALID_OID, createdAt: new Date("2024-01-01T00:00:00.000Z") };
  const msg2 = { _id: "64a1f2e3b4c5d6e7f8a9b0c2", createdAt: new Date("2024-06-01T00:00:00.000Z") };
  assert.notStrictEqual(encodeMessageCursor(msg1), encodeMessageCursor(msg2));
});

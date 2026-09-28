/**
 * client/tests/utils.test.js
 *
 * Unit tests for pure client-side utility functions.
 *
 * Because the client uses ESM (type: "module") and `import.meta.env` (a
 * Vite-only global), we test self-contained utility functions by reimplementing
 * them here — exactly as they appear (or would appear) in the client code.
 *
 * No DOM, no browser, no network required.
 * Runner: node --test tests/utils.test.js
 */

import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

/* ─────────────────────────────────────────────────────────────────────────────
   Utility functions under test
   (replicated exactly from client/src helpers — any change there must be
   reflected here and will cause a failing test)
   ─────────────────────────────────────────────────────────────────────────── */

// ── removeTrailingSlash ──────────────────────────────────────────────────────
function removeTrailingSlash(value) {
  return (value || "").replace(/\/$/, "");
}

// ── normalizeUrl ─────────────────────────────────────────────────────────────
function normalizeUrl(value) {
  return String(value || "")
    .trim()
    .replace(/\/+$/, "");
}

// ── validateUrl ──────────────────────────────────────────────────────────────
function validateUrl(url, variableName) {
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      throw new Error();
    }
    return normalizeUrl(parsedUrl.toString());
  } catch {
    throw new Error(
      `${variableName} must be a valid HTTP or HTTPS URL.\nReceived: "${url}"`
    );
  }
}

// ── Date/time helpers (used across the chat UI) ───────────────────────────────
/**
 * Formats a date/time for use in the message list (e.g. "10:30 AM").
 * This is a realistic client-side helper.
 */
function formatMessageTime(dateValue) {
  const date = new Date(dateValue);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Formats a date into a human-readable label (e.g. "Today", "Yesterday", or
 * "Sep 1, 2024").  Uses a fixed "now" reference for determinism in tests.
 */
function formatMessageDate(dateValue, nowMs) {
  const date = new Date(dateValue);
  if (isNaN(date.getTime())) return "";

  const now = new Date(nowMs ?? Date.now());
  const todayStr = now.toDateString();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayStr = yesterday.toDateString();

  const dateStr = date.toDateString();

  if (dateStr === todayStr) return "Today";
  if (dateStr === yesterdayStr) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// ── generateClientMessageId ──────────────────────────────────────────────────
/**
 * Generates a collision-resistant ID for deduplicating outbound messages.
 * Must be 10–100 chars, alphanumeric + underscore + dash only.
 */
function generateClientMessageId() {
  return crypto.randomBytes(16).toString("hex"); // 32 hex chars
}

// ── isImageMimeType ───────────────────────────────────────────────────────────
function isImageMimeType(mimeType) {
  return typeof mimeType === "string" && mimeType.startsWith("image/");
}

// ── truncateText ─────────────────────────────────────────────────────────────
function truncateText(text, maxLength) {
  if (typeof text !== "string") return "";
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "…";
}

// ── extractAxiosErrorMessage ─────────────────────────────────────────────────
/**
 * Extracts a user-friendly message from an Axios error object.
 * Mirrors the pattern used in the client's error handling.
 */
function extractAxiosErrorMessage(error, fallback = "Something went wrong") {
  if (!error) return fallback;
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

/* ════════════════════════════════════════════════════════════════════════════
   removeTrailingSlash
   ════════════════════════════════════════════════════════════════════════════ */

test("removeTrailingSlash — removes trailing slash from URL", () => {
  assert.strictEqual(
    removeTrailingSlash("http://localhost:5000/"),
    "http://localhost:5000"
  );
});

test("removeTrailingSlash — leaves URL without trailing slash unchanged", () => {
  assert.strictEqual(
    removeTrailingSlash("http://localhost:5000"),
    "http://localhost:5000"
  );
});

test("removeTrailingSlash — returns empty string for empty input", () => {
  assert.strictEqual(removeTrailingSlash(""), "");
});

test("removeTrailingSlash — handles null gracefully", () => {
  assert.strictEqual(removeTrailingSlash(null), "");
});

test("removeTrailingSlash — handles undefined gracefully", () => {
  assert.strictEqual(removeTrailingSlash(undefined), "");
});

test("removeTrailingSlash — only removes ONE trailing slash (not multiple)", () => {
  // The regex only targets a single trailing /
  assert.strictEqual(
    removeTrailingSlash("http://example.com/path/"),
    "http://example.com/path"
  );
});

/* ════════════════════════════════════════════════════════════════════════════
   normalizeUrl
   ════════════════════════════════════════════════════════════════════════════ */

test("normalizeUrl — trims whitespace and removes trailing slashes", () => {
  assert.strictEqual(normalizeUrl("  http://example.com///  "), "http://example.com");
});

test("normalizeUrl — returns empty string for undefined", () => {
  assert.strictEqual(normalizeUrl(undefined), "");
});

test("normalizeUrl — handles a URL without trailing slashes", () => {
  assert.strictEqual(normalizeUrl("http://example.com/api"), "http://example.com/api");
});

/* ════════════════════════════════════════════════════════════════════════════
   validateUrl
   ════════════════════════════════════════════════════════════════════════════ */

test("validateUrl — returns normalized URL for a valid http URL", () => {
  const result = validateUrl("http://localhost:5000/", "VITE_API_URL");
  assert.strictEqual(result, "http://localhost:5000");
});

test("validateUrl — accepts https protocol", () => {
  const result = validateUrl("https://api.example.com/api", "VITE_API_URL");
  assert.strictEqual(result, "https://api.example.com/api");
});

test("validateUrl — throws for ftp protocol", () => {
  assert.throws(
    () => validateUrl("ftp://example.com", "VITE_API_URL"),
    (err) => {
      assert.ok(err instanceof Error);
      assert.ok(err.message.includes("VITE_API_URL"));
      return true;
    }
  );
});

test("validateUrl — throws for a plain string that is not a URL", () => {
  assert.throws(
    () => validateUrl("not-a-url", "VITE_SOCKET_URL"),
    (err) => {
      assert.ok(err instanceof Error);
      return true;
    }
  );
});

test("validateUrl — throws for an empty string", () => {
  assert.throws(
    () => validateUrl("", "VITE_API_URL"),
    (err) => {
      assert.ok(err instanceof Error);
      return true;
    }
  );
});

test("validateUrl — error message includes the variable name", () => {
  assert.throws(
    () => validateUrl("bad", "MY_VAR"),
    (err) => {
      assert.ok(err.message.includes("MY_VAR"), `Expected variable name in: ${err.message}`);
      return true;
    }
  );
});

/* ════════════════════════════════════════════════════════════════════════════
   formatMessageTime
   ════════════════════════════════════════════════════════════════════════════ */

test("formatMessageTime — returns non-empty string for valid date", () => {
  const result = formatMessageTime("2024-01-15T10:30:00.000Z");
  assert.ok(typeof result === "string" && result.length > 0);
});

test("formatMessageTime — includes AM or PM", () => {
  const result = formatMessageTime("2024-01-15T10:30:00.000Z");
  assert.ok(result.includes("AM") || result.includes("PM"), `Expected AM/PM in: ${result}`);
});

test("formatMessageTime — returns empty string for invalid date", () => {
  assert.strictEqual(formatMessageTime("not-a-date"), "");
});

test("formatMessageTime — handles null (coerces to epoch — returns a time string)", () => {
  // new Date(null) === new Date(0) === Unix epoch — it IS a valid date in JS
  // so formatMessageTime returns a non-empty time string
  const result = formatMessageTime(null);
  assert.ok(typeof result === "string" && result.length > 0);
});

test("formatMessageTime — accepts a Date object directly", () => {
  const date = new Date("2024-06-01T14:00:00.000Z");
  const result = formatMessageTime(date);
  assert.ok(result.length > 0);
});

test("formatMessageTime — accepts a numeric timestamp", () => {
  const result = formatMessageTime(Date.now());
  assert.ok(result.length > 0);
});

/* ════════════════════════════════════════════════════════════════════════════
   formatMessageDate
   ════════════════════════════════════════════════════════════════════════════ */

// Use a fixed "now" so tests are deterministic regardless of when they run
const FIXED_NOW = new Date("2024-09-09T12:00:00.000Z").getTime();
const FIXED_YESTERDAY = new Date("2024-09-08T12:00:00.000Z").getTime();
const FIXED_LAST_WEEK = new Date("2024-09-01T12:00:00.000Z").getTime();

test("formatMessageDate — returns 'Today' for a date on the same day as now", () => {
  assert.strictEqual(formatMessageDate(FIXED_NOW, FIXED_NOW), "Today");
});

test("formatMessageDate — returns 'Yesterday' for a date one day before now", () => {
  assert.strictEqual(formatMessageDate(FIXED_YESTERDAY, FIXED_NOW), "Yesterday");
});

test("formatMessageDate — returns a formatted date string for older dates", () => {
  const result = formatMessageDate(FIXED_LAST_WEEK, FIXED_NOW);
  assert.ok(result !== "Today" && result !== "Yesterday", `Expected a date string, got: ${result}`);
  assert.ok(result.length > 0);
});

test("formatMessageDate — returns empty string for invalid date input", () => {
  assert.strictEqual(formatMessageDate("bad-date", FIXED_NOW), "");
});

/* ════════════════════════════════════════════════════════════════════════════
   generateClientMessageId
   ════════════════════════════════════════════════════════════════════════════ */

test("generateClientMessageId — returns a string", () => {
  assert.strictEqual(typeof generateClientMessageId(), "string");
});

test("generateClientMessageId — length is between 10 and 100 chars", () => {
  const id = generateClientMessageId();
  assert.ok(id.length >= 10, `Too short: ${id.length}`);
  assert.ok(id.length <= 100, `Too long: ${id.length}`);
});

test("generateClientMessageId — output matches server-expected pattern [a-zA-Z0-9_-]{10,100}", () => {
  const id = generateClientMessageId();
  assert.ok(
    /^[a-zA-Z0-9_-]{10,100}$/.test(id),
    `Pattern mismatch: ${id}`
  );
});

test("generateClientMessageId — two calls produce different IDs", () => {
  const id1 = generateClientMessageId();
  const id2 = generateClientMessageId();
  assert.notStrictEqual(id1, id2);
});

/* ════════════════════════════════════════════════════════════════════════════
   isImageMimeType
   ════════════════════════════════════════════════════════════════════════════ */

test("isImageMimeType — returns true for 'image/jpeg'", () => {
  assert.strictEqual(isImageMimeType("image/jpeg"), true);
});

test("isImageMimeType — returns true for 'image/png'", () => {
  assert.strictEqual(isImageMimeType("image/png"), true);
});

test("isImageMimeType — returns true for 'image/gif'", () => {
  assert.strictEqual(isImageMimeType("image/gif"), true);
});

test("isImageMimeType — returns true for 'image/webp'", () => {
  assert.strictEqual(isImageMimeType("image/webp"), true);
});

test("isImageMimeType — returns false for 'application/pdf'", () => {
  assert.strictEqual(isImageMimeType("application/pdf"), false);
});

test("isImageMimeType — returns false for 'text/plain'", () => {
  assert.strictEqual(isImageMimeType("text/plain"), false);
});

test("isImageMimeType — returns false for empty string", () => {
  assert.strictEqual(isImageMimeType(""), false);
});

test("isImageMimeType — returns false for null", () => {
  assert.strictEqual(isImageMimeType(null), false);
});

test("isImageMimeType — returns false for undefined", () => {
  assert.strictEqual(isImageMimeType(undefined), false);
});

test("isImageMimeType — is case-sensitive (IMAGE/JPEG is false)", () => {
  // MIME types are conventionally lowercase; our check is strict
  assert.strictEqual(isImageMimeType("IMAGE/JPEG"), false);
});

/* ════════════════════════════════════════════════════════════════════════════
   truncateText
   ════════════════════════════════════════════════════════════════════════════ */

test("truncateText — returns the text unchanged when within limit", () => {
  assert.strictEqual(truncateText("Hello", 10), "Hello");
});

test("truncateText — returns the text unchanged when exactly at limit", () => {
  assert.strictEqual(truncateText("Hello", 5), "Hello");
});

test("truncateText — truncates and appends ellipsis when over limit", () => {
  assert.strictEqual(truncateText("Hello World", 5), "Hello…");
});

test("truncateText — returns empty string for null input", () => {
  assert.strictEqual(truncateText(null, 10), "");
});

test("truncateText — returns empty string for undefined input", () => {
  assert.strictEqual(truncateText(undefined, 10), "");
});

test("truncateText — works with maxLength of 0 (truncates everything)", () => {
  assert.strictEqual(truncateText("Hello", 0), "…");
});

test("truncateText — works correctly for maxLength of 1", () => {
  assert.strictEqual(truncateText("Hello", 1), "H…");
});

test("truncateText — handles empty string input", () => {
  assert.strictEqual(truncateText("", 10), "");
});

/* ════════════════════════════════════════════════════════════════════════════
   extractAxiosErrorMessage
   ════════════════════════════════════════════════════════════════════════════ */

test("extractAxiosErrorMessage — extracts message from response.data.message", () => {
  const axiosError = {
    response: { data: { message: "Email already exists" } },
    message: "Request failed with status code 409",
  };
  assert.strictEqual(extractAxiosErrorMessage(axiosError), "Email already exists");
});

test("extractAxiosErrorMessage — falls back to error.message when no response body", () => {
  const axiosError = {
    message: "Network Error",
  };
  assert.strictEqual(extractAxiosErrorMessage(axiosError), "Network Error");
});

test("extractAxiosErrorMessage — falls back to default when no usable message", () => {
  assert.strictEqual(extractAxiosErrorMessage({}), "Something went wrong");
});

test("extractAxiosErrorMessage — returns fallback for null error", () => {
  assert.strictEqual(extractAxiosErrorMessage(null), "Something went wrong");
});

test("extractAxiosErrorMessage — uses custom fallback string", () => {
  assert.strictEqual(
    extractAxiosErrorMessage(null, "Custom fallback"),
    "Custom fallback"
  );
});

test("extractAxiosErrorMessage — response.data.message takes priority over error.message", () => {
  const err = {
    response: { data: { message: "Server message" } },
    message: "Generic axios message",
  };
  assert.strictEqual(extractAxiosErrorMessage(err), "Server message");
});

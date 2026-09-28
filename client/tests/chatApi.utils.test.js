/**
 * client/tests/chatApi.utils.test.js
 *
 * Unit tests for pure, non-network utility functions related to the chat API
 * layer — constants, error message extraction, response shape normalisation,
 * and API URL helpers.
 *
 * No network calls, no DOM, no Vite / import.meta required.
 * Runner: node --test tests/chatApi.utils.test.js
 */

import test from "node:test";
import assert from "node:assert/strict";

/* ─────────────────────────────────────────────────────────────────────────────
   Constants (replicated from apiClient.js and messageApi.js)
   ─────────────────────────────────────────────────────────────────────────── */

/** Must match AUTH_TOKEN_KEY exported from apiClient.js */
const AUTH_TOKEN_KEY = "talkative_access_token";

/** API route path prefixes */
const API_ROUTES = Object.freeze({
  AUTH:     "/auth",
  USERS:    "/users",
  CHATS:    "/chats",
  MESSAGES: "/messages",
});

/* ─────────────────────────────────────────────────────────────────────────────
   Pure helpers (replicated from the API layer)
   ─────────────────────────────────────────────────────────────────────────── */

/**
 * Extracts a human-readable error message from an Axios error.
 * Priority: response.data.message → error.message → fallback
 */
function extractApiError(error, fallback = "Request failed") {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

/**
 * Builds a query-string from a params object, omitting null/undefined values.
 */
function buildQueryString(params) {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== null && v !== undefined && v !== ""
  );

  if (entries.length === 0) return "";

  const qs = entries
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");

  return `?${qs}`;
}

/**
 * Normalises a paginated message response (messages are returned in reverse
 * chronological order by the API; this flips them to oldest-first for rendering).
 */
function normalizeMessagePage(data) {
  const messages = Array.isArray(data?.messages) ? [...data.messages].reverse() : [];
  const pagination = data?.pagination ?? { hasMore: false, nextCursor: null, limit: 30 };
  return { messages, pagination };
}

/**
 * Determines whether a chat is a direct (1-on-1) chat.
 */
function isDirectChat(chat) {
  return chat && chat.isGroupChat === false;
}

/**
 * Determines whether a chat is a group chat.
 */
function isGroupChat(chat) {
  return chat && chat.isGroupChat === true;
}

/**
 * Returns the display name for a chat from the perspective of a given user.
 * For direct chats the other participant's name is used.
 * For group chats the chatName is used.
 */
function getChatDisplayName(chat, currentUserId) {
  if (!chat) return "";

  if (isGroupChat(chat)) {
    return chat.chatName || "Unnamed Group";
  }

  if (!Array.isArray(chat.users)) return chat.chatName || "";

  const other = chat.users.find((u) => String(u._id || u) !== String(currentUserId));
  return other?.name || chat.chatName || "Unknown User";
}

/**
 * Checks whether a given userId is the group admin of a chat.
 */
function isGroupAdmin(chat, userId) {
  return (
    Boolean(chat?.groupAdmin) &&
    String(chat.groupAdmin._id || chat.groupAdmin) === String(userId)
  );
}

/**
 * Checks whether a userId is a member of a chat.
 */
function isChatMember(chat, userId) {
  return Array.isArray(chat?.users) &&
    chat.users.some((u) => String(u._id || u) === String(userId));
}

/* ════════════════════════════════════════════════════════════════════════════
   AUTH_TOKEN_KEY constant
   ════════════════════════════════════════════════════════════════════════════ */

test("AUTH_TOKEN_KEY — is a non-empty string", () => {
  assert.ok(typeof AUTH_TOKEN_KEY === "string" && AUTH_TOKEN_KEY.length > 0);
});

test("AUTH_TOKEN_KEY — has the expected value 'talkative_access_token'", () => {
  assert.strictEqual(AUTH_TOKEN_KEY, "talkative_access_token");
});

test("AUTH_TOKEN_KEY — does not contain spaces (safe for localStorage key)", () => {
  assert.ok(!/\s/.test(AUTH_TOKEN_KEY), `Key must have no whitespace: ${AUTH_TOKEN_KEY}`);
});

/* ════════════════════════════════════════════════════════════════════════════
   API_ROUTES constants
   ════════════════════════════════════════════════════════════════════════════ */

test("API_ROUTES.AUTH — is '/auth'", () => {
  assert.strictEqual(API_ROUTES.AUTH, "/auth");
});

test("API_ROUTES.CHATS — is '/chats'", () => {
  assert.strictEqual(API_ROUTES.CHATS, "/chats");
});

test("API_ROUTES.MESSAGES — is '/messages'", () => {
  assert.strictEqual(API_ROUTES.MESSAGES, "/messages");
});

test("API_ROUTES.USERS — is '/users'", () => {
  assert.strictEqual(API_ROUTES.USERS, "/users");
});

/* ════════════════════════════════════════════════════════════════════════════
   extractApiError
   ════════════════════════════════════════════════════════════════════════════ */

test("extractApiError — returns response.data.message when present", () => {
  const err = { response: { data: { message: "User not found" } }, message: "404" };
  assert.strictEqual(extractApiError(err), "User not found");
});

test("extractApiError — falls back to error.message when no response", () => {
  const err = { message: "Network Error" };
  assert.strictEqual(extractApiError(err), "Network Error");
});

test("extractApiError — returns default fallback for empty error object", () => {
  assert.strictEqual(extractApiError({}), "Request failed");
});

test("extractApiError — returns default fallback for null", () => {
  assert.strictEqual(extractApiError(null), "Request failed");
});

test("extractApiError — uses custom fallback string", () => {
  assert.strictEqual(extractApiError(null, "Custom error"), "Custom error");
});

test("extractApiError — response.data.message has highest priority", () => {
  const err = {
    response: { data: { message: "Server says: invalid token" } },
    message: "Request failed with status code 401",
  };
  assert.strictEqual(extractApiError(err), "Server says: invalid token");
});

test("extractApiError — handles error with response but no data", () => {
  const err = { response: {}, message: "Bad Request" };
  assert.strictEqual(extractApiError(err), "Bad Request");
});

test("extractApiError — handles error with response.data but no message field", () => {
  const err = { response: { data: { code: "ERR_001" } }, message: "Something failed" };
  assert.strictEqual(extractApiError(err), "Something failed");
});

/* ════════════════════════════════════════════════════════════════════════════
   buildQueryString
   ════════════════════════════════════════════════════════════════════════════ */

test("buildQueryString — returns empty string for empty params", () => {
  assert.strictEqual(buildQueryString({}), "");
});

test("buildQueryString — returns empty string when all params are null/undefined", () => {
  assert.strictEqual(buildQueryString({ cursor: null, limit: undefined }), "");
});

test("buildQueryString — builds correct query string with one param", () => {
  const qs = buildQueryString({ limit: 30 });
  assert.strictEqual(qs, "?limit=30");
});

test("buildQueryString — builds correct query string with multiple params", () => {
  const qs = buildQueryString({ limit: 20, cursor: "abc123" });
  assert.ok(qs.startsWith("?"), "Must start with ?");
  assert.ok(qs.includes("limit=20"), `Expected limit=20 in: ${qs}`);
  assert.ok(qs.includes("cursor=abc123"), `Expected cursor=abc123 in: ${qs}`);
});

test("buildQueryString — omits params with empty string values", () => {
  const qs = buildQueryString({ limit: 20, cursor: "" });
  assert.strictEqual(qs, "?limit=20");
});

test("buildQueryString — URL-encodes special characters in values", () => {
  const qs = buildQueryString({ q: "hello world" });
  assert.ok(qs.includes("hello%20world"), `Expected encoded space: ${qs}`);
});

/* ════════════════════════════════════════════════════════════════════════════
   normalizeMessagePage
   ════════════════════════════════════════════════════════════════════════════ */

const MSG_A = { _id: "a", content: "First",  createdAt: "2024-01-01T10:00:00Z" };
const MSG_B = { _id: "b", content: "Second", createdAt: "2024-01-01T10:01:00Z" };
const MSG_C = { _id: "c", content: "Third",  createdAt: "2024-01-01T10:02:00Z" };

test("normalizeMessagePage — reverses messages to oldest-first order", () => {
  // API returns newest-first: [C, B, A]
  const data = {
    messages: [MSG_C, MSG_B, MSG_A],
    pagination: { hasMore: false, nextCursor: null, limit: 30 },
  };
  const { messages } = normalizeMessagePage(data);
  assert.strictEqual(messages[0]._id, "a");
  assert.strictEqual(messages[1]._id, "b");
  assert.strictEqual(messages[2]._id, "c");
});

test("normalizeMessagePage — preserves pagination shape", () => {
  const pagination = { hasMore: true, nextCursor: "xyz", limit: 30 };
  const data = { messages: [MSG_A], pagination };
  const result = normalizeMessagePage(data);
  assert.deepStrictEqual(result.pagination, pagination);
});

test("normalizeMessagePage — returns empty messages array for undefined data", () => {
  const { messages } = normalizeMessagePage(undefined);
  assert.deepStrictEqual(messages, []);
});

test("normalizeMessagePage — returns default pagination for undefined data", () => {
  const { pagination } = normalizeMessagePage(undefined);
  assert.strictEqual(pagination.hasMore, false);
  assert.strictEqual(pagination.nextCursor, null);
});

test("normalizeMessagePage — returns empty array when messages is not an array", () => {
  const { messages } = normalizeMessagePage({ messages: null });
  assert.deepStrictEqual(messages, []);
});

test("normalizeMessagePage — does not mutate the original array", () => {
  const original = [MSG_C, MSG_B, MSG_A];
  normalizeMessagePage({ messages: original, pagination: {} });
  assert.strictEqual(original[0]._id, "c", "Original array must not be mutated");
});

/* ════════════════════════════════════════════════════════════════════════════
   isDirectChat / isGroupChat
   ════════════════════════════════════════════════════════════════════════════ */

test("isDirectChat — returns true for a chat with isGroupChat:false", () => {
  assert.strictEqual(isDirectChat({ isGroupChat: false }), true);
});

test("isDirectChat — returns false for a group chat", () => {
  assert.strictEqual(isDirectChat({ isGroupChat: true }), false);
});

test("isDirectChat — is falsy for null chat", () => {
  // function returns (null && ...) which is null — falsy, not strict false
  assert.ok(!isDirectChat(null));
});

test("isGroupChat — returns true for a chat with isGroupChat:true", () => {
  assert.strictEqual(isGroupChat({ isGroupChat: true }), true);
});

test("isGroupChat — returns false for a direct chat", () => {
  assert.strictEqual(isGroupChat({ isGroupChat: false }), false);
});

test("isGroupChat — is falsy for null chat", () => {
  // function returns (null && ...) which is null — falsy, not strict false
  assert.ok(!isGroupChat(null));
});

/* ════════════════════════════════════════════════════════════════════════════
   getChatDisplayName
   ════════════════════════════════════════════════════════════════════════════ */

const USER_A = { _id: "user1", name: "Alice" };
const USER_B = { _id: "user2", name: "Bob" };

test("getChatDisplayName — returns other user's name for a direct chat", () => {
  const chat = { isGroupChat: false, users: [USER_A, USER_B], chatName: "" };
  assert.strictEqual(getChatDisplayName(chat, "user1"), "Bob");
});

test("getChatDisplayName — returns chatName for a group chat", () => {
  const chat = { isGroupChat: true, chatName: "Dev Team", users: [USER_A, USER_B] };
  assert.strictEqual(getChatDisplayName(chat, "user1"), "Dev Team");
});

test("getChatDisplayName — returns 'Unnamed Group' when group has no name", () => {
  const chat = { isGroupChat: true, chatName: "", users: [USER_A, USER_B] };
  assert.strictEqual(getChatDisplayName(chat, "user1"), "Unnamed Group");
});

test("getChatDisplayName — returns empty string for null chat", () => {
  assert.strictEqual(getChatDisplayName(null, "user1"), "");
});

test("getChatDisplayName — returns 'Unknown User' when other user not found", () => {
  const chat = { isGroupChat: false, users: [USER_A], chatName: "" };
  // Only USER_A in chat, current user IS user1, so no "other" found
  assert.strictEqual(getChatDisplayName(chat, "user1"), "Unknown User");
});

/* ════════════════════════════════════════════════════════════════════════════
   isGroupAdmin
   ════════════════════════════════════════════════════════════════════════════ */

test("isGroupAdmin — returns true when userId matches groupAdmin._id", () => {
  const chat = { groupAdmin: { _id: "user1", name: "Alice" } };
  assert.strictEqual(isGroupAdmin(chat, "user1"), true);
});

test("isGroupAdmin — returns true when userId matches groupAdmin (plain string)", () => {
  const chat = { groupAdmin: "user1" };
  assert.strictEqual(isGroupAdmin(chat, "user1"), true);
});

test("isGroupAdmin — returns false when userId does not match groupAdmin", () => {
  const chat = { groupAdmin: "user1" };
  assert.strictEqual(isGroupAdmin(chat, "user2"), false);
});

test("isGroupAdmin — returns false when groupAdmin is null", () => {
  const chat = { groupAdmin: null };
  assert.strictEqual(isGroupAdmin(chat, "user1"), false);
});

test("isGroupAdmin — returns false for null chat", () => {
  assert.strictEqual(isGroupAdmin(null, "user1"), false);
});

/* ════════════════════════════════════════════════════════════════════════════
   isChatMember
   ════════════════════════════════════════════════════════════════════════════ */

test("isChatMember — returns true when user is in users array (object form)", () => {
  const chat = { users: [USER_A, USER_B] };
  assert.strictEqual(isChatMember(chat, "user1"), true);
});

test("isChatMember — returns true when user is in users array (plain string form)", () => {
  const chat = { users: ["user1", "user2"] };
  assert.strictEqual(isChatMember(chat, "user1"), true);
});

test("isChatMember — returns false when user is NOT in the chat", () => {
  const chat = { users: [USER_A] };
  assert.strictEqual(isChatMember(chat, "user2"), false);
});

test("isChatMember — returns false for null chat", () => {
  assert.strictEqual(isChatMember(null, "user1"), false);
});

test("isChatMember — returns false for empty users array", () => {
  const chat = { users: [] };
  assert.strictEqual(isChatMember(chat, "user1"), false);
});

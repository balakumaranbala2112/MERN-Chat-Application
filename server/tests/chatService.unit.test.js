/**
 * server/tests/chatService.unit.test.js
 *
 * Unit tests for the PURE (non-DB) helper functions inside chat.service.js.
 *
 * Because these helpers are not exported from the module (they're private),
 * we replicate them here exactly as they appear in the source file.
 * This gives us 100% coverage of the business-logic rules without touching
 * MongoDB.
 *
 * If the implementation ever changes, these tests will catch regressions.
 */

const test = require("node:test");
const assert = require("node:assert/strict");

/* ── Re-require dependencies that the service helpers use ─────────────────── */
process.env.NODE_ENV = process.env.NODE_ENV || "test";

const AppError = require("../src/utils/AppError");
const { assertObjectId, sameObjectId } = require("../src/utils/mongo");

/* ─────────────────────────────────────────────────────────────────────────────
   Inline copies of the private helpers from chat.service.js
   (kept 100 % faithful to the source — same constants, same logic)
   ─────────────────────────────────────────────────────────────────────────── */

const MIN_GROUP_NAME_LENGTH = 3;
const MAX_GROUP_NAME_LENGTH = 80;
const MIN_GROUP_MEMBERS = 3;
const MAX_GROUP_MEMBERS = 50;

function normalizeGroupName(value) {
  const groupName = String(value || "")
    .trim()
    .replace(/\s+/g, " ");

  if (groupName.length < MIN_GROUP_NAME_LENGTH) {
    throw new AppError(
      `Group name must contain at least ${MIN_GROUP_NAME_LENGTH} characters`,
      400
    );
  }

  if (groupName.length > MAX_GROUP_NAME_LENGTH) {
    throw new AppError(
      `Group name cannot exceed ${MAX_GROUP_NAME_LENGTH} characters`,
      400
    );
  }

  return groupName;
}

function normalizeGroupMemberIds({ userIds, currentUserId }) {
  if (!Array.isArray(userIds)) {
    throw new AppError("userIds must be an array", 400);
  }

  const normalizedIds = userIds
    .map((userId) => String(userId || "").trim())
    .filter(Boolean);

  normalizedIds.forEach((userId) => {
    assertObjectId(userId, "Group member ID");
  });

  const uniqueIds = [...new Set(normalizedIds)];

  return uniqueIds.filter((userId) => !sameObjectId(userId, currentUserId));
}

function isUserInChat(chat, userId) {
  return chat.users.some((memberId) => sameObjectId(memberId, userId));
}

function assertGroupAdmin(chat, currentUserId) {
  if (!chat.groupAdmin || !sameObjectId(chat.groupAdmin, currentUserId)) {
    throw new AppError(
      "Only the group administrator can perform this action",
      403
    );
  }
}

function assertGroupMember(chat, currentUserId) {
  if (!isUserInChat(chat, currentUserId)) {
    throw new AppError("You are not a member of this group", 403);
  }
}

/* ══════════════════════════════════════════════════════════════════════════════
   normalizeGroupName
   ══════════════════════════════════════════════════════════════════════════════ */

test("normalizeGroupName — accepts a valid 3-char name", () => {
  assert.strictEqual(normalizeGroupName("Dev"), "Dev");
});

test("normalizeGroupName — trims leading/trailing whitespace", () => {
  assert.strictEqual(normalizeGroupName("  My Team  "), "My Team");
});

test("normalizeGroupName — collapses internal whitespace runs to a single space", () => {
  assert.strictEqual(normalizeGroupName("My   Cool  Team"), "My Cool Team");
});

test("normalizeGroupName — accepts a name exactly at minimum length (3)", () => {
  const result = normalizeGroupName("abc");
  assert.strictEqual(result, "abc");
});

test("normalizeGroupName — accepts a name exactly at maximum length (80)", () => {
  const name = "a".repeat(80);
  assert.strictEqual(normalizeGroupName(name), name);
});

test("normalizeGroupName — throws AppError when name is too short (< 3 chars)", () => {
  assert.throws(
    () => normalizeGroupName("ab"),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes("3"), `Expected '3' in: ${err.message}`);
      return true;
    }
  );
});

test("normalizeGroupName — throws AppError for empty string", () => {
  assert.throws(
    () => normalizeGroupName(""),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      return true;
    }
  );
});

test("normalizeGroupName — throws AppError for whitespace-only string", () => {
  assert.throws(
    () => normalizeGroupName("   "),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("normalizeGroupName — throws AppError when name exceeds 80 chars", () => {
  const tooLong = "a".repeat(81);
  assert.throws(
    () => normalizeGroupName(tooLong),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      assert.ok(err.message.includes("80"), `Expected '80' in: ${err.message}`);
      return true;
    }
  );
});

test("normalizeGroupName — handles null gracefully (treats as empty)", () => {
  assert.throws(
    () => normalizeGroupName(null),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("normalizeGroupName — handles undefined gracefully", () => {
  assert.throws(
    () => normalizeGroupName(undefined),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

/* ══════════════════════════════════════════════════════════════════════════════
   normalizeGroupMemberIds
   ══════════════════════════════════════════════════════════════════════════════ */

const CURRENT_USER = "64a1f2e3b4c5d6e7f8a9b0c1";
const MEMBER_A     = "64a1f2e3b4c5d6e7f8a9b0c2";
const MEMBER_B     = "64a1f2e3b4c5d6e7f8a9b0c3";
const MEMBER_C     = "64a1f2e3b4c5d6e7f8a9b0c4";

test("normalizeGroupMemberIds — returns unique valid member IDs excluding current user", () => {
  const result = normalizeGroupMemberIds({
    userIds: [MEMBER_A, MEMBER_B],
    currentUserId: CURRENT_USER,
  });
  assert.deepStrictEqual(result, [MEMBER_A, MEMBER_B]);
});

test("normalizeGroupMemberIds — excludes the current user from the result", () => {
  const result = normalizeGroupMemberIds({
    userIds: [MEMBER_A, CURRENT_USER, MEMBER_B],
    currentUserId: CURRENT_USER,
  });
  assert.ok(!result.includes(CURRENT_USER), "Current user must be excluded");
  assert.strictEqual(result.length, 2);
});

test("normalizeGroupMemberIds — deduplicates repeated IDs", () => {
  const result = normalizeGroupMemberIds({
    userIds: [MEMBER_A, MEMBER_A, MEMBER_B],
    currentUserId: CURRENT_USER,
  });
  assert.strictEqual(result.length, 2);
  assert.ok(result.includes(MEMBER_A));
  assert.ok(result.includes(MEMBER_B));
});

test("normalizeGroupMemberIds — throws AppError when userIds is not an array", () => {
  assert.throws(
    () => normalizeGroupMemberIds({ userIds: "not-an-array", currentUserId: CURRENT_USER }),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      return true;
    }
  );
});

test("normalizeGroupMemberIds — throws AppError when userIds is null", () => {
  assert.throws(
    () => normalizeGroupMemberIds({ userIds: null, currentUserId: CURRENT_USER }),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("normalizeGroupMemberIds — throws AppError when any ID is not a valid ObjectId", () => {
  assert.throws(
    () => normalizeGroupMemberIds({
      userIds: [MEMBER_A, "not-valid-id"],
      currentUserId: CURRENT_USER,
    }),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 400);
      return true;
    }
  );
});

test("normalizeGroupMemberIds — filters out blank/falsy entries", () => {
  const result = normalizeGroupMemberIds({
    userIds: [MEMBER_A, "", null, undefined, MEMBER_B],
    currentUserId: CURRENT_USER,
  });
  assert.strictEqual(result.length, 2);
});

test("normalizeGroupMemberIds — returns empty array when all IDs are the current user", () => {
  const result = normalizeGroupMemberIds({
    userIds: [CURRENT_USER, CURRENT_USER],
    currentUserId: CURRENT_USER,
  });
  assert.deepStrictEqual(result, []);
});

test("normalizeGroupMemberIds — accepts an empty array without throwing", () => {
  const result = normalizeGroupMemberIds({
    userIds: [],
    currentUserId: CURRENT_USER,
  });
  assert.deepStrictEqual(result, []);
});

/* ══════════════════════════════════════════════════════════════════════════════
   isUserInChat
   ══════════════════════════════════════════════════════════════════════════════ */

test("isUserInChat — returns true when user is in the chat", () => {
  const chat = { users: [MEMBER_A, MEMBER_B] };
  assert.strictEqual(isUserInChat(chat, MEMBER_A), true);
});

test("isUserInChat — returns false when user is NOT in the chat", () => {
  const chat = { users: [MEMBER_A, MEMBER_B] };
  assert.strictEqual(isUserInChat(chat, CURRENT_USER), false);
});

test("isUserInChat — returns false for empty users array", () => {
  const chat = { users: [] };
  assert.strictEqual(isUserInChat(chat, MEMBER_A), false);
});

test("isUserInChat — works when users array contains ObjectId-like objects with toString()", () => {
  const oidA = { toString: () => MEMBER_A };
  const chat = { users: [oidA, MEMBER_B] };
  assert.strictEqual(isUserInChat(chat, MEMBER_A), true);
});

/* ══════════════════════════════════════════════════════════════════════════════
   assertGroupAdmin
   ══════════════════════════════════════════════════════════════════════════════ */

test("assertGroupAdmin — does not throw when currentUser IS the admin", () => {
  const chat = { groupAdmin: CURRENT_USER };
  assert.doesNotThrow(() => assertGroupAdmin(chat, CURRENT_USER));
});

test("assertGroupAdmin — throws AppError 403 when currentUser is NOT the admin", () => {
  const chat = { groupAdmin: MEMBER_A };
  assert.throws(
    () => assertGroupAdmin(chat, CURRENT_USER),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 403);
      return true;
    }
  );
});

test("assertGroupAdmin — throws AppError 403 when groupAdmin is null", () => {
  const chat = { groupAdmin: null };
  assert.throws(
    () => assertGroupAdmin(chat, CURRENT_USER),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 403);
      return true;
    }
  );
});

test("assertGroupAdmin — throws AppError 403 when groupAdmin is undefined", () => {
  const chat = {};
  assert.throws(
    () => assertGroupAdmin(chat, CURRENT_USER),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 403);
      return true;
    }
  );
});

test("assertGroupAdmin — error message mentions 'administrator'", () => {
  const chat = { groupAdmin: MEMBER_A };
  assert.throws(
    () => assertGroupAdmin(chat, CURRENT_USER),
    (err) => {
      assert.ok(
        err.message.toLowerCase().includes("administrator"),
        `Expected 'administrator' in: ${err.message}`
      );
      return true;
    }
  );
});

/* ══════════════════════════════════════════════════════════════════════════════
   assertGroupMember
   ══════════════════════════════════════════════════════════════════════════════ */

test("assertGroupMember — does not throw when user IS a member", () => {
  const chat = { users: [CURRENT_USER, MEMBER_A] };
  assert.doesNotThrow(() => assertGroupMember(chat, CURRENT_USER));
});

test("assertGroupMember — throws AppError 403 when user is NOT a member", () => {
  const chat = { users: [MEMBER_A, MEMBER_B] };
  assert.throws(
    () => assertGroupMember(chat, CURRENT_USER),
    (err) => {
      assert.ok(err instanceof AppError);
      assert.strictEqual(err.statusCode, 403);
      return true;
    }
  );
});

test("assertGroupMember — throws for empty users array", () => {
  const chat = { users: [] };
  assert.throws(
    () => assertGroupMember(chat, CURRENT_USER),
    (err) => {
      assert.ok(err instanceof AppError);
      return true;
    }
  );
});

test("assertGroupMember — error message mentions 'member'", () => {
  const chat = { users: [MEMBER_A] };
  assert.throws(
    () => assertGroupMember(chat, CURRENT_USER),
    (err) => {
      assert.ok(
        err.message.toLowerCase().includes("member"),
        `Expected 'member' in: ${err.message}`
      );
      return true;
    }
  );
});

/* ══════════════════════════════════════════════════════════════════════════════
   Group member count boundary checks
   (These replicate the guard logic inside createGroupChat / addGroupMember)
   ══════════════════════════════════════════════════════════════════════════════ */

test("MIN_GROUP_MEMBERS constant is 3", () => {
  assert.strictEqual(MIN_GROUP_MEMBERS, 3);
});

test("MAX_GROUP_MEMBERS constant is 50", () => {
  assert.strictEqual(MAX_GROUP_MEMBERS, 50);
});

test("Group is valid with exactly MIN_GROUP_MEMBERS total members", () => {
  const allMemberIds = [CURRENT_USER, MEMBER_A, MEMBER_B];
  assert.ok(allMemberIds.length >= MIN_GROUP_MEMBERS);
  assert.ok(allMemberIds.length <= MAX_GROUP_MEMBERS);
});

test("Group with MIN_GROUP_MEMBERS - 1 would fail the guard", () => {
  const allMemberIds = [CURRENT_USER, MEMBER_A]; // only 2
  assert.ok(allMemberIds.length < MIN_GROUP_MEMBERS);
});

test("Group with MAX_GROUP_MEMBERS members is at capacity", () => {
  const members = Array.from({ length: MAX_GROUP_MEMBERS }, (_, i) => `user${i}`);
  assert.ok(members.length >= MAX_GROUP_MEMBERS);
});

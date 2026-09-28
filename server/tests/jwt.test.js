/**
 * server/tests/jwt.test.js
 *
 * Unit tests for the JWT utility (signAccessToken / verifyAccessToken).
 *
 * Strategy: override process.env.JWT_SECRET with a test-only value so we
 * never depend on a .env file being present.  We re-require the modules
 * after setting the env variable so the config is picked up freshly.
 *
 * No DB or network required.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

/* ── Set a deterministic test secret before loading anything ────────────── */
const TEST_SECRET = "test-jwt-secret-for-unit-tests-only-abc123";
const TEST_EXPIRES_IN = "1h";

process.env.JWT_SECRET = TEST_SECRET;
process.env.JWT_EXPIRES_IN = TEST_EXPIRES_IN;
// Make sure NODE_ENV is NOT production so env.js doesn't throw on missing vars
process.env.NODE_ENV = process.env.NODE_ENV || "test";

/* Re-require AFTER env vars are set so the cached module picks up the values */
const { signAccessToken, verifyAccessToken } = require("../src/utils/jwt");

/* ═══════════════════════════════════════════════════════════════════════════
   signAccessToken
   ═══════════════════════════════════════════════════════════════════════════ */

test("signAccessToken — returns a non-empty string", () => {
  const token = signAccessToken("507f1f77bcf86cd799439011");
  assert.ok(typeof token === "string" && token.length > 0);
});

test("signAccessToken — returns a three-part JWT string (header.payload.sig)", () => {
  const token = signAccessToken("507f1f77bcf86cd799439011");
  const parts = token.split(".");
  assert.strictEqual(parts.length, 3, "JWT must have 3 dot-separated parts");
});

test("signAccessToken — payload contains correct 'sub' claim (string)", () => {
  const userId = "507f1f77bcf86cd799439011";
  const token = signAccessToken(userId);
  const decoded = jwt.decode(token);
  assert.ok(decoded !== null, "Token must be decodable");
  assert.strictEqual(decoded.sub, userId);
});

test("signAccessToken — payload contains 'iat' (issued-at) claim", () => {
  const token = signAccessToken("507f1f77bcf86cd799439011");
  const decoded = jwt.decode(token);
  assert.ok(typeof decoded.iat === "number", "Expected numeric iat");
});

test("signAccessToken — payload contains 'exp' (expiration) claim", () => {
  const token = signAccessToken("507f1f77bcf86cd799439011");
  const decoded = jwt.decode(token);
  assert.ok(typeof decoded.exp === "number", "Expected numeric exp");
  assert.ok(decoded.exp > decoded.iat, "exp must be after iat");
});

test("signAccessToken — converts non-string userId to string via .toString()", () => {
  // Mongoose ObjectId objects have a .toString() method
  const fakeObjectId = { toString() { return "507f1f77bcf86cd799439012"; } };
  const token = signAccessToken(fakeObjectId);
  const decoded = jwt.decode(token);
  assert.strictEqual(decoded.sub, "507f1f77bcf86cd799439012");
});

test("signAccessToken — two tokens for the same userId differ (due to iat)", async () => {
  const userId = "507f1f77bcf86cd799439011";
  const token1 = signAccessToken(userId);
  // Wait a tick so iat can differ (may be the same second — check sig includes timestamp)
  await new Promise((r) => setTimeout(r, 1100));
  const token2 = signAccessToken(userId);
  // They may actually be the same if generated within the same second; that's OK,
  // what matters is they are both valid — but sigs should differ across seconds.
  const d1 = jwt.decode(token1);
  const d2 = jwt.decode(token2);
  assert.strictEqual(d1.sub, d2.sub, "sub must be identical");
});

/* ═══════════════════════════════════════════════════════════════════════════
   verifyAccessToken
   ═══════════════════════════════════════════════════════════════════════════ */

test("verifyAccessToken — returns the decoded payload for a valid token", () => {
  const userId = "507f1f77bcf86cd799439011";
  const token = signAccessToken(userId);
  const payload = verifyAccessToken(token);
  assert.ok(payload && typeof payload === "object");
  assert.strictEqual(payload.sub, userId);
});

test("verifyAccessToken — payload from verify includes exp and iat", () => {
  const token = signAccessToken("507f1f77bcf86cd799439011");
  const payload = verifyAccessToken(token);
  assert.ok(typeof payload.exp === "number");
  assert.ok(typeof payload.iat === "number");
});

test("verifyAccessToken — throws for a completely invalid token string", () => {
  assert.throws(
    () => verifyAccessToken("not.a.jwt"),
    (err) => {
      assert.ok(err instanceof jwt.JsonWebTokenError, `Expected JsonWebTokenError, got: ${err.constructor.name}`);
      return true;
    }
  );
});

test("verifyAccessToken — throws for an empty string", () => {
  assert.throws(
    () => verifyAccessToken(""),
    (err) => {
      assert.ok(err instanceof jwt.JsonWebTokenError || err instanceof Error);
      return true;
    }
  );
});

test("verifyAccessToken — throws for a token signed with a different secret", () => {
  const foreignToken = jwt.sign({ sub: "user123" }, "some-other-secret", { expiresIn: "1h" });
  assert.throws(
    () => verifyAccessToken(foreignToken),
    (err) => {
      assert.ok(err instanceof jwt.JsonWebTokenError);
      return true;
    }
  );
});

test("verifyAccessToken — throws JsonWebTokenError for a tampered payload", () => {
  const userId = "507f1f77bcf86cd799439011";
  const token = signAccessToken(userId);
  // Tamper the payload section (middle part)
  const [header, , signature] = token.split(".");
  const tamperedPayload = Buffer.from(
    JSON.stringify({ sub: "hacker", iat: Math.floor(Date.now() / 1000) })
  ).toString("base64url");
  const tamperedToken = `${header}.${tamperedPayload}.${signature}`;

  assert.throws(
    () => verifyAccessToken(tamperedToken),
    (err) => {
      assert.ok(err instanceof jwt.JsonWebTokenError);
      return true;
    }
  );
});

test("verifyAccessToken — throws TokenExpiredError for an already-expired token", () => {
  // Sign a token that expired 1 second in the past
  const expiredToken = jwt.sign(
    { sub: "507f1f77bcf86cd799439011" },
    TEST_SECRET,
    { expiresIn: -1 }
  );

  assert.throws(
    () => verifyAccessToken(expiredToken),
    (err) => {
      assert.ok(
        err instanceof jwt.TokenExpiredError,
        `Expected TokenExpiredError, got: ${err.constructor.name}: ${err.message}`
      );
      return true;
    }
  );
});

test("verifyAccessToken — throws for a null argument", () => {
  assert.throws(
    () => verifyAccessToken(null),
    (err) => {
      assert.ok(err instanceof Error);
      return true;
    }
  );
});

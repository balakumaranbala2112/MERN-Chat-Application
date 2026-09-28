/**
 * load-tests/scripts/api.js
 * ─────────────────────────────────────────────────────────────────
 * PURPOSE
 *   REST API load test.
 *   Tests safe, read-heavy authenticated endpoints under increasing
 *   concurrent load.
 *
 * WHAT IT TESTS
 *   GET /api/health              → health check (no auth required)
 *   GET /api/auth/me             → authenticated user profile
 *   GET /api/chats               → list user's chats
 *   GET /api/messages/:chatId    → message history (paginated)
 *   GET /api/users?search=...    → user search
 *
 * WHAT IT DOES NOT TEST
 *   - Chat creation (write operation — separate test)
 *   - Message sending via REST (Socket.IO is the preferred path)
 *   - Attachment upload (Cloudinary dependency — not safe to spam)
 *
 * HOW TO RUN
 *
 *   Basic run (10 VUs, 2 min):
 *   k6 run load-tests/scripts/api.js
 *
 *   Save JSON results:
 *   k6 run --out json=load-tests/results/api.json load-tests/scripts/api.js
 *
 *   Override VU count / duration:
 *   k6 run -e VU_COUNT=50 -e TEST_DURATION=3m load-tests/scripts/api.js
 *
 * ENVIRONMENT VARIABLES
 *   BASE_URL         (required) — API base URL including /api
 *   TEST_EMAIL       (required) — dedicated test account email
 *   TEST_PASSWORD    (required) — dedicated test account password
 *   TEST_CHAT_ID     (optional) — a specific chat ID to test message listing
 *                                  if not set, the script uses the first chat
 *                                  returned by GET /api/chats
 *   VU_COUNT         (optional, default: 10)
 *   TEST_DURATION    (optional, default: 2m)
 * ─────────────────────────────────────────────────────────────────
 */

import http from "k6/http";
import { check, sleep, group } from "k6";
import {
  requireEnv,
  getEnv,
  acquireToken,
  jsonParams,
  parseBody,
  thinkTime,
} from "../utils/helpers.js";

// ---------------------------------------------------------------------------
// Dynamic options (can be overridden via -e flags)
// ---------------------------------------------------------------------------
const VU_COUNT = parseInt(getEnv("VU_COUNT", "10"), 10);
const TEST_DURATION = getEnv("TEST_DURATION", "2m");

export const options = {
  vus: VU_COUNT,
  duration: TEST_DURATION,

  thresholds: {
    //
    // ── LOAD TEST ACCEPTANCE THRESHOLDS ──────────────────────────────
    // These are test-defined acceptance criteria for this load level.
    // They are NOT production SLA requirements unless separately defined.
    //
    // Adjust these thresholds based on actual measured baselines.
    //

    // Overall request failure rate must stay below 1%
    http_req_failed: ["rate<0.01"],

    // p95 of all requests must stay under 2000ms
    // (Note: Render free-tier has higher baseline latency than dedicated servers)
    http_req_duration: ["p(50)<1000", "p(95)<2000", "p(99)<4000"],

    // Specific endpoint latency budgets
    "http_req_duration{endpoint:health}": ["p(95)<500"],
    "http_req_duration{endpoint:getme}": ["p(95)<2000"],
    "http_req_duration{endpoint:list_chats}": ["p(95)<2000"],
    "http_req_duration{endpoint:list_messages}": ["p(95)<2500"],
    "http_req_duration{endpoint:search_users}": ["p(95)<2000"],

    // Check pass rates
    "checks{group:health}": ["rate>0.99"],
    "checks{group:authenticated}": ["rate>0.95"],
  },
};

// ---------------------------------------------------------------------------
// setup() — runs once before VUs start, acquires shared auth token
// ---------------------------------------------------------------------------
export function setup() {
  const BASE_URL = requireEnv("BASE_URL");
  const OVERRIDE_CHAT_ID = getEnv("TEST_CHAT_ID", "");

  // Support pre-supplied token to bypass auth rate limiter
  const PRE_TOKEN = getEnv("TEST_USER_TOKEN", "");

  console.log("=".repeat(60));
  console.log(`[setup] Acquiring auth token for test account...`);
  console.log(`[setup] Target: ${BASE_URL}`);

  let token = PRE_TOKEN;

  if (token) {
    console.log("[setup] Using pre-supplied TEST_USER_TOKEN.");
  } else {
    const TEST_EMAIL = requireEnv("TEST_EMAIL");
    const TEST_PASSWORD = requireEnv("TEST_PASSWORD");
    token = acquireToken(BASE_URL, TEST_EMAIL, TEST_PASSWORD);
  }

  if (!token) {
    throw new Error(
      "[setup] FAILED to acquire auth token. " +
        "Check TEST_EMAIL / TEST_PASSWORD env vars, or supply TEST_USER_TOKEN directly. " +
        "The auth endpoint may be rate-limited (30 req/15min). Wait 15 minutes and retry. " +
        "Aborting load test."
    );
  }

  console.log("[setup] Token acquired successfully.");

  // Discover a chat ID for message listing tests
  let chatId = OVERRIDE_CHAT_ID;
  if (!chatId) {
    console.log("[setup] TEST_CHAT_ID not set. Discovering from /api/chats...");
    const chatsRes = http.get(`${BASE_URL}/chats`, jsonParams(token));
    const body = parseBody(chatsRes);
    if (chatsRes.status === 200 && Array.isArray(body?.chats) && body.chats.length > 0) {
      chatId = String(body.chats[0]._id || "");
      console.log(`[setup] Using first available chat: ${chatId}`);
    } else if (chatsRes.status === 200 && Array.isArray(body) && body.length > 0) {
      // Handle flat array response
      chatId = String(body[0]._id || "");
      console.log(`[setup] Using first available chat (flat array): ${chatId}`);
    } else {
      console.warn(
        "[setup] No chats found for test account. " +
          "Message listing test will be skipped. " +
          `Chat response status: ${chatsRes.status}`
      );
    }
  }

  console.log("=".repeat(60));

  return { token, chatId, BASE_URL };
}

// ---------------------------------------------------------------------------
// Default function — executed once per VU iteration
// ---------------------------------------------------------------------------
export default function (data) {
  const { token, chatId, BASE_URL } = data;

  if (!token) {
    console.error("No token available — skipping iteration.");
    sleep(2);
    return;
  }

  const authHeaders = jsonParams(token);

  // ── Group 1: Health check (no auth, fast path) ────────────────────
  group("health", () => {
    const res = http.get(`${BASE_URL}/health`, {
      tags: { endpoint: "health" },
    });

    check(
      res,
      {
        "health: status 200 or 503": (r) =>
          r.status === 200 || r.status === 503,
        "health: has success field": (r) =>
          parseBody(r)?.success !== undefined,
      },
      { group: "health" }
    );
  });

  thinkTime(200, 500);

  // ── Group 2: Authenticated endpoints ─────────────────────────────
  group("authenticated", () => {
    // 2a: GET /api/auth/me
    const meRes = http.get(`${BASE_URL}/auth/me`, {
      ...authHeaders,
      tags: { endpoint: "getme" },
    });

    check(
      meRes,
      {
        "getme: status 200": (r) => r.status === 200,
        "getme: has user._id": (r) =>
          typeof parseBody(r)?.user?._id === "string",
      },
      { group: "authenticated" }
    );

    thinkTime(300, 800);

    // 2b: GET /api/chats
    const chatsRes = http.get(`${BASE_URL}/chats`, {
      ...authHeaders,
      tags: { endpoint: "list_chats" },
    });

    check(
      chatsRes,
      {
        "list_chats: status 200": (r) => r.status === 200,
        "list_chats: success true": (r) =>
          parseBody(r)?.success === true,
      },
      { group: "authenticated" }
    );

    thinkTime(300, 1000);

    // 2c: GET /api/messages/:chatId (only if we have a chatId)
    if (chatId) {
      const msgsRes = http.get(`${BASE_URL}/messages/${chatId}`, {
        ...authHeaders,
        tags: { endpoint: "list_messages" },
      });

      check(
        msgsRes,
        {
          "list_messages: status 200": (r) => r.status === 200,
          "list_messages: success true": (r) =>
            parseBody(r)?.success === true,
          "list_messages: has messages array": (r) => {
            const body = parseBody(r);
            return Array.isArray(body?.messages);
          },
          "list_messages: has pagination": (r) => {
            const body = parseBody(r);
            return body?.pagination !== undefined;
          },
        },
        { group: "authenticated" }
      );

      thinkTime(400, 1200);
    }

    // 2d: GET /api/users?search=test (user search)
    const searchRes = http.get(`${BASE_URL}/users?search=test`, {
      ...authHeaders,
      tags: { endpoint: "search_users" },
    });

    check(
      searchRes,
      {
        "search_users: status 200": (r) => r.status === 200,
        "search_users: success true": (r) =>
          parseBody(r)?.success === true,
      },
      { group: "authenticated" }
    );
  });

  // Realistic pacing between full iterations
  thinkTime(1000, 3000);
}

// ---------------------------------------------------------------------------
// teardown() — runs once after all VUs finish
// ---------------------------------------------------------------------------
export function teardown(data) {
  console.log("=".repeat(60));
  console.log("[teardown] REST API load test complete.");
  console.log(`[teardown] VUs tested: ${VU_COUNT}`);
  console.log(`[teardown] Duration: ${TEST_DURATION}`);
  console.log(
    `[teardown] Chat ID used for message tests: ${data.chatId || "N/A (no chats found)"}`
  );
  console.log(
    "NOTE: Check k6 summary above for actual measured latency and error rates."
  );
  console.log("=".repeat(60));
}

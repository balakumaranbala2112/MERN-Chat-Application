/**
 * load-tests/scenarios/full-chat.js
 * ─────────────────────────────────────────────────────────────────
 * PURPOSE
 *   Staged load test simulating a realistic Talkative user session.
 *
 *   A virtual user (VU) simulates:
 *     1. Login → obtain JWT
 *     2. Fetch chat list
 *     3. Fetch message history for a chat
 *     4. Establish WebSocket connection (Socket.IO protocol)
 *     5. Authenticate the socket connection
 *     6. Remain connected with heartbeat pings
 *     7. Optionally send one test message (disabled by default)
 *     8. Disconnect cleanly
 *
 * STAGED LOAD PROGRESSION
 *   The test uses k6 stages to ramp up load gradually.
 *   Each stage ramps to a target VU count and holds for a duration.
 *
 *   Adjust MAX_VUS and TEST_STAGE in environment variables to control
 *   how far the test progresses.
 *
 *   DEFAULT CONSERVATIVE PROGRESSION:
 *     Stage 1:  10 VUs for 2 minutes
 *     Stage 2:  25 VUs for 2 minutes
 *     Stage 3:  50 VUs for 3 minutes
 *     Stage 4:  Ramp down to 0
 *
 *   Each stage is defined below. To test higher loads, increase
 *   MAX_VUS or uncomment additional stages. ALWAYS evaluate error
 *   rate and latency BEFORE proceeding to higher stages.
 *
 * MESSAGE SAFETY
 *   By default, ENABLE_WRITE_OPS is false.
 *   No messages are sent. Only read operations are performed.
 *   To enable test message sending, set:
 *     $env:ENABLE_WRITE_OPS="true"
 *     $env:TEST_CHAT_ID="<your-test-chat-id>"
 *
 *   Test messages are prefixed with "[LOAD-TEST]" to identify them.
 *   They are NOT automatically cleaned up. Clean manually after testing.
 *
 * HOW TO RUN
 *
 *   Conservative staged test (default):
 *   $env:BASE_URL="https://talkative-server-vdbm.onrender.com/api"
 *   $env:SOCKET_URL="https://talkative-server-vdbm.onrender.com"
 *   $env:TEST_EMAIL="your-test-account@example.com"
 *   $env:TEST_PASSWORD="your-test-password"
 *   k6 run load-tests/scenarios/full-chat.js
 *
 *   Save results:
 *   k6 run --out json=load-tests/results/full-chat.json load-tests/scenarios/full-chat.js
 *
 *   Enable write operations with specific chat:
 *   k6 run -e ENABLE_WRITE_OPS=true -e TEST_CHAT_ID=<chatId> load-tests/scenarios/full-chat.js
 *
 * STOP CONDITIONS
 *   The test should be MANUALLY stopped if:
 *     - HTTP error rate exceeds 1%
 *     - p95 latency exceeds 5 seconds
 *     - Socket authentication failures appear
 *     - The server returns repeated 5xx errors
 *     - You observe abnormal behavior in Render/Atlas dashboards
 *
 * ENVIRONMENT VARIABLES
 *   BASE_URL          (required) — API base URL including /api
 *   SOCKET_URL        (required) — Socket.IO server URL (no /api)
 *   TEST_EMAIL        (required) — test account email
 *   TEST_PASSWORD     (required) — test account password
 *   TEST_CHAT_ID      (optional) — specific chat for message ops
 *   ENABLE_WRITE_OPS  (optional, default: false) — send test messages
 * ─────────────────────────────────────────────────────────────────
 */

import http from "k6/http";
import ws from "k6/ws";
import { check, sleep, group } from "k6";
import { Trend, Counter, Rate } from "k6/metrics";
import {
  requireEnv,
  getEnv,
  acquireToken,
  jsonParams,
  postJSON,
  parseBody,
  thinkTime,
  randomClientMessageId,
} from "../utils/helpers.js";

// ---------------------------------------------------------------------------
// Custom metrics
// ---------------------------------------------------------------------------
const restLoginDuration = new Trend("rest_login_duration_ms", true);
const restChatListDuration = new Trend("rest_chat_list_duration_ms", true);
const restMsgListDuration = new Trend("rest_msg_list_duration_ms", true);
const socketConnectDuration = new Trend("socket_connect_duration_ms", true);
const socketReadyDuration = new Trend("socket_ready_duration_ms", true);
const socketAuthFailures = new Counter("socket_auth_failures_total");
const restErrorRate = new Rate("rest_error_rate");
const socketErrorRate = new Rate("socket_error_rate");

// ---------------------------------------------------------------------------
// k6 staged options
// ─────────────────────────────────────────────────────────────────────────
// CONSERVATIVE DEFAULT PROGRESSION:
//   Stage 1:  ramp to 10 VUs in 30s, hold 2m
//   Stage 2:  ramp to 25 VUs in 30s, hold 2m
//   Stage 3:  ramp to 50 VUs in 30s, hold 3m
//   Stage 4:  ramp down to 0 in 30s
//
// To extend to 100 VUs: add Stage 5 after evaluating Stage 3 results.
// ─────────────────────────────────────────────────────────────────────────
export const options = {
  stages: [
    // Stage 1: Warm-up
    { duration: "30s", target: 10 },
    { duration: "2m", target: 10 },

    // Stage 2: Moderate
    { duration: "30s", target: 25 },
    { duration: "2m", target: 25 },

    // Stage 3: Significant load
    { duration: "30s", target: 50 },
    { duration: "3m", target: 50 },

    // Stage 4: Ramp down
    { duration: "30s", target: 0 },
  ],

  thresholds: {
    //
    // ── LOAD TEST ACCEPTANCE THRESHOLDS ──────────────────────────────
    // These are test-defined criteria for this staged scenario.
    // Adjust based on actual measured baseline from health.js and api.js
    //

    // REST API error rate < 1%
    rest_error_rate: ["rate<0.01"],

    // Socket failures — allow at most 2% across all VUs
    socket_error_rate: ["rate<0.02"],

    // No socket auth failures (these indicate credential problems, not load)
    socket_auth_failures_total: ["count==0"],

    // REST latency across entire test
    http_req_duration: ["p(50)<1000", "p(95)<3000", "p(99)<6000"],
    http_req_failed: ["rate<0.01"],

    // Socket connection establishment
    socket_connect_duration_ms: ["p(95)<5000"],

    // Time from socket connect to connection:ready event
    socket_ready_duration_ms: ["p(95)<8000"],
  },
};

// ---------------------------------------------------------------------------
// Engine.IO / Socket.IO framing constants
// ---------------------------------------------------------------------------
const EIO_OPEN = "0";
const EIO_PING = "2";
const EIO_MESSAGE = "4";
const SIO_CONNECT = "0";
const SIO_DISCONNECT = "1";
const SIO_EVENT = "2";
const SIO_ERROR = "4";

function sioEmit(eventName, payload) {
  return `${EIO_MESSAGE}${SIO_EVENT}${JSON.stringify([eventName, payload])}`;
}

// ---------------------------------------------------------------------------
// setup() — acquire shared token once before VUs start
// ---------------------------------------------------------------------------
export function setup() {
  const BASE_URL = requireEnv("BASE_URL");
  const SOCKET_URL = requireEnv("SOCKET_URL");
  const PRE_TOKEN = getEnv("TEST_USER_TOKEN", "");
  const OVERRIDE_CHAT_ID = getEnv("TEST_CHAT_ID", "");
  const ENABLE_WRITE_OPS = getEnv("ENABLE_WRITE_OPS", "false") === "true";

  console.log("=".repeat(60));
  console.log("[full-chat/setup] Initializing staged load test...");
  console.log(`[full-chat/setup] Target: ${BASE_URL}`);
  console.log(
    `[full-chat/setup] Write operations: ${ENABLE_WRITE_OPS ? "ENABLED" : "DISABLED (read-only)"}`
  );

  let token = PRE_TOKEN;
  if (token) {
    console.log("[full-chat/setup] Using pre-supplied TEST_USER_TOKEN.");
  } else {
    const TEST_EMAIL = requireEnv("TEST_EMAIL");
    const TEST_PASSWORD = requireEnv("TEST_PASSWORD");
    token = acquireToken(BASE_URL, TEST_EMAIL, TEST_PASSWORD);
  }

  if (!token) {
    throw new Error("[full-chat/setup] Cannot acquire token. Aborting.");
  }

  // Discover a chat ID for message listing + possible message send
  let chatId = OVERRIDE_CHAT_ID;
  if (!chatId) {
    const chatsRes = http.get(`${BASE_URL}/chats`, jsonParams(token));
    const body = parseBody(chatsRes);

    // Handle both {chats: [...]} and direct array responses
    const chatList = Array.isArray(body?.chats)
      ? body.chats
      : Array.isArray(body)
      ? body
      : [];

    if (chatList.length > 0) {
      chatId = String(chatList[0]._id || "");
      console.log(`[full-chat/setup] Discovered chat ID: ${chatId}`);
    } else {
      console.warn(
        "[full-chat/setup] No chats available. Message listing will be skipped."
      );
    }
  }

  const wsBase = SOCKET_URL.replace(/^https:\/\//i, "wss://").replace(
    /^http:\/\//i,
    "ws://"
  );

  console.log("[full-chat/setup] Setup complete. Starting staged VU ramp...");
  console.log("=".repeat(60));

  return {
    token,
    chatId,
    wsBase,
    SOCKET_URL,
    BASE_URL,
    ENABLE_WRITE_OPS,
  };
}

// ---------------------------------------------------------------------------
// Default function — full session per VU iteration
// ---------------------------------------------------------------------------
export default function (data) {
  const { token, chatId, wsBase, BASE_URL, ENABLE_WRITE_OPS } = data;

  if (!token) {
    sleep(2);
    return;
  }

  const authHeaders = jsonParams(token);
  let iterationErrors = 0;

  // ── Phase 1: REST — Fetch chat list ─────────────────────────────
  group("rest_chat_list", () => {
    const start = Date.now();
    const res = http.get(`${BASE_URL}/chats`, {
      ...authHeaders,
      tags: { phase: "rest_chat_list" },
    });
    restChatListDuration.add(Date.now() - start);

    const ok = check(res, {
      "chat_list: status 200": (r) => r.status === 200,
      "chat_list: success true": (r) => parseBody(r)?.success === true,
    });

    restErrorRate.add(!ok ? 1 : 0);
    if (!ok) iterationErrors++;
  });

  thinkTime(300, 800);

  // ── Phase 2: REST — Fetch message history (if chatId available) ──
  if (chatId) {
    group("rest_message_list", () => {
      const start = Date.now();
      const res = http.get(`${BASE_URL}/messages/${chatId}`, {
        ...authHeaders,
        tags: { phase: "rest_message_list" },
      });
      restMsgListDuration.add(Date.now() - start);

      const ok = check(res, {
        "msg_list: status 200": (r) => r.status === 200,
        "msg_list: has messages": (r) =>
          Array.isArray(parseBody(r)?.messages),
        "msg_list: has pagination": (r) =>
          parseBody(r)?.pagination !== undefined,
      });

      restErrorRate.add(!ok ? 1 : 0);
      if (!ok) iterationErrors++;
    });
  }

  thinkTime(300, 1000);

  // ── Phase 3: Socket.IO connection ────────────────────────────────
  if (iterationErrors === 0 || iterationErrors < 2) {
    const wsUrl = `${wsBase}/socket.io/?EIO=4&transport=websocket`;
    let socketState = {
      connected: false,
      authenticated: false,
      readyReceived: false,
      authError: false,
      cleanDisconnect: false,
    };
    const socketConnectStart = Date.now();

    group("socket_session", () => {
      const res = ws.connect(wsUrl, { timeout: "15s" }, function (socket) {
        socketState.connected = true;
        socketConnectDuration.add(Date.now() - socketConnectStart);

        socket.on("message", function (raw) {
          if (!raw || typeof raw !== "string") return;

          const eioType = raw[0];

          // Engine.IO OPEN — send Socket.IO namespace connect with auth
          if (eioType === EIO_OPEN) {
            socket.send(
              `${EIO_MESSAGE}${SIO_CONNECT}${JSON.stringify({ token })}`
            );
            return;
          }

          // Socket.IO CONNECT acknowledgement
          if (eioType === EIO_MESSAGE && raw[1] === SIO_CONNECT) {
            socketState.authenticated = true;
            return;
          }

          // Socket.IO ERROR (auth failure)
          if (eioType === EIO_MESSAGE && raw[1] === SIO_ERROR) {
            socketState.authError = true;
            socketAuthFailures.add(1);
            socket.close();
            return;
          }

          // Socket.IO EVENT
          if (eioType === EIO_MESSAGE && raw[1] === SIO_EVENT) {
            let parsed;
            try {
              parsed = JSON.parse(raw.slice(2));
            } catch {
              return;
            }
            if (!Array.isArray(parsed)) return;
            const [eventName] = parsed;

            // "connection:ready" — server confirmed authenticated connection
            if (eventName === "connection:ready") {
              socketState.readyReceived = true;
              socketReadyDuration.add(Date.now() - socketConnectStart);

              // Stay connected for realistic think time, then disconnect
              const stayDurationMs = 3000 + Math.random() * 7000; // 3-10 sec

              socket.setTimeout(function () {
                // Send Socket.IO DISCONNECT packet before closing
                socket.send(`${EIO_MESSAGE}${SIO_DISCONNECT}`);
                socket.close();
              }, stayDurationMs);
            }
          }
        });

        socket.on("error", function () {
          socketState.authError = true;
          socketErrorRate.add(1);
        });

        socket.on("close", function () {
          if (socketState.readyReceived) {
            socketState.cleanDisconnect = true;
            socketErrorRate.add(0);
          } else if (!socketState.authError) {
            socketErrorRate.add(1);
          }
        });

        // Safety timeout
        socket.setTimeout(function () {
          if (!socketState.readyReceived) {
            socketErrorRate.add(1);
          }
          socket.close();
        }, 18000);
      });

      // Optionally send a test message via REST if write ops enabled
      // (REST path used here since socket message send requires chat:join first)
      if (ENABLE_WRITE_OPS && chatId && socketState.readyReceived) {
        const msgRes = postJSON(
          `${BASE_URL}/messages/${chatId}`,
          {
            content: `[LOAD-TEST] VU:${__VU} ITER:${__ITER} - automated test message`,
            clientMessageId: randomClientMessageId(),
          },
          {
            ...authHeaders,
            tags: { phase: "rest_send_message" },
          }
        );

        const msgOk = check(msgRes, {
          "send_msg: status 201": (r) => r.status === 201 || r.status === 200,
          "send_msg: created": (r) => parseBody(r)?.success === true,
        });

        restErrorRate.add(!msgOk ? 1 : 0);
      }

      check(null, {
        "socket: connection established": () => socketState.connected,
        "socket: authenticated": () => socketState.authenticated,
        "socket: connection:ready received": () => socketState.readyReceived,
        "socket: no auth error": () => !socketState.authError,
      });
    });
  }

  // Inter-iteration think time (simulate user pacing between sessions)
  thinkTime(1000, 4000);
}

// ---------------------------------------------------------------------------
// teardown()
// ---------------------------------------------------------------------------
export function teardown(data) {
  console.log("=".repeat(60));
  console.log("[full-chat/teardown] Staged chat scenario complete.");
  console.log(
    "Review k6 summary output above for actual measured metrics."
  );
  console.log(
    "Check load-tests/results/ for JSON output if --out json was used."
  );
  if (data.ENABLE_WRITE_OPS) {
    console.warn(
      "⚠ Write operations were enabled. Test messages may exist in production."
    );
    console.warn(
      `  Chat ID: ${data.chatId}. Review and delete [LOAD-TEST] messages manually.`
    );
  }
  console.log("=".repeat(60));
}

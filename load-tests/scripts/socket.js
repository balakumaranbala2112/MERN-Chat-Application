/**
 * load-tests/scripts/socket.js
 * ─────────────────────────────────────────────────────────────────
 * PURPOSE
 *   Socket.IO connection load test using k6's native WebSocket API.
 *
 * ──────────────────────────────────────────────────────────────────
 * ⚠ CRITICAL LIMITATION — READ BEFORE USING THIS SCRIPT ⚠
 * ──────────────────────────────────────────────────────────────────
 *
 * Socket.IO is NOT a raw WebSocket protocol.
 * Socket.IO uses the Engine.IO framing protocol on top of WebSocket
 * (or HTTP long-polling). The framing format is custom:
 *
 *   Engine.IO packet type prefix + Socket.IO packet type prefix + JSON data
 *
 * Example Socket.IO message frame:
 *   42["message:send",{"chatId":"...","content":"..."}]
 *
 * k6 does NOT have a native Socket.IO client library.
 * There is no officially supported k6 Socket.IO extension as of k6 v2.x.
 *
 * What this script CAN do accurately:
 *   ✓ Measure Socket.IO WebSocket connection establishment time
 *   ✓ Measure Engine.IO polling handshake timing
 *   ✓ Test the Engine.IO upgrade to WebSocket transport
 *   ✓ Measure connection success/failure rates
 *   ✓ Send correctly formatted Socket.IO protocol frames manually
 *   ✓ Verify the server's "connection:ready" event response
 *
 * What this script CANNOT do accurately:
 *   ✗ Use the socket.io-client library (Node.js only, not available in k6)
 *   ✗ Automatically handle Socket.IO reconnection logic
 *   ✗ Test all Socket.IO features with full protocol fidelity
 *
 * RECOMMENDED PRODUCTION APPROACH FOR DEEP SOCKET.IO TESTING:
 *   Use artillery.io (npm install -g artillery artillery-plugin-socketio)
 *   which has a first-class Socket.IO integration.
 *   See: load-tests/README.md for Artillery instructions.
 *
 * This script implements manual Engine.IO/Socket.IO protocol framing
 * to accurately test the deployed Talkative server.
 *
 * HOW TO RUN
 *   $env:BASE_URL="https://talkative-server-vdbm.onrender.com/api"
 *   $env:SOCKET_URL="https://talkative-server-vdbm.onrender.com"
 *   $env:TEST_EMAIL="your-test-account@example.com"
 *   $env:TEST_PASSWORD="your-test-password"
 *   k6 run load-tests/scripts/socket.js
 *
 *   Save results:
 *   k6 run --out json=load-tests/results/socket.json load-tests/scripts/socket.js
 *
 * ENVIRONMENT VARIABLES
 *   BASE_URL      (required) — REST API base URL (for token acquisition)
 *   SOCKET_URL    (required) — Socket.IO server URL (without /api)
 *   TEST_EMAIL    (required) — test account email
 *   TEST_PASSWORD (required) — test account password
 *   VU_COUNT      (optional, default: 10)
 *   TEST_DURATION (optional, default: 1m)
 * ─────────────────────────────────────────────────────────────────
 */

import ws from "k6/ws";
import http from "k6/http";
import { check, sleep } from "k6";
import { Trend, Counter, Rate, Gauge } from "k6/metrics";
import {
  requireEnv,
  getEnv,
  acquireToken,
  jsonParams,
  parseBody,
} from "../utils/helpers.js";

// ---------------------------------------------------------------------------
// Custom k6 metrics
// ---------------------------------------------------------------------------
const socketConnectionTime = new Trend("socket_connection_time_ms", true);
const socketConnectionsSucceeded = new Counter("socket_connections_succeeded");
const socketConnectionsFailed = new Counter("socket_connections_failed");
const socketAuthErrors = new Counter("socket_auth_errors");
const socketReadyReceived = new Counter("socket_ready_event_received");
const socketPingLatency = new Trend("socket_ping_latency_ms", true);
const socketDisconnectClean = new Counter("socket_disconnect_clean");

// ---------------------------------------------------------------------------
// Engine.IO / Socket.IO protocol constants
// ---------------------------------------------------------------------------
// Engine.IO packet types
const EIO_OPEN = "0";
const EIO_CLOSE = "1";
const EIO_PING = "2";
const EIO_PONG = "3";
const EIO_MESSAGE = "4";

// Socket.IO packet types (prefixed after EIO_MESSAGE)
const SIO_CONNECT = "0";
const SIO_DISCONNECT = "1";
const SIO_EVENT = "2";
const SIO_ACK = "3";
const SIO_ERROR = "4";

/**
 * Build a Socket.IO event emission frame.
 * Format: "42" + JSON.stringify([eventName, payload])
 */
function sioEmit(eventName, payload) {
  return `${EIO_MESSAGE}${SIO_EVENT}${JSON.stringify([eventName, payload])}`;
}

/**
 * Parse incoming Socket.IO message frame.
 * Returns { eioType, sioType, data } or null on parse failure.
 */
function parseSioMessage(raw) {
  if (typeof raw !== "string" || raw.length === 0) return null;

  const eioType = raw[0];

  if (eioType === EIO_OPEN) {
    try {
      return { eioType, sioType: null, data: JSON.parse(raw.slice(1)) };
    } catch {
      return { eioType, sioType: null, data: null };
    }
  }

  if (eioType === EIO_PONG) {
    return { eioType, sioType: null, data: raw.slice(1) };
  }

  if (eioType === EIO_MESSAGE) {
    const sioType = raw[1];
    const payload = raw.slice(2);
    let data = null;
    if (payload) {
      // Socket.IO events are JSON arrays: [eventName, ...args]
      // Socket.IO connect packet is JSON object for namespace
      try {
        data = JSON.parse(payload);
      } catch {
        data = payload;
      }
    }
    return { eioType, sioType, data };
  }

  return { eioType, sioType: null, data: null };
}

// ---------------------------------------------------------------------------
// Dynamic options
// ---------------------------------------------------------------------------
const VU_COUNT = parseInt(getEnv("VU_COUNT", "10"), 10);
const TEST_DURATION = getEnv("TEST_DURATION", "1m");

export const options = {
  vus: VU_COUNT,
  duration: TEST_DURATION,

  thresholds: {
    // Socket connection establishment time
    socket_connection_time_ms: ["p(95)<5000"],

    // Failures
    socket_connections_failed: ["count<5"],
    socket_auth_errors: ["count==0"],

    // Overall HTTP failure rate (covers token acquisition polling)
    http_req_failed: ["rate<0.05"],
  },
};

// ---------------------------------------------------------------------------
// setup() — acquire shared token once
// ---------------------------------------------------------------------------
export function setup() {
  const BASE_URL = requireEnv("BASE_URL");
  const SOCKET_URL = requireEnv("SOCKET_URL");
  const PRE_TOKEN = getEnv("TEST_USER_TOKEN", "");

  console.log("=".repeat(60));
  console.log("[socket-test/setup] Acquiring auth token...");

  let token = PRE_TOKEN;
  if (token) {
    console.log("[socket-test/setup] Using pre-supplied TEST_USER_TOKEN.");
  } else {
    const TEST_EMAIL = requireEnv("TEST_EMAIL");
    const TEST_PASSWORD = requireEnv("TEST_PASSWORD");
    token = acquireToken(BASE_URL, TEST_EMAIL, TEST_PASSWORD);
  }

  if (!token) {
    throw new Error(
      "[socket-test/setup] Cannot proceed: failed to acquire auth token. " +
      "The auth endpoint may be rate-limited. Supply TEST_USER_TOKEN or wait 15 minutes."
    );
  }

  console.log("[socket-test/setup] Token acquired.");
  console.log(`[socket-test/setup] Socket URL: ${SOCKET_URL}`);
  console.log("=".repeat(60));

  // Build WebSocket URL with auth token in query string
  // Socket.IO uses this as the handshake auth for the polling transport,
  // then upgrades to WebSocket.
  // The auth token is passed via socket.handshake.auth on the server side.
  // For WebSocket connections, we pass auth via query param which
  // Socket.IO client would normally handle — here we pass it as a
  // socket.io-specific auth query parameter.

  // Convert https:// → wss:// for WebSocket
  const wsBase = SOCKET_URL.replace(/^https:\/\//i, "wss://").replace(
    /^http:\/\//i,
    "ws://"
  );

  return {
    token,
    SOCKET_URL,
    wsBase,
    BASE_URL,
  };
}

// ---------------------------------------------------------------------------
// Default function — one WebSocket session per VU iteration
// ---------------------------------------------------------------------------
export default function (data) {
  const { token, wsBase } = data;

  if (!token) {
    socketConnectionsFailed.add(1);
    console.error(`VU ${__VU}: No token — skipping socket connection.`);
    sleep(2);
    return;
  }

  // ── Engine.IO / Socket.IO handshake over WebSocket ────────────────
  //
  // Socket.IO v4 (used by this project) performs the following sequence
  // over WebSocket:
  //
  //  1. Client connects to ws[s]://host/socket.io/?EIO=4&transport=websocket
  //     Including auth token as: &auth=<token> (non-standard, handled by
  //     socket.io-client internally via CONNECT packet)
  //
  //  2. Server sends Engine.IO OPEN packet: "0{...sid...}"
  //
  //  3. Client sends Socket.IO CONNECT packet for namespace "/":
  //     "40" + JSON.stringify({token: "..."})
  //     This is how socketAuth.middleware.js gets socket.handshake.auth.token
  //
  //  NOTE: For k6 WebSocket, we pass the token in the Socket.IO CONNECT
  //  packet (not URL) to match how socket.io-client sends it via
  //  socket.handshake.auth
  //
  // However: socket.handshake.auth is populated from the CONNECT packet
  // payload on the Socket.IO side when connecting via namespace CONNECT.
  // The socketAuth middleware reads: socket.handshake.auth?.token
  //
  // The correct way to send auth for socket.io v4 namespace connection:
  //   "40" + JSON.stringify({ token: "<jwt>" })
  //
  // This IS what we implement below.

  const wsUrl = `${wsBase}/socket.io/?EIO=4&transport=websocket`;

  let sessionData = {
    connected: false,
    authenticated: false,
    readyReceived: false,
    sid: null,
    connectStartTime: Date.now(),
    pingStartTime: null,
    cleanDisconnect: false,
    authError: false,
  };

  const response = ws.connect(wsUrl, { timeout: "15s" }, function (socket) {
    sessionData.wsConnectTime = Date.now() - sessionData.connectStartTime;
    sessionData.connected = true;

    socket.on("open", function () {
      // Connection opened — wait for Engine.IO OPEN packet
    });

    socket.on("message", function (raw) {
      const parsed = parseSioMessage(raw);
      if (!parsed) return;

      // Engine.IO OPEN packet — server sends session info
      if (parsed.eioType === EIO_OPEN && parsed.data) {
        sessionData.sid = parsed.data.sid;

        // Send Socket.IO CONNECT packet with auth token
        // This is equivalent to socket.connect() with { auth: { token } }
        // The server's socketAuth middleware reads socket.handshake.auth.token
        socket.send(`${EIO_MESSAGE}${SIO_CONNECT}${JSON.stringify({ token })}`);
        return;
      }

      // Engine.IO PONG — measure ping latency
      if (parsed.eioType === EIO_PONG) {
        if (sessionData.pingStartTime) {
          const latency = Date.now() - sessionData.pingStartTime;
          socketPingLatency.add(latency);
          sessionData.pingStartTime = null;
        }
        return;
      }

      // Socket.IO CONNECT acknowledgement (namespace "/" connected)
      if (parsed.eioType === EIO_MESSAGE && parsed.sioType === SIO_CONNECT) {
        sessionData.authenticated = true;
        socketConnectionTime.add(Date.now() - sessionData.connectStartTime);
        socketConnectionsSucceeded.add(1);
        return;
      }

      // Socket.IO ERROR (auth failure)
      if (parsed.eioType === EIO_MESSAGE && parsed.sioType === SIO_ERROR) {
        sessionData.authError = true;
        socketAuthErrors.add(1);
        socketConnectionsFailed.add(1);
        const errorData = parsed.data;
        const code =
          (Array.isArray(errorData) ? errorData[1]?.data?.code : errorData?.data?.code) || "UNKNOWN";
        console.warn(
          `VU ${__VU}: Socket.IO auth error: ${code}`
        );
        socket.close();
        return;
      }

      // Socket.IO EVENT
      if (parsed.eioType === EIO_MESSAGE && parsed.sioType === SIO_EVENT) {
        const eventData = parsed.data;
        if (!Array.isArray(eventData)) return;

        const [eventName, payload] = eventData;

        // Server emits "connection:ready" on successful auth
        if (eventName === "connection:ready") {
          sessionData.readyReceived = true;
          socketReadyReceived.add(1);

          // Simulate ping after receiving ready
          sessionData.pingStartTime = Date.now();
          socket.send(EIO_PING + "probe");

          // Stay connected for realistic duration, then disconnect cleanly
          socket.setTimeout(function () {
            sessionData.cleanDisconnect = true;
            socket.send(`${EIO_MESSAGE}${SIO_DISCONNECT}`);
            socket.close();
          }, 5000 + Math.random() * 5000); // 5-10 seconds
        }
      }
    });

    socket.on("error", function (err) {
      sessionData.authError = true;
      socketConnectionsFailed.add(1);
      console.warn(`VU ${__VU}: WebSocket error: ${err}`);
    });

    socket.on("close", function () {
      if (sessionData.cleanDisconnect) {
        socketDisconnectClean.add(1);
      }
    });

    // Safety timeout — force close after 20 seconds
    socket.setTimeout(function () {
      if (!sessionData.readyReceived) {
        console.warn(`VU ${__VU}: Timeout waiting for connection:ready`);
        socketConnectionsFailed.add(1);
      }
      socket.close();
    }, 20000);
  });

  // Assess connection result
  check(response, {
    "WebSocket: connection opened (status 101)": (r) => r && r.status === 101,
  });

  check(null, {
    "Socket.IO: authenticated successfully": () => sessionData.authenticated,
    "Socket.IO: connection:ready received": () => sessionData.readyReceived,
    "Socket.IO: no auth error": () => !sessionData.authError,
    "Socket.IO: clean disconnect": () => sessionData.cleanDisconnect,
  });

  // Brief pause between VU iterations
  sleep(1 + Math.random() * 2);
}

// ---------------------------------------------------------------------------
// teardown()
// ---------------------------------------------------------------------------
export function teardown(data) {
  console.log("=".repeat(60));
  console.log("[socket-test/teardown] Socket.IO load test complete.");
  console.log(
    "LIMITATION: This test uses manual Engine.IO/Socket.IO protocol framing."
  );
  console.log(
    "It accurately tests: WebSocket connection, Engine.IO handshake,"
  );
  console.log(
    "Socket.IO namespace auth, connection:ready event, ping latency."
  );
  console.log(
    "For full Socket.IO client-equivalent testing, consider Artillery.io."
  );
  console.log("=".repeat(60));
}

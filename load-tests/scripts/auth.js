/**
 * load-tests/scripts/auth.js
 * ─────────────────────────────────────────────────────────────────
 * PURPOSE
 *   Stage 1 — Authentication load test.
 *   Tests the login endpoint under small concurrent load.
 *   This DOES NOT register new users. It tests login with a
 *   pre-existing test account provided via environment variables.
 *
 * WHAT IT TESTS
 *   POST /api/auth/login      → credential-based login
 *   GET  /api/auth/me         → token validation (authenticated)
 *
 * RATE LIMIT AWARENESS
 *   The auth route has a rate limit of 30 requests per 15 minutes.
 *   This test uses only 5 VUs to avoid exhausting the auth limiter.
 *   DO NOT increase VUs on the auth test without adjusting accordingly.
 *
 * HOW TO RUN
 *   $env:BASE_URL="https://talkative-server-vdbm.onrender.com/api"
 *   $env:TEST_EMAIL="your-test-account@example.com"
 *   $env:TEST_PASSWORD="your-test-password"
 *   k6 run load-tests/scripts/auth.js
 *
 *   Save results:
 *   k6 run --out json=load-tests/results/auth.json load-tests/scripts/auth.js
 *
 * ENVIRONMENT VARIABLES
 *   BASE_URL      (required) — API base URL including /api
 *   TEST_EMAIL    (required) — email of dedicated test account
 *   TEST_PASSWORD (required) — password of dedicated test account
 * ─────────────────────────────────────────────────────────────────
 */

import http from "k6/http";
import { check, sleep, group } from "k6";
import {
  requireEnv,
  jsonParams,
  postJSON,
  parseBody,
  thinkTime,
} from "../utils/helpers.js";

// ---------------------------------------------------------------------------
// k6 options
// ---------------------------------------------------------------------------
export const options = {
  // Low VU count — auth limiter is 30 req/15min per IP
  vus: 5,
  duration: "1m",

  thresholds: {
    // Auth endpoint latency — login involves bcrypt comparison
    http_req_duration: ["p(95)<3000", "p(99)<5000"],
    http_req_failed: ["rate<0.01"],

    // Custom check pass rates
    "checks{endpoint:login}": ["rate>0.95"],
    "checks{endpoint:getme}": ["rate>0.95"],
  },
};

// ---------------------------------------------------------------------------
// Default function
// ---------------------------------------------------------------------------
export default function () {
  const BASE_URL = requireEnv("BASE_URL");
  const TEST_EMAIL = requireEnv("TEST_EMAIL");
  const TEST_PASSWORD = requireEnv("TEST_PASSWORD");

  let token = "";

  // ── Group 1: Login ───────────────────────────────────────────────
  group("login", () => {
    const res = postJSON(
      `${BASE_URL}/auth/login`,
      { email: TEST_EMAIL, password: TEST_PASSWORD },
      { ...jsonParams(), tags: { endpoint: "login" } }
    );

    const passed = check(
      res,
      {
        "login: status 200": (r) => r.status === 200,
        "login: success true": (r) => parseBody(r)?.success === true,
        "login: token present": (r) => {
          const body = parseBody(r);
          return typeof body?.token === "string" && body.token.length > 10;
        },
        "login: user object present": (r) => {
          const body = parseBody(r);
          return body?.user && typeof body.user._id === "string";
        },
      },
      { endpoint: "login" }
    );

    if (passed) {
      token = parseBody(res)?.token || "";
    } else {
      console.warn(
        `Login failed for VU ${__VU}. Status: ${res.status}. ` +
          `Response: ${(res.body || "").slice(0, 200)}`
      );
    }
  });

  // Think time between login and profile fetch (simulate real user)
  thinkTime(500, 1500);

  // ── Group 2: Verify token via GET /auth/me ───────────────────────
  if (token) {
    group("getme", () => {
      const res = http.get(`${BASE_URL}/auth/me`, {
        ...jsonParams(token),
        tags: { endpoint: "getme" },
      });

      check(
        res,
        {
          "getme: status 200": (r) => r.status === 200,
          "getme: success true": (r) => parseBody(r)?.success === true,
          "getme: user has _id": (r) => {
            const body = parseBody(r);
            return typeof body?.user?._id === "string";
          },
          "getme: user has name": (r) => {
            const body = parseBody(r);
            return typeof body?.user?.name === "string";
          },
          "getme: user has email": (r) => {
            const body = parseBody(r);
            return typeof body?.user?.email === "string";
          },
        },
        { endpoint: "getme" }
      );
    });
  }

  // Realistic pacing between iterations
  thinkTime(1000, 3000);
}

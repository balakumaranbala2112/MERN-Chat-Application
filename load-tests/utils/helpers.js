/**
 * load-tests/utils/helpers.js
 * Shared utility functions for all Talkative load test scripts.
 *
 * IMPORTANT: This file must NOT contain any real credentials.
 * All secrets are loaded from environment variables at runtime.
 */

import http from "k6/http";
import { check, sleep } from "k6";

// ---------------------------------------------------------------------------
// Environment variable resolution helpers
// ---------------------------------------------------------------------------

/** Read an environment variable and fail loudly if it is not set. */
export function requireEnv(name) {
  const value = __ENV[name] || "";
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Set it before running: k6 run -e ${name}=<value> ...`
    );
  }
  return value.trim();
}

/** Read an environment variable with a fallback default. */
export function getEnv(name, defaultValue = "") {
  return (__ENV[name] || defaultValue).trim();
}

// ---------------------------------------------------------------------------
// HTTP convenience helpers
// ---------------------------------------------------------------------------

/**
 * Build common JSON request parameters with an optional Authorization header.
 * Never logs the token value itself.
 */
export function jsonParams(token = "") {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return { headers };
}

/**
 * POST JSON body to a URL.
 * Returns the parsed JSON response body, or null on parse error.
 */
export function postJSON(url, body, params = {}) {
  const res = http.post(url, JSON.stringify(body), params);
  return res;
}

/**
 * GET a URL with optional Authorization header.
 */
export function getJSON(url, params = {}) {
  return http.get(url, params);
}

// ---------------------------------------------------------------------------
// Response assertion helpers
// ---------------------------------------------------------------------------

/**
 * Assert that a response is 200/201 and JSON success:true.
 * Records a named check for k6 metrics.
 */
export function assertSuccess(res, label) {
  return check(res, {
    [`${label} - status 2xx`]: (r) => r.status >= 200 && r.status < 300,
    [`${label} - success:true`]: (r) => {
      try {
        return JSON.parse(r.body).success === true;
      } catch {
        return false;
      }
    },
  });
}

/**
 * Safely parse JSON from a response body.
 * Returns null if parsing fails.
 */
export function parseBody(res) {
  try {
    return JSON.parse(res.body);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Token acquisition
// ---------------------------------------------------------------------------

/**
 * Authenticate against the Talkative backend and return a JWT.
 * Called once per VU at setup time.
 *
 * @param {string} baseUrl - e.g. https://talkative-server-vdbm.onrender.com/api
 * @param {string} email   - from TEST_EMAIL env var
 * @param {string} password - from TEST_PASSWORD env var
 * @returns {string} JWT access token, or empty string on failure
 */
export function acquireToken(baseUrl, email, password) {
  const res = postJSON(
    `${baseUrl}/auth/login`,
    { email, password },
    jsonParams()
  );

  const body = parseBody(res);
  if (res.status !== 200 || !body || !body.token) {
    console.error(
      `Token acquisition failed. Status: ${res.status}. ` +
        `Body preview: ${(res.body || "").slice(0, 200)}`
    );
    return "";
  }
  return body.token;
}

// ---------------------------------------------------------------------------
// Utility: random think-time (simulates human pacing)
// ---------------------------------------------------------------------------

/**
 * Sleep for a random duration between minMs and maxMs milliseconds.
 * Adds realistic pacing between requests.
 */
export function thinkTime(minMs = 500, maxMs = 2000) {
  const ms = minMs + Math.random() * (maxMs - minMs);
  sleep(ms / 1000);
}

/**
 * Generate a short random alphanumeric string for use as clientMessageId.
 * Must match the server's pattern: /^[a-zA-Z0-9_-]{10,100}$/
 */
export function randomClientMessageId() {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";
  let result = "lt_"; // prefix indicates "load-test" message
  for (let i = 0; i < 17; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result; // 20 chars total, within 10–100 range
}

// ---------------------------------------------------------------------------
// Render free-tier note
// ---------------------------------------------------------------------------
/**
 * RENDER FREE-TIER COLD START NOTE:
 *
 * Render free/hobby instances spin down after ~15 minutes of inactivity.
 * The first request after a cold start may take 20–60 seconds.
 * Always warm up the backend before starting timed load tests.
 *
 * See: load-tests/scripts/health.js for the warm-up script.
 */

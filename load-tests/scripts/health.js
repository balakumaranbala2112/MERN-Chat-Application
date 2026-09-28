/**
 * load-tests/scripts/health.js
 * ─────────────────────────────────────────────────────────────────
 * PURPOSE
 *   Stage 0 — Health & warm-up verification.
 *   This script should be run FIRST before any other load test.
 *   It verifies that the deployed Talkative backend is reachable,
 *   healthy, and warmed up (important for Render free-tier cold starts).
 *
 * WHAT IT TESTS
 *   GET /              → informational root route
 *   GET /api/health    → backend + MongoDB status
 *
 * HOW TO RUN
 *   $env:BASE_URL="https://talkative-server-vdbm.onrender.com/api"
 *   k6 run load-tests/scripts/health.js
 *
 * ENVIRONMENT VARIABLES
 *   BASE_URL  (required) — backend API base URL including /api
 * ─────────────────────────────────────────────────────────────────
 */

import http from "k6/http";
import { check, sleep } from "k6";
import { requireEnv, parseBody } from "../utils/helpers.js";

// ---------------------------------------------------------------------------
// k6 options
// ---------------------------------------------------------------------------
export const options = {
  // Single VU, 1 iteration — pure health check, not a load test
  vus: 1,
  iterations: 1,

  thresholds: {
    // Health endpoint must respond within 30 seconds
    // (Render free-tier can have cold-start latency of 20-60s)
    http_req_duration: ["p(100)<30000"],
    http_req_failed: ["rate==0"],
  },
};

// ---------------------------------------------------------------------------
// Default function (executed once per VU iteration)
// ---------------------------------------------------------------------------
export default function () {
  const BASE_URL = requireEnv("BASE_URL");

  // Derive root URL from BASE_URL (strip trailing /api)
  const rootUrl = BASE_URL.replace(/\/api\/?$/, "");

  console.log("=".repeat(60));
  console.log("Talkative Health Check & Warm-Up");
  console.log(`Target: ${rootUrl}`);
  console.log(`API:    ${BASE_URL}`);
  console.log("=".repeat(60));

  // ── Step 1: Root endpoint ────────────────────────────────────────
  console.log("\n[1/2] Checking root endpoint: GET /");
  const rootRes = http.get(rootUrl, {
    timeout: "30s",
    tags: { endpoint: "root" },
  });

  const rootOk = check(rootRes, {
    "root: status 200": (r) => r.status === 200,
    "root: success true": (r) => {
      const body = parseBody(r);
      return body && body.success === true;
    },
    "root: mentions healthCheck": (r) => {
      const body = parseBody(r);
      return body && typeof body.healthCheck === "string";
    },
  });

  console.log(
    `  → Status: ${rootRes.status} | Duration: ${rootRes.timings.duration.toFixed(0)}ms | OK: ${rootOk}`
  );

  if (rootRes.status === 200) {
    const body = parseBody(rootRes);
    console.log(`  → Message: ${body?.message || "N/A"}`);
    console.log(`  → HealthCheck path: ${body?.healthCheck || "N/A"}`);
  }

  sleep(1);

  // ── Step 2: Health endpoint ─────────────────────────────────────
  console.log("\n[2/2] Checking health endpoint: GET /api/health");
  const healthRes = http.get(`${BASE_URL}/health`, {
    timeout: "30s",
    tags: { endpoint: "health" },
  });

  const healthOk = check(healthRes, {
    "health: status 200": (r) => r.status === 200,
    "health: success true": (r) => {
      const body = parseBody(r);
      return body && body.success === true;
    },
    "health: database connected": (r) => {
      const body = parseBody(r);
      return body && body.database === "connected";
    },
    "health: socketTransport enabled": (r) => {
      const body = parseBody(r);
      return body && body.socketTransport === "enabled";
    },
  });

  console.log(
    `  → Status: ${healthRes.status} | Duration: ${healthRes.timings.duration.toFixed(0)}ms | OK: ${healthOk}`
  );

  if (healthRes.status === 200) {
    const body = parseBody(healthRes);
    console.log(`  → Message:         ${body?.message || "N/A"}`);
    console.log(`  → Database:        ${body?.database || "N/A"}`);
    console.log(`  → Socket:          ${body?.socketTransport || "N/A"}`);
    console.log(`  → Environment:     ${body?.environment || "N/A"}`);
    console.log(`  → Server Time:     ${body?.timestamp || "N/A"}`);
  } else if (healthRes.status === 503) {
    console.warn(
      "  ⚠ Health returned 503: Backend is running but MongoDB may be unavailable!"
    );
    const body = parseBody(healthRes);
    console.warn(`  → Detail: ${body?.message || "N/A"}`);
  }

  console.log("\n" + "=".repeat(60));
  console.log(
    healthOk
      ? "✓ Backend is healthy and ready for load testing."
      : "✗ Backend health check FAILED. Do NOT proceed with load tests."
  );
  console.log("=".repeat(60));
}

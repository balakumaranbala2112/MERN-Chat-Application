/**
 * server/tests/middleware.test.js
 *
 * Integration tests for Express middleware:
 *   - notFound       — generates a 404 for unregistered routes
 *   - errorHandler   — converts AppError / Mongoose errors / raw errors
 *                      into the correct JSON response shape
 *   - protect        — JWT-based auth guard (no DB touch for bad tokens)
 *
 * No MongoDB or network connection required.
 * Each test spins up a tiny Express server on a random port, runs a single
 * request, and tears the server down.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const express = require("express");
const jwt = require("jsonwebtoken");

/* ── Env setup (must happen before requiring src modules) ─────────────────── */
process.env.NODE_ENV = process.env.NODE_ENV || "test";
const TEST_JWT_SECRET = "test-middleware-jwt-secret-xyz";
process.env.JWT_SECRET = TEST_JWT_SECRET;

const AppError = require("../src/utils/AppError");
const { notFound, errorHandler } = require("../src/middlewares/error.middleware");
const { protect } = require("../src/middlewares/auth.middleware");

/* ── Helpers ──────────────────────────────────────────────────────────────── */

/**
 * Builds a minimal Express app, starts it on a random port, and returns
 * { baseUrl, app, server }. Call closeServer(server) when done.
 */
function buildTestApp(setupRoutes) {
  const app = express();
  app.use(express.json());
  setupRoutes(app);
  return app;
}

function startApp(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

function closeServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

async function request(baseUrl, path, { method = "GET", body, headers = {} } = {}) {
  const options = {
    method,
    headers: { "Content-Type": "application/json", ...headers },
  };
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, body: json, headers: res.headers };
}

/* ═══════════════════════════════════════════════════════════════════════════
   notFound middleware
   ═══════════════════════════════════════════════════════════════════════════ */

test("notFound — returns 404 for an unregistered route", async () => {
  const app = buildTestApp((a) => {
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/does-not-exist");
    assert.strictEqual(status, 404);
    assert.strictEqual(body.success, false);
  } finally {
    await closeServer(server);
  }
});

test("notFound — response body has success:false", async () => {
  const app = buildTestApp((a) => {
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { body } = await request(baseUrl, "/nowhere");
    assert.strictEqual(body.success, false);
  } finally {
    await closeServer(server);
  }
});

test("notFound — existing routes still return 200 (notFound doesn't intercept them)", async () => {
  const app = buildTestApp((a) => {
    a.get("/ping", (req, res) => res.json({ ok: true }));
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status } = await request(baseUrl, "/ping");
    assert.strictEqual(status, 200);
  } finally {
    await closeServer(server);
  }
});

/* ═══════════════════════════════════════════════════════════════════════════
   errorHandler middleware
   ═══════════════════════════════════════════════════════════════════════════ */

test("errorHandler — maps AppError statusCode and message to response", async () => {
  const app = buildTestApp((a) => {
    a.get("/fail", () => { throw new AppError("not found resource", 404); });
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/fail");
    assert.strictEqual(status, 404);
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.message, "not found resource");
  } finally {
    await closeServer(server);
  }
});

test("errorHandler — 400 AppError uses exact status and message", async () => {
  const app = buildTestApp((a) => {
    a.post("/bad", () => { throw new AppError("Email and password are required", 400); });
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/bad", { method: "POST" });
    assert.strictEqual(status, 400);
    assert.strictEqual(body.message, "Email and password are required");
  } finally {
    await closeServer(server);
  }
});

test("errorHandler — AppError with details includes them in response", async () => {
  const app = buildTestApp((a) => {
    a.get("/conflict", () => {
      throw new AppError("Conflict", 409, { field: "email" });
    });
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/conflict");
    assert.strictEqual(status, 409);
    assert.deepStrictEqual(body.details, { field: "email" });
  } finally {
    await closeServer(server);
  }
});

test("errorHandler — generic Error defaults to 500", async () => {
  const app = buildTestApp((a) => {
    a.get("/crash", () => { throw new Error("unexpected"); });
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/crash");
    assert.strictEqual(status, 500);
    assert.strictEqual(body.success, false);
  } finally {
    await closeServer(server);
  }
});

test("errorHandler — duplicate key (code 11000) returns 409", async () => {
  const app = buildTestApp((a) => {
    a.get("/dup", (_req, _res, next) => {
      const err = new Error("E11000 duplicate");
      err.code = 11000;
      err.keyPattern = { email: 1 };
      next(err);
    });
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/dup");
    assert.strictEqual(status, 409);
    assert.ok(body.message.includes("email"), `Expected 'email' in: ${body.message}`);
  } finally {
    await closeServer(server);
  }
});

test("errorHandler — Mongoose ValidationError returns 400", async () => {
  const app = buildTestApp((a) => {
    a.get("/validate", (_req, _res, next) => {
      const err = new Error("validation failed");
      err.name = "ValidationError";
      err.errors = {
        email: { message: "Email is required" },
        name: { message: "Name is required" },
      };
      next(err);
    });
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/validate");
    assert.strictEqual(status, 400);
    assert.strictEqual(body.message, "Validation failed");
    assert.ok(Array.isArray(body.details));
    assert.ok(body.details.length === 2);
  } finally {
    await closeServer(server);
  }
});

test("errorHandler — CastError returns 400 with path and value info", async () => {
  const app = buildTestApp((a) => {
    a.get("/cast", (_req, _res, next) => {
      const err = new Error("cast error");
      err.name = "CastError";
      err.path = "_id";
      err.value = "bad-id";
      next(err);
    });
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/cast");
    assert.strictEqual(status, 400);
    assert.ok(body.message.includes("_id"), `Expected path in message: ${body.message}`);
  } finally {
    await closeServer(server);
  }
});

test("errorHandler — response always has success:false", async () => {
  const app = buildTestApp((a) => {
    a.get("/err", () => { throw new AppError("test", 422); });
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { body } = await request(baseUrl, "/err");
    assert.strictEqual(body.success, false);
  } finally {
    await closeServer(server);
  }
});

/* ═══════════════════════════════════════════════════════════════════════════
   protect middleware
   (We test the parts that don't need DB — bad tokens, missing headers)
   ═══════════════════════════════════════════════════════════════════════════ */

test("protect — returns 401 when Authorization header is absent", async () => {
  const app = buildTestApp((a) => {
    a.get("/secure", protect, (req, res) => res.json({ ok: true }));
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/secure");
    assert.strictEqual(status, 401);
    assert.strictEqual(body.success, false);
  } finally {
    await closeServer(server);
  }
});

test("protect — returns 401 when Authorization header does not start with 'Bearer '", async () => {
  const app = buildTestApp((a) => {
    a.get("/secure", protect, (req, res) => res.json({ ok: true }));
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status } = await request(baseUrl, "/secure", {
      headers: { Authorization: "Basic dXNlcjpwYXNz" },
    });
    assert.strictEqual(status, 401);
  } finally {
    await closeServer(server);
  }
});

test("protect — returns 401 when token is present but empty after 'Bearer '", async () => {
  const app = buildTestApp((a) => {
    a.get("/secure", protect, (req, res) => res.json({ ok: true }));
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status } = await request(baseUrl, "/secure", {
      headers: { Authorization: "Bearer " },
    });
    assert.strictEqual(status, 401);
  } finally {
    await closeServer(server);
  }
});

test("protect — returns 401 when JWT is completely invalid (not a JWT)", async () => {
  const app = buildTestApp((a) => {
    a.get("/secure", protect, (req, res) => res.json({ ok: true }));
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  try {
    const { status, body } = await request(baseUrl, "/secure", {
      headers: { Authorization: "Bearer this.is.not.valid" },
    });
    assert.strictEqual(status, 401);
    assert.ok(
      body.message.toLowerCase().includes("invalid") ||
      body.message.toLowerCase().includes("expired") ||
      body.message.toLowerCase().includes("token"),
      `Unexpected message: ${body.message}`
    );
  } finally {
    await closeServer(server);
  }
});

test("protect — returns 401 for an expired JWT (before DB lookup)", async () => {
  const app = buildTestApp((a) => {
    a.get("/secure", protect, (req, res) => res.json({ ok: true }));
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  const expiredToken = jwt.sign(
    { sub: "507f1f77bcf86cd799439011" },
    TEST_JWT_SECRET,
    { expiresIn: -1 }
  );

  try {
    const { status } = await request(baseUrl, "/secure", {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.strictEqual(status, 401);
  } finally {
    await closeServer(server);
  }
});

test("protect — returns 401 for a JWT signed with a wrong secret", async () => {
  const app = buildTestApp((a) => {
    a.get("/secure", protect, (req, res) => res.json({ ok: true }));
    a.use(notFound);
    a.use(errorHandler);
  });
  const { server, baseUrl } = await startApp(app);

  const foreignToken = jwt.sign({ sub: "507f1f77bcf86cd799439011" }, "wrong-secret", { expiresIn: "1h" });

  try {
    const { status } = await request(baseUrl, "/secure", {
      headers: { Authorization: `Bearer ${foreignToken}` },
    });
    assert.strictEqual(status, 401);
  } finally {
    await closeServer(server);
  }
});

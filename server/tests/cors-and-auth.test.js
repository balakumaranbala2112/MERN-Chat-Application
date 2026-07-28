const test = require("node:test");
const assert = require("node:assert");
const http = require("http");
const app = require("../src/app");
const env = require("../src/config/env");

function createTestServer() {
  const httpServer = http.createServer(app);
  return httpServer;
}

function startTestServer(httpServer) {
  return new Promise((resolve) => {
    httpServer.listen(0, "127.0.0.1", () => {
      const addr = httpServer.address();
      resolve(`http://127.0.0.1:${addr.port}`);
    });
  });
}

function closeTestServer(httpServer) {
  return new Promise((resolve) => {
    httpServer.close(() => {
      resolve();
    });
  });
}

test("OPTIONS /api/auth/login returns 204 with CORS headers for allowed origin", async () => {
  const httpServer = createTestServer();
  const baseUrl = await startTestServer(httpServer);
  const allowedOrigin = env.clientOrigins[0] || "http://localhost:5173";

  try {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "OPTIONS",
      headers: {
        Origin: allowedOrigin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    });

    assert.strictEqual(
      response.status,
      204,
      "OPTIONS preflight must return 204 No Content",
    );

    const allowOriginHeader = response.headers.get("access-control-allow-origin");
    assert.strictEqual(
      allowOriginHeader,
      allowedOrigin,
      "Access-Control-Allow-Origin header must match allowed origin",
    );

    const allowMethodsHeader = response.headers.get("access-control-allow-methods");
    assert.ok(
      allowMethodsHeader && allowMethodsHeader.includes("POST"),
      "Access-Control-Allow-Methods must include POST",
    );
  } finally {
    await closeTestServer(httpServer);
  }
});

test("POST /api/auth/login route exists and returns CORS headers (NOT 404)", async () => {
  const httpServer = createTestServer();
  const baseUrl = await startTestServer(httpServer);
  const allowedOrigin = env.clientOrigins[0] || "http://localhost:5173";

  try {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        Origin: allowedOrigin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "missing@example.com",
        password: "invalid-password-123",
      }),
    });

    assert.notStrictEqual(
      response.status,
      404,
      "POST /api/auth/login must exist and NOT return 404",
    );

    const allowOriginHeader = response.headers.get("access-control-allow-origin");
    assert.strictEqual(
      allowOriginHeader,
      allowedOrigin,
      "Access-Control-Allow-Origin header must be present on response",
    );

    const body = await response.json();
    assert.strictEqual(body.success, false, "Response success flag must be false");
  } finally {
    await closeTestServer(httpServer);
  }
});

test("CORS denies unauthorized origin for auth requests", async () => {
  const httpServer = createTestServer();
  const baseUrl = await startTestServer(httpServer);
  const unauthorizedOrigin = "https://malicious-unauthorized-domain.com";

  try {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: {
        Origin: unauthorizedOrigin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "test@example.com",
        password: "password123",
      }),
    });

    assert.strictEqual(
      response.status,
      403,
      "CORS should return 403 Forbidden for unauthorized origins",
    );

    const allowOriginHeader = response.headers.get("access-control-allow-origin");
    assert.notStrictEqual(
      allowOriginHeader,
      unauthorizedOrigin,
      "Access-Control-Allow-Origin must not be set to unauthorized origin",
    );
  } finally {
    await closeTestServer(httpServer);
  }
});

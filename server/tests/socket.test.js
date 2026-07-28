const test = require("node:test");
const assert = require("node:assert");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const { io: ioClient } = require("socket.io-client");
const jwt = require("jsonwebtoken");

const JWT_TEST_SECRET = "test-secret-for-socket-tests-only";

function createTestServer() {
  const app = express();
  const httpServer = http.createServer(app);

  const io = new Server(httpServer, {
    serveClient: false,
    transports: ["websocket", "polling"],
    cors: { origin: "*" },
  });

  return { app, httpServer, io };
}

function startTestServer(httpServer) {
  return new Promise((resolve) => {
    httpServer.listen(0, "127.0.0.1", () => {
      const addr = httpServer.address();
      resolve(`http://127.0.0.1:${addr.port}`);
    });
  });
}

function closeTestServer(io, httpServer) {
  return new Promise((resolve) => {
    io.close(() => {
      httpServer.close(() => {
        resolve();
      });
    });
  });
}

function createTestToken(payload) {
  return jwt.sign(payload, JWT_TEST_SECRET, { expiresIn: "1m" });
}

test("Socket.IO polling handshake returns valid Engine.IO response, not 404", async () => {
  const { httpServer, io } = createTestServer();
  const baseUrl = await startTestServer(httpServer);

  try {
    const url = `${baseUrl}/socket.io/?EIO=4&transport=polling`;

    const response = await fetch(url);

    assert.notStrictEqual(
      response.status,
      404,
      "Socket.IO endpoint must not return 404",
    );

    assert.strictEqual(
      response.status,
      200,
      "Socket.IO polling handshake must return 200",
    );

    const body = await response.text();

    assert.ok(
      body.includes('"sid"'),
      "Engine.IO handshake must contain a session ID",
    );
  } finally {
    await closeTestServer(io, httpServer);
  }
});

test("Socket.IO rejects connection without auth token", async () => {
  const { httpServer, io } = createTestServer();

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("AUTH_REQUIRED"));
    }
    try {
      const payload = jwt.verify(token, JWT_TEST_SECRET);
      socket.data.user = payload;
      return next();
    } catch {
      return next(new Error("AUTH_INVALID"));
    }
  });

  const baseUrl = await startTestServer(httpServer);

  try {
    const client = ioClient(baseUrl, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: false,
    });

    const error = await new Promise((resolve) => {
      client.on("connect_error", resolve);
      client.connect();
    });

    assert.ok(error, "Connection should be rejected");
    assert.ok(
      error.message.includes("AUTH_REQUIRED"),
      `Expected AUTH_REQUIRED error, got: ${error.message}`,
    );

    client.disconnect();
  } finally {
    await closeTestServer(io, httpServer);
  }
});

test("Socket.IO rejects connection with invalid token", async () => {
  const { httpServer, io } = createTestServer();

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("AUTH_REQUIRED"));
    }
    try {
      const payload = jwt.verify(token, JWT_TEST_SECRET);
      socket.data.user = payload;
      return next();
    } catch {
      return next(new Error("AUTH_INVALID"));
    }
  });

  const baseUrl = await startTestServer(httpServer);

  try {
    const client = ioClient(baseUrl, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: false,
      auth: { token: "invalid.jwt.token" },
    });

    const error = await new Promise((resolve) => {
      client.on("connect_error", resolve);
      client.connect();
    });

    assert.ok(error, "Connection should be rejected");
    assert.ok(
      error.message.includes("AUTH_INVALID"),
      `Expected AUTH_INVALID error, got: ${error.message}`,
    );

    client.disconnect();
  } finally {
    await closeTestServer(io, httpServer);
  }
});

test("Socket.IO connects with valid JWT and emits to personal room", async () => {
  const { httpServer, io } = createTestServer();

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("AUTH_REQUIRED"));
    }
    try {
      const payload = jwt.verify(token, JWT_TEST_SECRET);
      socket.data.user = payload;
      return next();
    } catch {
      return next(new Error("AUTH_INVALID"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.user.sub;
    const personalRoom = `user:${userId}`;
    socket.join(personalRoom);

    socket.emit("connection:ready", {
      socketId: socket.id,
      personalRoom,
    });
  });

  const baseUrl = await startTestServer(httpServer);

  try {
    const token = createTestToken({ sub: "test-user-123", name: "Test User" });

    const client = ioClient(baseUrl, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: false,
      auth: { token },
    });

    const readyPayload = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timeout waiting for connection:ready")), 5000);

      client.on("connection:ready", (payload) => {
        clearTimeout(timer);
        resolve(payload);
      });

      client.on("connect_error", (err) => {
        clearTimeout(timer);
        reject(err);
      });

      client.connect();
    });

    assert.ok(readyPayload.socketId, "Must receive a socket ID");
    assert.strictEqual(readyPayload.personalRoom, "user:test-user-123");
    assert.ok(client.connected, "Client must be connected");

    client.disconnect();
  } finally {
    await closeTestServer(io, httpServer);
  }
});

test("Socket.IO WebSocket transport works", async () => {
  const { httpServer, io } = createTestServer();

  io.on("connection", (socket) => {
    socket.emit("pong", { transport: socket.conn.transport.name });
  });

  const baseUrl = await startTestServer(httpServer);

  try {
    const client = ioClient(baseUrl, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: false,
    });

    const pongPayload = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timeout")), 5000);

      client.on("pong", (payload) => {
        clearTimeout(timer);
        resolve(payload);
      });

      client.on("connect_error", (err) => {
        clearTimeout(timer);
        reject(err);
      });

      client.connect();
    });

    assert.strictEqual(
      pongPayload.transport,
      "websocket",
      "Transport must be websocket",
    );

    client.disconnect();
  } finally {
    await closeTestServer(io, httpServer);
  }
});

test("Socket.IO disconnect fires on server", async () => {
  const { httpServer, io } = createTestServer();

  const disconnected = new Promise((resolve) => {
    io.on("connection", (socket) => {
      socket.on("disconnect", (reason) => {
        resolve(reason);
      });
    });
  });

  const baseUrl = await startTestServer(httpServer);

  try {
    const client = ioClient(baseUrl, {
      autoConnect: false,
      transports: ["websocket"],
      reconnection: false,
    });

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timeout")), 5000);
      client.on("connect", () => {
        clearTimeout(timer);
        resolve();
      });
      client.on("connect_error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
      client.connect();
    });

    client.disconnect();

    const reason = await disconnected;

    assert.ok(reason, "Disconnect reason must be provided");
  } finally {
    await closeTestServer(io, httpServer);
  }
});

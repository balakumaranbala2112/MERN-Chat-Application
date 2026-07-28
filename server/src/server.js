const http = require("http");
const mongoose = require("mongoose");
const app = require("./app");
const connectDB = require("./config/db");
const env = require("./config/env");
const initializeSocketServer = require("./sockets/socketServer");

const httpServer = http.createServer(app);

const io = initializeSocketServer(httpServer);

app.set("io", io);

let isShuttingDown = false;

async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`\n${signal} received. Closing application...`);

  const forceShutdownTimer = setTimeout(() => {
    console.error("Forced shutdown after timeout");

    process.exit(1);
  }, 10000);

  forceShutdownTimer.unref();

  try {
    await new Promise((resolve) => {
      io.close(() => {
        resolve();
      });
    });

    console.log("Socket.IO and HTTP server closed");

    await mongoose.connection.close();

    console.log("MongoDB connection closed");

    clearTimeout(forceShutdownTimer);

    process.exit(exitCode);
  } catch (error) {
    console.error("Graceful shutdown failed:", error);

    process.exit(1);
  }
}

async function startServer() {
  try {
    await connectDB();

    httpServer.listen(env.port, () => {
      console.log(`Server running at http://localhost:${env.port}`);
      console.log(`Health check: http://localhost:${env.port}/api/health`);
      console.log(`Socket.IO path: http://localhost:${env.port}/socket.io`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);

    process.exit(1);
  }
}

process.on("SIGINT", () => {
  shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  shutdown("SIGTERM");
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);

  shutdown("unhandledRejection", 1);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);

  shutdown("uncaughtException", 1);
});

if (process.env.NODE_ENV !== "production" || !process.env.VERCEL) {
  startServer();
}

module.exports = app;

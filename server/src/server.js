const http = require("http");

const app = require("./app");
const env = require("./config/env");

const httpServer = http.createServer(app);

let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`\n${signal} received. Closing HTTP server...`);

  const forceShutdownTimer = setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000);

  forceShutdownTimer.unref();

  httpServer.close((error) => {
    clearTimeout(forceShutdownTimer);

    if (error) {
      console.error("Server shutdown failed:", error);
      process.exit(1);
    }

    console.log("HTTP server closed");
    process.exit(0);
  });
}

httpServer.listen(env.port, () => {
  console.log(`Server running at http://localhost:${env.port}`);
  console.log(`Health check: http://localhost:${env.port}/api/health`);
});

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

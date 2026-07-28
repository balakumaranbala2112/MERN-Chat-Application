const mongoose = require("mongoose");
const env = require("./env");
const dns = require("dns");

if (env.nodeEnv === "development") {
  try {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
  } catch (err) {
    console.warn("Failed to set local Node DNS override servers:", err.message);
  }
}

async function connectDB() {
  try {
    if (env.nodeEnv === "development") {
      console.log("Node DNS servers in use:", dns.getServers());
    }

    const connection = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log(
      `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`,
    );

    return connection;
  } catch (error) {
    if (
      error.message.includes("querySrv") ||
      error.message.includes("ECONNREFUSED") ||
      error.message.includes("ENOTFOUND")
    ) {
      console.error("\nMongoDB Connection DNS Resolution Error!");
      console.error(
        "The connection string uses 'mongodb+srv://' which requires SRV DNS records support."
      );
      console.error(
        "This commonly fails on some ISPs or local networks on Windows."
      );
      console.error(
        "👉 Solution: Local Node.js process DNS servers were overriden. Check your internet connection.\n"
      );
    }
    throw error;
  }
}

module.exports = connectDB;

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

// Register connection events ONCE
mongoose.connection.on("connected", () => {
  console.log("Mongoose connection established");
});

mongoose.connection.on("disconnected", () => {
  console.warn("Mongoose connection disconnected");
});

mongoose.connection.on("error", (error) => {
  console.error("Mongoose connection error", {
    name: error.name,
    message: error.message,
  });
});

let connectionPromise = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose
    .connect(env.mongoUri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      maxPoolSize: 10,
      minPoolSize: 0,
      bufferCommands: false,
    })
    .then(() => {
      console.log("MongoDB connected", {
        host: mongoose.connection.host,
        database: mongoose.connection.name,
      });
      return mongoose.connection;
    })
    .catch((error) => {
      connectionPromise = null;
      console.error("MongoDB connection failed", {
        name: error.name,
        message: error.message,
      });
      throw error;
    });

  return connectionPromise;
}

module.exports = connectDB;

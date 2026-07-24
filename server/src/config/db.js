const mongoose = require("mongoose");

const env = require("./env");

async function connectDB() {
  const connection = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(
    `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`,
  );

  return connection;
}

module.exports = connectDB;

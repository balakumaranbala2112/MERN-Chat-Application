const mongoose = require("mongoose");
const connectDB = require("../src/config/db");

async function testDatabaseConnection() {
  try {
    await connectDB();
    await mongoose.connection.db.admin().ping();

    console.log("MongoDB connectivity test passed");
    process.exitCode = 0;
  } catch (error) {
    console.error("MongoDB connectivity test failed", {
      name: error.name,
      message: error.message,
    });

    process.exitCode = 1;
  } finally {
    await mongoose.connection.close().catch(() => {});
  }
}

testDatabaseConnection();

const mongoose = require('mongoose');

/**
 * Connects the Express backend to MongoDB using Mongoose.
 * Reads the connection string from the MONGO_URI environment variable.
 *
 * Returns `true` if connected, or `false` if not configured / failed
 * (so the server can still stay up and return clear HTTP 503 messages).
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();

  // 1. Check for missing or placeholder MONGO_URI
  if (
    !mongoUri ||
    mongoUri.includes('<username>') ||
    mongoUri.includes('<password>') ||
    mongoUri.includes('<cluster-url>')
  ) {
    console.error('❌ MongoDB connection skipped: MONGO_URI is missing or still uses placeholder values.');
    console.error('   👉 Open backend/.env, replace <username>, <password>, and <cluster-url> with your real MongoDB Atlas URI, then restart the server.');
    return false;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      // Fail faster (5s) on network/IP-whitelist issues instead of hanging for 30s
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    const msg = error.message || '';
    console.error(`❌ MongoDB connection failed: ${msg}`);

    // 2. Print a beginner-friendly hint based on the exact Atlas error
    if (/bad auth|authentication failed/i.test(msg)) {
      console.error('   👉 Hint: Check your MongoDB Atlas database username & password in backend/.env.');
      console.error('      If your password contains special characters (@, :, /, #, ?), URL-encode them.');
    } else if (/ENOTFOUND|querySrv/i.test(msg)) {
      console.error('   👉 Hint: Could not resolve your Atlas cluster hostname. Double-check the URI copied from Atlas.');
    } else if (
      error.name === 'MongooseServerSelectionError' ||
      /ECONNREFUSED|ETIMEDOUT|whitelist|SSL/i.test(msg)
    ) {
      console.error('   👉 Hint: Atlas blocked or timed out the connection. In MongoDB Atlas go to:');
      console.error('      Security → Network Access → Add IP Address → Allow Access From Anywhere (0.0.0.0/0).');
    }

    return false;
  }
};

module.exports = connectDB;

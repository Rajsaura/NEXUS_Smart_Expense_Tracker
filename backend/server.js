const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

// 1. Load environment variables explicitly from backend/.env BEFORE connectDB()
// Using an absolute path ensures this works even if started from the root folder.
dotenv.config({ path: path.join(__dirname, '.env') });

// Prevent silent 10-second buffering when MongoDB is disconnected
mongoose.set('bufferCommands', false);

// 2. Initialize the Express application
const app = express();

// 3. Global Middleware
// Allow the React frontend (running on a different port) to call this API
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
// Parse incoming JSON request bodies (so req.body works in POST/PUT routes)
app.use(express.json());

// 4. Basic / Health-Check Routes (for verifying Phase 1 setup)
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Smart Expense Tracker API',
    status: 'running',
  });
});

app.get('/api/health', (req, res) => {
  // Mongoose readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  res.status(200).json({
    status: 'ok',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

// Middleware: return HTTP 503 immediately if MongoDB is disconnected
// instead of hanging for 10s with a Mongoose buffering timeout.
const requireDbConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      message: 'Database is not connected. Please check MONGO_URI in backend/.env.',
    });
  }
  return next();
};

// 5. API Routes (guarded by requireDbConnection)
app.use('/api/auth', requireDbConnection, require('./routes/authRoutes'));
app.use('/api/expenses', requireDbConnection, require('./routes/expenseRoutes'));
app.use('/api/recurring', requireDbConnection, require('./routes/recurringRoutes'));

// 6. 404 Handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// 7. Global Error Handler (turns Mongoose & server errors into clean JSON)
app.use((err, req, res, next) => {
  console.error('API Error:', err.message);

  // Mongoose validation error (e.g., invalid category or negative amount)
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(', ') });
  }

  // Mongoose duplicate key error (e.g., unique email conflict)
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate value: record already exists' });
  }

  // Invalid MongoDB ObjectId cast error
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format' });
  }

  // Fallback for unexpected database disconnection / buffering timeout mid-request
  if (
    mongoose.connection.readyState !== 1 ||
    /buffering timed out|before initial connection/i.test(err.message || '')
  ) {
    return res.status(503).json({
      message: 'Database is not connected. Please check MONGO_URI in backend/.env.',
    });
  }

  return res.status(err.statusCode || 500).json({
    message: err.message || 'Internal server error',
  });
});

// 8. Start the server after attempting the database connection
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
  });
};

startServer();

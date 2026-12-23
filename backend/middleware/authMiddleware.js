const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect Middleware
 * Checks for a valid JWT token in the `Authorization: Bearer <token>` header.
 * If valid, attaches the logged-in user document to `req.user` and calls next().
 */
const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  // 1. Make sure the Authorization header exists and starts with "Bearer "
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Not authorized: no token provided',
    });
  }

  // 2. Make sure JWT_SECRET is configured on the server
  if (!process.env.JWT_SECRET) {
    console.error('Missing JWT_SECRET environment variable');
    return res.status(500).json({
      message: 'Server configuration error',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    // 3. Verify the token signature and expiration
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Fetch the user (excluding password) so routes can use req.user
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        message: 'Not authorized: user account not found',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({
      message: 'Not authorized: invalid or expired token',
    });
  }
};

module.exports = { protect };

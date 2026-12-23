const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

/**
 * Helper to generate a signed JWT containing the user's MongoDB _id.
 */
const generateToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set in backend/.env');
  }
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
};

/**
 * Helper to shape the user object returned to the frontend (never includes password).
 */
const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  monthlyBudget: user.monthlyBudget,
});

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user account and return a JWT token
 * @access  Public
 */
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, monthlyBudget } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Please provide name, email, and password',
      });
    }

    // Check if an account already exists with this email
    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        message: 'An account with this email already exists',
      });
    }

    // Build user payload (use default 25000 if monthlyBudget isn't supplied)
    const userData = {
      name: name.trim(),
      email: normalizedEmail,
      password,
    };

    if (monthlyBudget !== undefined) {
      const parsedBudget = Number(monthlyBudget);
      if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
        return res.status(400).json({
          message: 'Monthly budget must be a non-negative number',
        });
      }
      userData.monthlyBudget = parsedBudget;
    }

    // Password is automatically hashed by the User pre('save') hook
    const user = await User.create(userData);
    const token = generateToken(user._id);

    return res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and return a JWT token
 * @access  Public
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Please provide email and password',
      });
    }

    // Password has `select: false` in the schema, so we opt-in with `.select('+password')`
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
      '+password'
    );

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * @route   PUT /api/auth/budget
 * @desc    Update the logged-in user's monthly budget
 * @access  Private (requires valid JWT)
 */
router.put('/budget', protect, async (req, res, next) => {
  try {
    const parsedBudget = Number(req.body.monthlyBudget);

    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      return res.status(400).json({
        message: 'Please provide a valid non-negative monthlyBudget',
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { monthlyBudget: parsedBudget },
      { returnDocument: 'after', runValidators: true }
    );

    return res.status(200).json({
      message: 'Monthly budget updated',
      user: formatUser(updatedUser),
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

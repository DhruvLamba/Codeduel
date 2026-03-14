/**
 * 🔑 AUTH ROUTES
 * 
 * This file handles user authentication:
 *   POST /api/auth/register → Create new account
 *   POST /api/auth/login    → Login and get token
 *   GET  /api/auth/me       → Get current user profile
 * 
 * What is a Route?
 * ----------------
 * A route maps a URL + HTTP method to a function.
 * 
 * When someone visits: POST /api/auth/register
 * Express runs:        registerUser function
 * 
 * HTTP Methods:
 *   GET    → Read data (get profile)
 *   POST   → Create data (register, login)
 *   PUT    → Update data (edit profile)
 *   DELETE → Delete data (delete account)
 */

const express = require('express');
const router = express.Router();  // Create a router instance
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

/**
 * HELPER: Generate JWT Token
 * --------------------------
 * Creates a token that contains the user's ID.
 * This token is sent to the client and used for authentication.
 * 
 * @param {string} id - MongoDB user ID
 * @returns {string} - JWT token string
 */
const generateToken = (id) => {
  return jwt.sign(
    { id },                          // Payload - data stored in token
    process.env.JWT_SECRET,          // Secret key to sign token
    { expiresIn: '30d' }             // Token expires in 30 days
  );
};

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public (anyone can access)
 * 
 * Request body:
 * {
 *   "username": "coder123",
 *   "email": "coder@email.com",
 *   "password": "secret123"
 * }
 * 
 * Response:
 * {
 *   "_id": "abc123",
 *   "username": "coder123",
 *   "email": "coder@email.com",
 *   "token": "eyJhbGciOiJIUzI1NiIs..."
 * }
 */
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // ======== VALIDATION ========
    
    // Check if all fields are provided
    if (!username || !email || !password) {
      return res.status(400).json({ 
        message: 'Please provide username, email, and password' 
      });
    }

    // Check if user already exists
    const userExists = await User.findOne({ 
      $or: [{ email }, { username }]  // Check both email AND username
    });

    if (userExists) {
      return res.status(400).json({ 
        message: 'User with this email or username already exists' 
      });
    }

    // ======== CREATE USER ========
    
    /**
     * User.create() does:
     * 1. Creates a new user document
     * 2. Runs our pre-save middleware (hashes password)
     * 3. Saves to MongoDB
     * 4. Returns the created user
     */
    const user = await User.create({
      username,
      email,
      password  // Will be hashed by pre-save middleware
    });

    // ======== SEND RESPONSE ========
    
    if (user) {
      res.status(201).json({
        token: generateToken(user._id),
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          wins: user.wins,
          losses: user.losses,
          score: user.rating
        }
      });
    }

  } catch (error) {
    console.error('Register error:', error);
    
    // Handle MongoDB validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ message: messages.join(', ') });
    }
    
    res.status(500).json({ 
      message: 'Server error during registration',
      error: error.message 
    });
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    Login user & get token
 * @access  Public
 * 
 * Request body:
 * {
 *   "email": "coder@email.com",
 *   "password": "secret123"
 * }
 * 
 * How login works:
 * 1. Find user by email
 * 2. Check if password matches (using bcrypt)
 * 3. If yes, generate and send token
 * 4. If no, send error
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if email and password are provided
    if (!email || !password) {
      return res.status(400).json({ 
        message: 'Please provide email and password' 
      });
    }

    /**
     * Find user by email
     * ------------------
     * .select('+password') is needed because in User model
     * we set password: { select: false }
     * 
     * This means password is hidden by default.
     * We need it here to compare with entered password.
     */
    const user = await User.findOne({ email }).select('+password');

    // Check if user exists AND password matches
    if (user && (await user.matchPassword(password))) {
      res.json({
        token: generateToken(user._id),
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          wins: user.wins,
          losses: user.losses,
          score: user.rating
        }
      });
    } else {
      res.status(401).json({ 
        message: 'Invalid email or password' 
      });
    }

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      message: 'Server error during login',
      error: error.message 
    });
  }
});

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged in user
 * @access  Private (requires token)
 * 
 * The 'protect' middleware runs first:
 * 1. Checks for token in headers
 * 2. Verifies token
 * 3. Attaches user to req.user
 * 
 * Then this route handler runs and has access to req.user
 */
router.get('/me', protect, async (req, res) => {
  try {
    // req.user was set by protect middleware
    const user = await User.findById(req.user._id);
    
    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      wins: user.wins,
      losses: user.losses,
      score: user.rating,
      createdAt: user.createdAt
    });
    
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      message: 'Server error getting profile',
      error: error.message 
    });
  }
});

/**
 * @route   PUT /api/auth/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      // Only update fields that were sent
      user.username = req.body.username || user.username;
      user.email = req.body.email || user.email;
      
      // Only update password if provided
      if (req.body.password) {
        user.password = req.body.password;  // Will be hashed by pre-save
      }

      const updatedUser = await user.save();

      res.json({
        _id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email,
        wins: updatedUser.wins,
        losses: updatedUser.losses,
        rating: updatedUser.rating
      });
    } else {
      res.status(404).json({ message: 'User not found' });
    }

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ 
      message: 'Server error updating profile',
      error: error.message 
    });
  }
});

// Export the router to be used in server.js
module.exports = router;

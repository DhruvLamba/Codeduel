/**
 * 🔐 AUTH MIDDLEWARE
 * 
 * What is Middleware?
 * -------------------
 * Middleware is like a security guard at a building entrance.
 * Before you enter (access a route), the guard checks your ID (token).
 * 
 * Flow:
 *   Request → [Middleware Check] → Route Handler
 *                   ↓
 *            No token? → 401 Unauthorized
 * 
 * What is JWT (JSON Web Token)?
 * -----------------------------
 * JWT is like a digital ID card that proves who you are.
 * 
 * When you log in:
 *   1. Server creates a JWT with your user ID inside
 *   2. Server sends JWT to you
 *   3. You send JWT with every request (in the header)
 *   4. Server verifies JWT and knows who you are
 * 
 * JWT Structure (3 parts separated by dots):
 *   xxxxx.yyyyy.zzzzz
 *   Header.Payload.Signature
 * 
 *   - Header: Algorithm used
 *   - Payload: Your data (user ID, email, etc.)
 *   - Signature: Ensures token wasn't tampered with
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * PROTECT MIDDLEWARE
 * ------------------
 * Use this on routes that require the user to be logged in.
 * 
 * Usage in routes:
 *   router.get('/profile', protect, (req, res) => {
 *     // Only runs if user has valid token
 *     // req.user contains the logged-in user's data
 *   });
 */
const protect = async (req, res, next) => {
  let token;

  /**
   * Where is the token sent?
   * ------------------------
   * In the HTTP headers, specifically:
   *   Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR...
   * 
   * "Bearer" is just a convention that says "this is a bearer token"
   * The actual token comes after the space
   */
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Extract token from "Bearer xxxxx"
      token = req.headers.authorization.split(' ')[1];

      /**
       * jwt.verify() does two things:
       * 1. Checks if token signature is valid (not tampered)
       * 2. Checks if token is not expired
       * 
       * If valid, returns the payload (the data we encoded)
       */
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      /**
       * Find the user and attach to request
       * -----------------------------------
       * decoded.id = the user ID we stored when creating the token
       * 
       * .select('-password') = get all fields EXCEPT password
       * (We never send passwords, even hashed ones)
       */
      req.user = await User.findById(decoded.id).select('-password');

      // User found and valid, continue to the route
      next();

    } catch (error) {
      console.error('Token verification failed:', error.message);
      
      // Common errors:
      // - TokenExpiredError: Token has expired
      // - JsonWebTokenError: Token is invalid/tampered
      res.status(401).json({ 
        message: 'Not authorized, token failed',
        error: error.message 
      });
    }
  }

  // No token in headers
  if (!token) {
    res.status(401).json({ 
      message: 'Not authorized, no token provided' 
    });
  }
};

/**
 * ADMIN MIDDLEWARE (Optional - for future use)
 * ---------------------------------------------
 * Use after protect middleware to check if user is admin.
 * 
 * Usage:
 *   router.delete('/user/:id', protect, admin, deleteUser);
 */
const admin = (req, res, next) => {
  if (req.user && req.user.isAdmin) {
    next();
  } else {
    res.status(403).json({ 
      message: 'Not authorized as admin' 
    });
  }
};

module.exports = { protect, admin };

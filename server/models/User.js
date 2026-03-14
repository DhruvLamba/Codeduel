/**
 * 👤 USER MODEL
 * 
 * What is a Model?
 * ----------------
 * A model is a blueprint for data in MongoDB.
 * It defines:
 *   - What fields exist (username, email, password)
 *   - What type each field is (String, Number, Boolean)
 *   - Validation rules (required, unique, minlength)
 * 
 * Real-world analogy:
 * -------------------
 * Think of a schema like a form template:
 *   - "Name: ________" (required, text)
 *   - "Age: ____" (required, number)
 * 
 * The schema enforces that every user has these fields.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Define the schema (blueprint)
const userSchema = new mongoose.Schema({
  
  // Username - must be unique
  username: {
    type: String,
    required: [true, 'Username is required'],  // Custom error message
    unique: true,                               // No duplicates allowed
    trim: true,                                 // Remove whitespace
    minlength: [3, 'Username must be at least 3 characters'],
    maxlength: [20, 'Username cannot exceed 20 characters']
  },
  
  // Email - must be unique and valid format
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,  // Convert to lowercase before saving
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  
  // Password - will be hashed before saving
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false  // Don't include password when querying users
  },
  
  // Stats for leaderboard
  wins: {
    type: Number,
    default: 0
  },
  
  losses: {
    type: Number,
    default: 0
  },
  
  rating: {
    type: Number,
    default: 1000  // Starting ELO rating
  },
  
  // When the account was created
  createdAt: {
    type: Date,
    default: Date.now
  }
});

/**
 * PRE-SAVE MIDDLEWARE (Hook)
 * -------------------------
 * This runs BEFORE saving a user to the database.
 * 
 * What is password hashing?
 * ------------------------
 * We NEVER store plain text passwords!
 * 
 * Plain:  "password123"
 * Hashed: "$2a$10$N9qo8uLOickgx2ZMRZoMye..."
 * 
 * Even if database is hacked, hackers can't see real passwords.
 * bcrypt is a one-way function - can't reverse the hash.
 */
userSchema.pre('save', async function() {
  // Only hash if password was modified (not on every save)
  if (!this.isModified('password')) {
    return;
  }
  
  // Generate a "salt" - random data added to password before hashing
  // Higher number = more secure but slower (10 is standard)
  const salt = await bcrypt.genSalt(10);
  
  // Hash the password with the salt
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * INSTANCE METHOD: Compare passwords
 * ----------------------------------
 * Used during login to check if entered password matches stored hash.
 * 
 * How it works:
 *   1. User enters "password123"
 *   2. bcrypt hashes it the same way
 *   3. Compares with stored hash
 *   4. Returns true/false
 */
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Create and export the model
// mongoose.model('User', userSchema) → creates a "users" collection in MongoDB
module.exports = mongoose.model('User', userSchema);

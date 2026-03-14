/**
 * 🧩 PROBLEM MODEL
 * 
 * This stores the coding problems that players will solve.
 * 
 * Each problem has:
 *   - Title and description
 *   - Difficulty level
 *   - Test cases (input/output pairs)
 *   - Starter code template
 * 
 * Example Problem:
 * {
 *   title: "Two Sum",
 *   description: "Given an array of integers...",
 *   difficulty: "easy",
 *   testCases: [
 *     { input: "[2,7,11,15], 9", output: "[0,1]" }
 *   ]
 * }
 */

const mongoose = require('mongoose');

// Test case sub-schema
const testCaseSchema = new mongoose.Schema({
  input: {
    type: String,
    required: true
  },
  expectedOutput: {
    type: String,
    required: true
  },
  isHidden: {
    type: Boolean,
    default: false  // Hidden test cases aren't shown to users
  }
});

const problemSchema = new mongoose.Schema({
  
  // Problem title
  title: {
    type: String,
    required: [true, 'Problem title is required'],
    trim: true
  },
  
  // Full problem description (can include examples)
  description: {
    type: String,
    required: [true, 'Problem description is required']
  },
  
  // Difficulty level
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],  // Only these values allowed
    default: 'easy'
  },
  
  // Test cases for validation
  testCases: [testCaseSchema],
  
  // Starter code template (what players see initially)
  starterCode: {
    type: String,
    default: '// Write your solution here\nfunction solution(input) {\n  \n}'
  },
  
  // Time limit in seconds
  timeLimit: {
    type: Number,
    default: 300  // 5 minutes
  },
  
  // Tags for categorization
  tags: [{
    type: String,
    trim: true
  }],
  
  // How many times this problem has been used
  timesPlayed: {
    type: Number,
    default: 0
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
});

/**
 * STATIC METHOD: Get random problem
 * ---------------------------------
 * Static methods are called on the Model itself, not instances.
 * 
 * Usage: Problem.getRandomProblem('easy')
 * 
 * This uses MongoDB's $sample aggregation to randomly pick a problem.
 */
problemSchema.statics.getRandomProblem = async function(difficulty = null) {
  const matchStage = difficulty ? { difficulty } : {};
  
  const problems = await this.aggregate([
    { $match: matchStage },      // Filter by difficulty if specified
    { $sample: { size: 1 } }     // Randomly pick 1
  ]);
  
  return problems[0] || null;
};

module.exports = mongoose.model('Problem', problemSchema);

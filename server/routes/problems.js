/**
 * 🧩 PROBLEMS ROUTES
 * 
 * This file handles coding problem management:
 *   GET  /api/problems         → Get all problems
 *   GET  /api/problems/:id     → Get single problem
 *   POST /api/problems         → Create problem (admin only)
 *   GET  /api/problems/random  → Get random problem for duel
 * 
 * =====================================================
 * 📚 CONCEPT: Route Parameters
 * =====================================================
 * 
 * When you see :id in a route, it's a parameter:
 *   /api/problems/abc123
 *   
 * In your code:
 *   req.params.id === "abc123"
 * 
 * This lets you create dynamic routes!
 */

const express = require('express');
const router = express.Router();
const Problem = require('../models/Problem');
const { protect, adminOnly } = require('../middleware/authMiddleware');

/**
 * @route   GET /api/problems
 * @desc    Get all problems (with optional filters)
 * @access  Public
 * 
 * Query parameters:
 *   ?difficulty=easy       → filter by difficulty
 *   ?limit=10              → limit results
 *   ?page=2                → pagination
 * 
 * Example: /api/problems?difficulty=easy&limit=5
 */
router.get('/', async (req, res) => {
  try {
    const { difficulty, limit = 20, page = 1 } = req.query;
    
    // Build filter object
    const filter = {};
    if (difficulty) {
      filter.difficulty = difficulty;
    }
    
    /**
     * PAGINATION EXPLAINED:
     * 
     * limit = how many items per page
     * skip = how many items to skip
     * 
     * Page 1: skip 0, limit 20  → items 1-20
     * Page 2: skip 20, limit 20 → items 21-40
     * Page 3: skip 40, limit 20 → items 41-60
     * 
     * Formula: skip = (page - 1) * limit
     */
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Find problems with filter, pagination, and sorting
    const problems = await Problem.find(filter)
      .select('-testCases')  // Don't send test cases (hide solutions!)
      .sort({ createdAt: -1 })  // Newest first
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination info
    const total = await Problem.countDocuments(filter);
    
    res.json({
      problems,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
    
  } catch (error) {
    console.error('Error fetching problems:', error);
    res.status(500).json({ message: 'Server error fetching problems' });
  }
});

/**
 * @route   GET /api/problems/random
 * @desc    Get a random problem (used for duels)
 * @access  Public
 * 
 * MongoDB doesn't have a built-in "random" query.
 * Solution: Count documents, generate random number, skip that many.
 */
router.get('/random', async (req, res) => {
  try {
    const { difficulty } = req.query;
    
    const filter = {};
    if (difficulty) {
      filter.difficulty = difficulty;
    }
    
    // Count matching problems
    const count = await Problem.countDocuments(filter);
    
    if (count === 0) {
      return res.status(404).json({ message: 'No problems found' });
    }
    
    // Generate random index
    const randomIndex = Math.floor(Math.random() * count);
    
    // Get random problem
    const problem = await Problem.findOne(filter)
      .skip(randomIndex);
    
    res.json(problem);
    
  } catch (error) {
    console.error('Error fetching random problem:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   GET /api/problems/:id
 * @desc    Get single problem by ID
 * @access  Public
 * 
 * :id is a route parameter
 * If URL is /api/problems/abc123
 * Then req.params.id === "abc123"
 */
router.get('/:id', async (req, res) => {
  try {
    const problem = await Problem.findById(req.params.id);
    
    if (!problem) {
      return res.status(404).json({ message: 'Problem not found' });
    }
    
    // Hide hidden test cases from response
    const visibleTestCases = problem.testCases.filter(tc => !tc.isHidden);
    
    res.json({
      ...problem.toObject(),
      testCases: visibleTestCases
    });
    
  } catch (error) {
    // Check if error is invalid ObjectId format
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ message: 'Invalid problem ID format' });
    }
    console.error('Error fetching problem:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @route   POST /api/problems
 * @desc    Create a new problem
 * @access  Private/Admin
 * 
 * Request body:
 * {
 *   "title": "Two Sum",
 *   "description": "Given an array...",
 *   "difficulty": "easy",
 *   "testCases": [
 *     { "input": "[2,7], 9", "expectedOutput": "[0,1]" }
 *   ],
 *   "starterCode": "function twoSum(nums, target) { }"
 * }
 */
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, difficulty, testCases, starterCode, constraints, hints } = req.body;
    
    // Validation
    if (!title || !description || !testCases || testCases.length === 0) {
      return res.status(400).json({ 
        message: 'Please provide title, description, and at least one test case' 
      });
    }
    
    // Create problem
    const problem = await Problem.create({
      title,
      description,
      difficulty: difficulty || 'easy',
      testCases,
      starterCode: starterCode || '',
      constraints: constraints || [],
      hints: hints || [],
      createdBy: req.user._id  // From auth middleware
    });
    
    res.status(201).json({
      message: 'Problem created successfully',
      problem
    });
    
  } catch (error) {
    console.error('Error creating problem:', error);
    res.status(500).json({ message: 'Server error creating problem' });
  }
});

/**
 * @route   POST /api/problems/seed
 * @desc    Add sample problems to database (for development)
 * @access  Public (remove in production!)
 */
router.post('/seed', async (req, res) => {
  try {
    // Sample problems for testing
    const sampleProblems = [
      {
        title: 'Two Sum',
        description: `Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.

You may assume that each input would have exactly one solution, and you may not use the same element twice.

You can return the answer in any order.

**Example 1:**
Input: nums = [2,7,11,15], target = 9
Output: [0,1]
Explanation: Because nums[0] + nums[1] == 9, we return [0, 1].

**Example 2:**
Input: nums = [3,2,4], target = 6
Output: [1,2]`,
        difficulty: 'easy',
        testCases: [
          { input: 'nums = [2,7,11,15], target = 9', expectedOutput: '[0,1]', isHidden: false },
          { input: 'nums = [3,2,4], target = 6', expectedOutput: '[1,2]', isHidden: false },
          { input: 'nums = [3,3], target = 6', expectedOutput: '[0,1]', isHidden: true }
        ],
        starterCode: `function twoSum(nums, target) {
  // Your code here
  
}`,
        constraints: [
          '2 <= nums.length <= 10^4',
          '-10^9 <= nums[i] <= 10^9',
          '-10^9 <= target <= 10^9'
        ],
        hints: [
          'A brute force approach would be to check every pair',
          'Can you use a hash map to solve this in O(n) time?'
        ]
      },
      {
        title: 'Reverse String',
        description: `Write a function that reverses a string. The input string is given as an array of characters.

You must do this by modifying the input array in-place with O(1) extra memory.

**Example 1:**
Input: s = ["h","e","l","l","o"]
Output: ["o","l","l","e","h"]

**Example 2:**
Input: s = ["H","a","n","n","a","h"]
Output: ["h","a","n","n","a","H"]`,
        difficulty: 'easy',
        testCases: [
          { input: 's = ["h","e","l","l","o"]', expectedOutput: '["o","l","l","e","h"]', isHidden: false },
          { input: 's = ["H","a","n","n","a","h"]', expectedOutput: '["h","a","n","n","a","H"]', isHidden: false }
        ],
        starterCode: `function reverseString(s) {
  // Your code here
  
}`,
        constraints: [
          '1 <= s.length <= 10^5',
          's[i] is a printable ascii character'
        ],
        hints: [
          'Use two pointers',
          'Swap characters from both ends moving towards center'
        ]
      },
      {
        title: 'Valid Palindrome',
        description: `A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.

Given a string s, return true if it is a palindrome, or false otherwise.

**Example 1:**
Input: s = "A man, a plan, a canal: Panama"
Output: true
Explanation: "amanaplanacanalpanama" is a palindrome.

**Example 2:**
Input: s = "race a car"
Output: false
Explanation: "raceacar" is not a palindrome.`,
        difficulty: 'easy',
        testCases: [
          { input: 's = "A man, a plan, a canal: Panama"', expectedOutput: 'true', isHidden: false },
          { input: 's = "race a car"', expectedOutput: 'false', isHidden: false },
          { input: 's = " "', expectedOutput: 'true', isHidden: true }
        ],
        starterCode: `function isPalindrome(s) {
  // Your code here
  
}`,
        constraints: [
          '1 <= s.length <= 2 * 10^5',
          's consists only of printable ASCII characters'
        ],
        hints: [
          'First, clean the string by removing non-alphanumeric characters',
          'Then compare it with its reverse'
        ]
      },
      {
        title: 'FizzBuzz',
        description: `Given an integer n, return a string array answer (1-indexed) where:

- answer[i] == "FizzBuzz" if i is divisible by 3 and 5.
- answer[i] == "Fizz" if i is divisible by 3.
- answer[i] == "Buzz" if i is divisible by 5.
- answer[i] == i (as a string) if none of the above conditions are true.

**Example 1:**
Input: n = 3
Output: ["1","2","Fizz"]

**Example 2:**
Input: n = 5
Output: ["1","2","Fizz","4","Buzz"]

**Example 3:**
Input: n = 15
Output: ["1","2","Fizz","4","Buzz","Fizz","7","8","Fizz","Buzz","11","Fizz","13","14","FizzBuzz"]`,
        difficulty: 'easy',
        testCases: [
          { input: 'n = 3', expectedOutput: '["1","2","Fizz"]', isHidden: false },
          { input: 'n = 5', expectedOutput: '["1","2","Fizz","4","Buzz"]', isHidden: false },
          { input: 'n = 15', expectedOutput: '["1","2","Fizz","4","Buzz","Fizz","7","8","Fizz","Buzz","11","Fizz","13","14","FizzBuzz"]', isHidden: true }
        ],
        starterCode: `function fizzBuzz(n) {
  // Your code here
  
}`,
        constraints: ['1 <= n <= 10^4'],
        hints: [
          'Check divisibility by both 3 and 5 first',
          'Use the modulo operator %'
        ]
      },
      {
        title: 'Maximum Subarray',
        description: `Given an integer array nums, find the subarray with the largest sum, and return its sum.

**Example 1:**
Input: nums = [-2,1,-3,4,-1,2,1,-5,4]
Output: 6
Explanation: The subarray [4,-1,2,1] has the largest sum 6.

**Example 2:**
Input: nums = [1]
Output: 1
Explanation: The subarray [1] has the largest sum 1.

**Example 3:**
Input: nums = [5,4,-1,7,8]
Output: 23
Explanation: The subarray [5,4,-1,7,8] has the largest sum 23.`,
        difficulty: 'medium',
        testCases: [
          { input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]', expectedOutput: '6', isHidden: false },
          { input: 'nums = [1]', expectedOutput: '1', isHidden: false },
          { input: 'nums = [5,4,-1,7,8]', expectedOutput: '23', isHidden: true }
        ],
        starterCode: `function maxSubArray(nums) {
  // Your code here
  
}`,
        constraints: [
          '1 <= nums.length <= 10^5',
          '-10^4 <= nums[i] <= 10^4'
        ],
        hints: [
          'Think about Kadane\'s algorithm',
          'Keep track of current sum and max sum seen so far'
        ]
      }
    ];
    
    // Clear existing problems and insert new ones
    await Problem.deleteMany({});
    await Problem.insertMany(sampleProblems);
    
    res.json({
      message: `Successfully added ${sampleProblems.length} sample problems`,
      count: sampleProblems.length
    });
    
  } catch (error) {
    console.error('Error seeding problems:', error);
    res.status(500).json({ message: 'Error seeding problems' });
  }
});

module.exports = router;

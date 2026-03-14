/**
 * 🌱 SEED PROBLEMS
 * 
 * Run this script to add sample coding problems to the database.
 * Command: node scripts/seedProblems.js
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Problem = require('../models/Problem');

const problems = [
  {
    title: 'Two Sum',
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input would have exactly one solution, and you may not use the same element twice.',
    difficulty: 'easy',
    examples: [
      {
        input: 'nums = [2,7,11,15], target = 9',
        output: '[0,1]',
        explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].'
      },
      {
        input: 'nums = [3,2,4], target = 6',
        output: '[1,2]'
      }
    ],
    testCases: [
      { input: '[[2,7,11,15], 9]', expectedOutput: '[0,1]' },
      { input: '[[3,2,4], 6]', expectedOutput: '[1,2]' },
      { input: '[[3,3], 6]', expectedOutput: '[0,1]' }
    ],
    starterCode: 'function twoSum(nums, target) {\n  // Your code here\n  \n}',
    timeLimit: 1000
  },
  {
    title: 'Reverse String',
    description: 'Write a function that reverses a string. The input string is given as an array of characters. You must do this by modifying the input array in-place with O(1) extra memory.',
    difficulty: 'easy',
    examples: [
      {
        input: 's = ["h","e","l","l","o"]',
        output: '["o","l","l","e","h"]'
      },
      {
        input: 's = ["H","a","n","n","a","h"]',
        output: '["h","a","n","n","a","H"]'
      }
    ],
    testCases: [
      { input: '[["h","e","l","l","o"]]', expectedOutput: '["o","l","l","e","h"]' },
      { input: '[["H","a","n","n","a","h"]]', expectedOutput: '["h","a","n","n","a","H"]' }
    ],
    starterCode: 'function reverseString(s) {\n  // Your code here\n  \n}',
    timeLimit: 1000
  },
  {
    title: 'Valid Palindrome',
    description: 'A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward. Alphanumeric characters include letters and numbers. Given a string s, return true if it is a palindrome, or false otherwise.',
    difficulty: 'easy',
    examples: [
      {
        input: 's = "A man, a plan, a canal: Panama"',
        output: 'true',
        explanation: '"amanaplanacanalpanama" is a palindrome.'
      },
      {
        input: 's = "race a car"',
        output: 'false',
        explanation: '"raceacar" is not a palindrome.'
      }
    ],
    testCases: [
      { input: '["A man, a plan, a canal: Panama"]', expectedOutput: 'true' },
      { input: '["race a car"]', expectedOutput: 'false' },
      { input: '[" "]', expectedOutput: 'true' }
    ],
    starterCode: 'function isPalindrome(s) {\n  // Your code here\n  \n}',
    timeLimit: 1000
  },
  {
    title: 'FizzBuzz',
    description: 'Given an integer n, return a string array answer (1-indexed) where: answer[i] == "FizzBuzz" if i is divisible by 3 and 5, answer[i] == "Fizz" if i is divisible by 3, answer[i] == "Buzz" if i is divisible by 5, answer[i] == i (as a string) if none of the above conditions are true.',
    difficulty: 'easy',
    examples: [
      {
        input: 'n = 3',
        output: '["1","2","Fizz"]'
      },
      {
        input: 'n = 5',
        output: '["1","2","Fizz","4","Buzz"]'
      },
      {
        input: 'n = 15',
        output: '["1","2","Fizz","4","Buzz","Fizz","7","8","Fizz","Buzz","11","Fizz","13","14","FizzBuzz"]'
      }
    ],
    testCases: [
      { input: '[3]', expectedOutput: '["1","2","Fizz"]' },
      { input: '[5]', expectedOutput: '["1","2","Fizz","4","Buzz"]' },
      { input: '[15]', expectedOutput: '["1","2","Fizz","4","Buzz","Fizz","7","8","Fizz","Buzz","11","Fizz","13","14","FizzBuzz"]' }
    ],
    starterCode: 'function fizzBuzz(n) {\n  // Your code here\n  \n}',
    timeLimit: 1000
  },
  {
    title: 'Maximum Subarray',
    description: 'Given an integer array nums, find the subarray with the largest sum, and return its sum.',
    difficulty: 'medium',
    examples: [
      {
        input: 'nums = [-2,1,-3,4,-1,2,1,-5,4]',
        output: '6',
        explanation: 'The subarray [4,-1,2,1] has the largest sum 6.'
      },
      {
        input: 'nums = [1]',
        output: '1'
      },
      {
        input: 'nums = [5,4,-1,7,8]',
        output: '23',
        explanation: 'The subarray [5,4,-1,7,8] has the largest sum 23.'
      }
    ],
    testCases: [
      { input: '[[-2,1,-3,4,-1,2,1,-5,4]]', expectedOutput: '6' },
      { input: '[[1]]', expectedOutput: '1' },
      { input: '[[5,4,-1,7,8]]', expectedOutput: '23' }
    ],
    starterCode: 'function maxSubArray(nums) {\n  // Your code here\n  \n}',
    timeLimit: 1000
  }
];

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('📦 Connected to MongoDB');

    // Clear existing problems
    await Problem.deleteMany({});
    console.log('🗑️  Cleared existing problems');

    // Insert new problems
    await Problem.insertMany(problems);
    console.log(`✅ Seeded ${problems.length} problems`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();

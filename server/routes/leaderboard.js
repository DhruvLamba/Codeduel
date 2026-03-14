/**
 * 🏆 LEADERBOARD ROUTES
 * 
 * This file handles leaderboard functionality using Redis:
 *   GET /api/leaderboard → Get top players
 * 
 * WHY REDIS FOR LEADERBOARD?
 * ==========================
 * 
 * Redis Sorted Sets are PERFECT for leaderboards:
 * 
 * Traditional SQL approach:
 *   SELECT * FROM users ORDER BY score DESC LIMIT 100
 *   - Gets slower as table grows
 *   - Full table scan needed
 * 
 * Redis Sorted Set approach:
 *   ZREVRANGE leaderboard 0 99 WITHSCORES
 *   - O(log(N)) complexity
 *   - Lightning fast even with millions of users
 * 
 * REDIS COMMANDS USED:
 * - ZADD: Add/update user's score
 * - ZREVRANGE: Get top N users (highest first)
 * - ZRANK: Get a user's rank
 */

const express = require('express');
const router = express.Router();
const redis = require('redis');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

// Create Redis client
let redisClient;

async function connectRedis() {
  if (!redisClient) {
    redisClient = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379'
    });
    
    redisClient.on('error', (err) => {
      console.error('Redis error:', err);
    });
    
    await redisClient.connect();
    console.log('📮 Redis connected');
  }
  return redisClient;
}

// Initialize Redis connection
connectRedis().catch(console.error);

/**
 * @route   GET /api/leaderboard
 * @desc    Get top players and current user's rank
 * @access  Private (must be logged in)
 */
router.get('/', protect, async (req, res) => {
  try {
    const client = await connectRedis();
    
    // Get top 100 players from Redis sorted set
    // ZRANGE with REV option gets highest scores first
    const topPlayers = await client.zRangeWithScores('leaderboard', 0, 99, {
      REV: true  // Reverse order (highest first)
    });
    
    // Format the response
    const leaderboard = topPlayers.map((entry, index) => ({
      rank: index + 1,
      oderId: entry.value,
      score: entry.score,
      username: entry.value.split(':')[1] || 'Unknown'  // We store as oderId:username
    }));
    
    // Get current user's rank
    const userKey = `${req.user._id}:${req.user.username}`;
    const myRank = await client.zRevRank('leaderboard', userKey);
    
    res.json({
      leaderboard,
      myRank: myRank !== null ? myRank + 1 : null  // Convert 0-indexed to 1-indexed
    });
    
  } catch (err) {
    console.error('Leaderboard error:', err);
    
    // Fallback to MongoDB if Redis fails
    try {
      const users = await User.find()
        .select('username score')
        .sort({ score: -1 })
        .limit(100);
      
      const leaderboard = users.map((user, index) => ({
        rank: index + 1,
        oderId: user._id,
        username: user.username,
        score: user.score
      }));
      
      // Find current user's rank
      const myRank = users.findIndex(u => u._id.toString() === req.user._id.toString()) + 1;
      
      res.json({
        leaderboard,
        myRank: myRank || null
      });
    } catch (mongoErr) {
      res.status(500).json({ message: 'Failed to fetch leaderboard' });
    }
  }
});

/**
 * @route   POST /api/leaderboard/update
 * @desc    Update a player's score (called after duel ends)
 * @access  Private
 */
router.post('/update', protect, async (req, res) => {
  try {
    const { oderId, username, score } = req.body;
    const client = await connectRedis();
    
    // Use ZADD to add/update score
    // Key format: oderId:username (so we can display username)
    const userKey = `${oderId}:${username}`;
    await client.zAdd('leaderboard', { score, value: userKey });
    
    // Also update in MongoDB for persistence
    await User.findByIdAndUpdate(oderId, { $inc: { score: score } });
    
    res.json({ message: 'Score updated' });
  } catch (err) {
    console.error('Update score error:', err);
    res.status(500).json({ message: 'Failed to update score' });
  }
});

module.exports = router;

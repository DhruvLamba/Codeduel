/**
 * 🎮 DUEL HANDLER - THE HEART OF CODEDUEL
 * 
 * This file contains ALL real-time game logic.
 * 
 * =====================================================
 * 📚 CONCEPT: How Socket.io Works
 * =====================================================
 * 
 * Think of it like a phone call vs text message:
 * 
 * REST API (text message):
 *   - You send a message
 *   - You wait for reply
 *   - Connection ends
 *   - You have to send another message to get updates
 * 
 * Socket.io (phone call):
 *   - You connect once
 *   - Line stays open
 *   - Both sides can talk anytime
 *   - Perfect for real-time games!
 * 
 * =====================================================
 * 📚 CONCEPT: What is a Socket?
 * =====================================================
 * 
 * A socket represents ONE connected user.
 * When a user opens your website:
 *   1. Their browser creates a socket connection
 *   2. Server assigns them a unique socket.id
 *   3. Now you can send messages back and forth
 * 
 * Example:
 *   User A connects → socket.id = "abc123"
 *   User B connects → socket.id = "xyz789"
 * 
 * =====================================================
 * 📚 CONCEPT: What is a Room?
 * =====================================================
 * 
 * A room is like a WhatsApp group for sockets.
 * 
 * Without rooms:
 *   io.emit('message', data)  → ALL connected users receive it
 * 
 * With rooms:
 *   io.to('room-123').emit('message', data)  → Only users in room-123 receive it
 * 
 * Perfect for 1v1 duels - each duel is its own room!
 * 
 * =====================================================
 * 📚 CONCEPT: Events
 * =====================================================
 * 
 * Socket.io uses events (like button clicks):
 * 
 * Client SENDS:     socket.emit('eventName', data)
 * Server LISTENS:   socket.on('eventName', (data) => { ... })
 * 
 * And vice versa!
 * 
 * Our events:
 *   'create-room'     → Player 1 creates a room
 *   'join-room'       → Player 2 joins with room code
 *   'start-duel'      → Both players ready, game begins
 *   'submit-solution' → A player submits their code
 *   'duel-result'     → Server announces the winner
 */

// Store active rooms and their data
// This is in-memory storage - resets when server restarts
// For production, you'd use Redis
const rooms = {};

/**
 * Generate a random 6-character room code
 * Example: "ABC123", "XYZ789"
 * 
 * @returns {string} Random room code
 */
function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/**
 * Main handler function
 * This is called from server.js with the io instance
 * 
 * @param {Server} io - The Socket.io server instance
 */
module.exports = function(io) {
  
  /**
   * 'connection' event fires when a new user connects
   * The `socket` parameter represents that specific user
   */
  io.on('connection', (socket) => {
    console.log(`✅ User connected: ${socket.id}`);
    
    // ==================== CREATE ROOM ====================
    /**
     * Player 1 wants to create a new room
     * 
     * Flow:
     * 1. Generate unique room code
     * 2. Create room in our storage
     * 3. Add player to the Socket.io room
     * 4. Send room code back to player
     * 
     * Client sends:  { username: "player1" }
     * Server sends:  { roomCode: "ABC123", message: "Room created!" }
     */
    socket.on('create-room', (data) => {
      const { username } = data;
      const roomCode = generateRoomCode();
      
      // Create room data structure
      rooms[roomCode] = {
        code: roomCode,
        players: [
          {
            id: socket.id,
            username: username,
            ready: false,
            submitted: false,
            score: 0
          }
        ],
        problem: null,       // Will be set when duel starts
        startTime: null,
        status: 'waiting'    // waiting, in-progress, completed
      };
      
      // Join the Socket.io room
      // This is like subscribing to a channel
      socket.join(roomCode);
      
      // Store room code on socket for easy access
      socket.roomCode = roomCode;
      socket.username = username;
      
      console.log(`🏠 Room ${roomCode} created by ${username}`);
      
      // Send confirmation back to the player
      socket.emit('room-created', {
        roomCode: roomCode,
        message: `Room ${roomCode} created! Share this code with your opponent.`
      });
    });
    
    // ==================== JOIN ROOM ====================
    /**
     * Player 2 wants to join an existing room
     * 
     * Flow:
     * 1. Check if room exists
     * 2. Check if room isn't full
     * 3. Add player to room
     * 4. Notify all players in room
     * 
     * Client sends:  { roomCode: "ABC123", username: "player2" }
     * Server sends:  Success or error message
     */
    socket.on('join-room', async (data) => {
      const { roomCode, username } = data;
      
      // Check if room exists
      if (!rooms[roomCode]) {
        socket.emit('error', { message: 'Room not found! Check the code.' });
        return;
      }
      
      const room = rooms[roomCode];
      
      // Check if room is full (max 2 players)
      if (room.players.length >= 2) {
        socket.emit('error', { message: 'Room is full!' });
        return;
      }
      
      // Check if game already started
      if (room.status !== 'waiting') {
        socket.emit('error', { message: 'Game already in progress!' });
        return;
      }
      
      // Add player to room
      room.players.push({
        id: socket.id,
        username: username,
        ready: false,
        submitted: false,
        score: 0
      });
      
      // Join the Socket.io room
      socket.join(roomCode);
      socket.roomCode = roomCode;
      socket.username = username;
      
      console.log(`👋 ${username} joined room ${roomCode}`);
      
      // Notify the player who joined
      socket.emit('room-joined', {
        roomCode: roomCode,
        players: room.players.map(p => p.username),
        message: `You joined room ${roomCode}`
      });
      
      /**
       * Notify ALL other players in the room
       * socket.to(room) sends to everyone EXCEPT the sender
       * io.to(room) sends to EVERYONE including sender
       */
      socket.to(roomCode).emit('player-joined', {
        username: username,
        players: room.players.map(p => p.username),
        message: `${username} joined the room!`
      });
      
      // If room is full, AUTO-START the duel!
      if (room.players.length === 2) {
        console.log(`🎮 Room ${roomCode} is full - starting duel automatically!`);
        await startDuel(io, roomCode);
      }
    });
    
    // ==================== PLAYER READY ====================
    /**
     * Player clicks "Ready" button
     * When both players are ready, the duel starts
     */
    socket.on('player-ready', async () => {
      const roomCode = socket.roomCode;
      if (!roomCode || !rooms[roomCode]) return;
      
      const room = rooms[roomCode];
      
      // Find this player and mark as ready
      const player = room.players.find(p => p.id === socket.id);
      if (player) {
        player.ready = true;
        console.log(`✋ ${player.username} is ready in room ${roomCode}`);
        
        // Notify everyone
        io.to(roomCode).emit('player-ready-update', {
          username: player.username,
          players: room.players.map(p => ({
            username: p.username,
            ready: p.ready
          }))
        });
        
        // Check if ALL players are ready
        const allReady = room.players.length === 2 && 
                         room.players.every(p => p.ready);
        
        if (allReady) {
          // Start the duel!
          await startDuel(io, roomCode);
        }
      }
    });
    
    // ==================== RUN CODE (Test) ====================
    /**
     * Player wants to test their code against sample test cases
     * This doesn't count as a submission - just for testing
     */
    socket.on('run-code', (data) => {
      const { code, language } = data;
      const roomCode = socket.roomCode;
      
      if (!roomCode || !rooms[roomCode]) return;
      
      const room = rooms[roomCode];
      const player = room.players.find(p => p.id === socket.id);
      
      if (!player) return;
      
      console.log(`🧪 ${player.username} running code in room ${roomCode}`);
      
      // Run against sample test cases (non-hidden ones)
      const sampleTestCases = room.problem?.testCases?.filter(tc => !tc.isHidden) || [];
      const results = sampleTestCases.map((tc, idx) => {
        // Simulated test result - in production, execute code in sandbox
        const passed = code.includes('return') && code.length > 30;
        return {
          testCase: idx + 1,
          input: tc.input,
          expected: tc.expectedOutput,
          actual: passed ? tc.expectedOutput : 'undefined',
          passed: passed
        };
      });
      
      const passedCount = results.filter(r => r.passed).length;
      
      socket.emit('run-result', {
        message: `✅ ${passedCount}/${results.length} test cases passed`,
        results: results,
        passedCount: passedCount,
        totalCount: results.length
      });
    });

    // ==================== SUBMIT SOLUTION ====================
    /**
     * Player submits their code
     * 
     * The server:
     * 1. Receives the code
     * 2. Runs test cases (simplified for now)
     * 3. Determines if solution is correct
     * 4. If correct, player wins!
     */
    socket.on('submit-solution', (data) => {
      const { code } = data;
      const roomCode = socket.roomCode;
      
      if (!roomCode || !rooms[roomCode]) return;
      
      const room = rooms[roomCode];
      const player = room.players.find(p => p.id === socket.id);
      
      if (!player || player.submitted) return;  // Already submitted
      
      console.log(`📝 ${player.username} submitted solution in room ${roomCode}`);
      
      // Mark as submitted
      player.submitted = true;
      player.submittedCode = code;
      player.submitTime = Date.now();
      
      /**
       * 🧪 TEST CASE VALIDATION
       * 
       * In a real app, you'd run the code in a sandbox (like Docker)
       * For now, we'll simulate with a simple check
       * 
       * TODO: Implement actual code execution with:
       * - Docker containers for isolation
       * - Time limits
       * - Memory limits
       */
      const testResult = runTestCases(code, room.problem);
      
      if (testResult.passed) {
        // Player solved it correctly!
        player.score = calculateScore(room.startTime);
        
        // Notify everyone about the winner
        io.to(roomCode).emit('duel-result', {
          winner: player.username,
          message: `🏆 ${player.username} wins!`,
          timeTaken: Math.floor((Date.now() - room.startTime) / 1000),
          scores: room.players.map(p => ({
            username: p.username,
            score: p.score
          }))
        });
        
        room.status = 'completed';
        
      } else {
        // Wrong answer - notify only the player
        socket.emit('submission-result', {
          passed: false,
          message: `❌ Wrong answer. ${testResult.passedCount}/${testResult.totalCount} test cases passed.`,
          failedTest: testResult.failedTest
        });
        
        // Allow resubmission
        player.submitted = false;
      }
    });

    // ==================== TIME UP ====================
    /**
     * Timer ran out - end the duel
     */
    socket.on('time-up', (data) => {
      const roomCode = socket.roomCode || data?.roomCode;
      
      if (!roomCode || !rooms[roomCode]) return;
      
      const room = rooms[roomCode];
      if (room.status === 'completed') return;
      
      console.log(`⏰ Time up in room ${roomCode}`);
      
      // Find if anyone submitted a correct solution
      const playersWithSubmissions = room.players.filter(p => p.score > 0);
      
      if (playersWithSubmissions.length > 0) {
        // Someone solved it - they win
        const winner = playersWithSubmissions.reduce((a, b) => a.score > b.score ? a : b);
        io.to(roomCode).emit('duel-result', {
          winner: winner.username,
          message: `⏰ Time's up! ${winner.username} wins!`,
          reason: 'time-up'
        });
      } else {
        // No one solved it - it's a draw
        io.to(roomCode).emit('duel-result', {
          winner: null,
          message: `⏰ Time's up! It's a draw - no one solved the problem.`,
          reason: 'time-up-draw'
        });
      }
      
      room.status = 'completed';
    });
    
    // ==================== DISCONNECT ====================
    /**
     * Player disconnects (closes browser, loses internet)
     */
    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.id}`);
      
      const roomCode = socket.roomCode;
      if (roomCode && rooms[roomCode]) {
        const room = rooms[roomCode];
        
        // Notify other players
        socket.to(roomCode).emit('player-disconnected', {
          message: `${socket.username || 'A player'} disconnected`
        });
        
        // Remove player from room
        room.players = room.players.filter(p => p.id !== socket.id);
        
        // If room is empty, delete it
        if (room.players.length === 0) {
          delete rooms[roomCode];
          console.log(`🗑️ Room ${roomCode} deleted (empty)`);
        }
      }
    });
  });
};

// ==================== HELPER FUNCTIONS ====================

/**
 * Start the duel - fetch problem and notify players
 */
async function startDuel(io, roomCode) {
  const room = rooms[roomCode];
  
  try {
    // Get a random problem from database
    const Problem = require('../models/Problem');
    const count = await Problem.countDocuments();
    
    let problem;
    if (count > 0) {
      const random = Math.floor(Math.random() * count);
      problem = await Problem.findOne().skip(random);
    } else {
      // Fallback if no problems in DB
      problem = {
        title: 'Two Sum',
        description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.',
        difficulty: 'easy',
        testCases: [
          { input: '[2,7,11,15], 9', expectedOutput: '[0,1]' },
          { input: '[3,2,4], 6', expectedOutput: '[1,2]' }
        ],
        starterCode: 'function twoSum(nums, target) {\n  // Your code here\n}'
      };
    }
    
    room.problem = problem;
    room.startTime = Date.now();
    room.status = 'in-progress';
    
    console.log(`🎮 Duel started in room ${roomCode}!`);
    
    // Send problem to all players
    io.to(roomCode).emit('duel-start', {
      problem: {
        title: problem.title,
        description: problem.description,
        difficulty: problem.difficulty,
        starterCode: problem.starterCode,
        // Only show non-hidden test cases
        testCases: problem.testCases.filter(tc => !tc.isHidden)
      },
      timeLimit: 15 * 60,  // 15 minutes in seconds
      message: '🎮 Duel started! Good luck!'
    });
    
  } catch (error) {
    console.error('Error starting duel:', error);
    io.to(roomCode).emit('error', { message: 'Failed to start duel' });
  }
}

/**
 * Run test cases against submitted code
 * 
 * NOTE: This is a simplified version!
 * In production, use a secure sandbox like:
 * - Docker containers
 * - Judge0 API
 * - Sphere Engine
 */
function runTestCases(code, problem) {
  // For now, return a simulated result
  // TODO: Implement actual code execution
  
  // Simple check: does the code contain a return statement?
  const hasReturn = code.includes('return');
  const hasFunction = code.includes('function') || code.includes('=>');
  
  return {
    passed: hasReturn && hasFunction && code.length > 50,
    passedCount: hasReturn ? 2 : 0,
    totalCount: 2,
    failedTest: hasReturn ? null : {
      input: problem?.testCases?.[0]?.input || 'test input',
      expected: problem?.testCases?.[0]?.expectedOutput || 'expected output',
      actual: 'undefined'
    }
  };
}

/**
 * Calculate score based on time taken
 * Faster solutions get higher scores
 */
function calculateScore(startTime) {
  const timeTaken = (Date.now() - startTime) / 1000;  // in seconds
  const maxScore = 1000;
  const minScore = 100;
  
  // Score decreases over time (max 15 mins = 900 seconds)
  const timeLimit = 900;
  const score = Math.max(
    minScore,
    maxScore - Math.floor((timeTaken / timeLimit) * (maxScore - minScore))
  );
  
  return score;
}

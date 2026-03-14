/**
 * 🚀 SERVER.JS - THE ENTRY POINT
 * 
 * This is the MAIN file that starts everything.
 * Think of it as the "main.py" or "index.html" of your backend.
 * 
 * What happens when you run `node server.js`:
 * 1. Loads environment variables from .env
 * 2. Creates an Express app (handles REST API requests)
 * 3. Creates an HTTP server (needed for Socket.io)
 * 4. Attaches Socket.io to the HTTP server (handles real-time)
 * 5. Connects to MongoDB
 * 6. Starts listening for requests
 * 
 * KEY CONCEPT: Two types of communication
 * ---------------------------------------
 * REST API (routes):  Client asks → Server responds → Connection ends
 * Socket.io:          Connection stays open → Both can send messages anytime
 */

const express = require('express');
const http = require('http');           // Built-in Node.js module for HTTP
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });  // Load .env from server folder

// Our custom modules
const connectDB = require('./config/db');

// Initialize Express app
const app = express();

/**
 * IMPORTANT: Why do we create an HTTP server separately?
 * 
 * Express: app.listen(5000) creates its own HTTP server internally
 * Socket.io: Needs direct access to the HTTP server
 * 
 * Solution: Create HTTP server ourselves, give it to both Express AND Socket.io
 */
const httpServer = http.createServer(app);

// Initialize Socket.io and attach to HTTP server
const io = new Server(httpServer, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],  // React app's URL
    methods: ['GET', 'POST']
  }
});

// ==================== MIDDLEWARE ====================
/**
 * What is middleware?
 * -------------------
 * Functions that run BEFORE your route handlers.
 * They can modify requests, check authentication, log things, etc.
 * 
 * Order matters! They run top to bottom.
 */

// Enable CORS (Cross-Origin Resource Sharing)
// Without this, React (port 3000) can't talk to Express (port 5000)
app.use(cors());

// Parse JSON bodies - converts {"name": "John"} from string to object
app.use(express.json());

// ==================== ROUTES ====================
/**
 * Route structure: app.use('/prefix', routeFile)
 * 
 * /api/auth/register  → handled by routes/auth.js
 * /api/auth/login     → handled by routes/auth.js
 * /api/problems       → handled by routes/problems.js
 */

app.use('/api/auth', require('./routes/auth'));
app.use('/api/problems', require('./routes/problems'));
app.use('/api/leaderboard', require('./routes/leaderboard'));

// Simple test route
app.get('/', (req, res) => {
  res.json({ message: '🎮 CodeDuel API is running!' });
});

// ==================== SOCKET.IO ====================
/**
 * Socket.io handles all real-time features:
 * - Creating/joining rooms
 * - Starting duels
 * - Syncing code submissions
 * - Declaring winners
 */
require('./socket/duelHandler')(io);

// ==================== START SERVER ====================

const PORT = process.env.PORT || 5000;

// Connect to database, then start server
connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`
    ╔═══════════════════════════════════════╗
    ║   🎮 CodeDuel Server Running!         ║
    ║   Port: ${PORT}                           ║
    ║   Mode: ${process.env.NODE_ENV || 'development'}                  ║
    ╚═══════════════════════════════════════╝
    `);
  });
});

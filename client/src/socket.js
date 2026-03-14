/**
 * 🔌 SOCKET CLIENT SETUP
 * 
 * This file creates a single Socket.io connection that we reuse everywhere.
 * 
 * =====================================================
 * 📚 CONCEPT: Singleton Pattern
 * =====================================================
 * 
 * Instead of creating a new connection in every component:
 *   ❌ const socket = io('http://localhost:5000')  // in Login.jsx
 *   ❌ const socket = io('http://localhost:5000')  // in Duel.jsx
 * 
 * We create ONE connection and export it:
 *   ✅ import socket from './socket'  // same connection everywhere!
 * 
 * Why? Because each io() call creates a NEW WebSocket connection.
 * Having multiple connections wastes resources and causes bugs.
 */

import { io } from 'socket.io-client';

// Server URL - where the Socket.io server is running
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

/**
 * Create socket connection with options
 * 
 * Options explained:
 * - autoConnect: false → Don't connect until we call socket.connect()
 *   This lets us wait until the user is logged in
 * 
 * - reconnection: true → Automatically reconnect if connection drops
 * 
 * - reconnectionAttempts: 5 → Try 5 times before giving up
 * 
 * - reconnectionDelay: 1000 → Wait 1 second between attempts
 */
const socket = io(SOCKET_URL, {
  autoConnect: false,  // We'll connect manually after login
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

// ==================== DEBUG EVENTS ====================
// These help you see what's happening in the console

socket.on('connect', () => {
  console.log('🟢 Socket connected:', socket.id);
});

socket.on('disconnect', (reason) => {
  console.log('🔴 Socket disconnected:', reason);
});

socket.on('connect_error', (error) => {
  console.error('🔴 Connection error:', error.message);
});

// Export the socket instance
export default socket;

/**
 * USAGE IN COMPONENTS:
 * 
 * import socket from '../socket';
 * 
 * // Connect when user logs in
 * socket.connect();
 * 
 * // Send an event
 * socket.emit('create-room', { username: 'player1' });
 * 
 * // Listen for events
 * socket.on('room-created', (data) => {
 *   console.log('Room code:', data.roomCode);
 * });
 * 
 * // Clean up listeners when component unmounts
 * useEffect(() => {
 *   socket.on('some-event', handler);
 *   
 *   return () => {
 *     socket.off('some-event', handler);
 *   };
 * }, []);
 */

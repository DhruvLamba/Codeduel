/**
 * 🏠 LOBBY PAGE
 * 
 * WHAT THIS DOES:
 * - User can CREATE a new room (generates random code)
 * - User can JOIN existing room (enter code)
 * - Uses Socket.io to create/join rooms
 * 
 * SOCKET EVENTS:
 * - create-room: Ask server to create a new room
 * - join-room: Ask server to join existing room
 * - room-created: Server confirms room was created
 * - room-joined: Server confirms you joined
 * - opponent-joined: Your opponent just joined your room
 * - room-error: Something went wrong
 */

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import socket from '../socket';
import './Lobby.css';

function Lobby() {
  const [roomCode, setRoomCode] = useState('');
  const [waitingForOpponent, setWaitingForOpponent] = useState(false);
  const [createdRoomCode, setCreatedRoomCode] = useState('');
  const [error, setError] = useState('');
  
  // Use ref to track current room code (doesn't get stale in callbacks)
  const currentRoomRef = useRef('');

  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Connect socket when component mounts
    if (!socket.connected) {
      socket.connect();
    }

    // Debug: log socket connection status
    console.log('Socket connected:', socket.connected, 'Socket ID:', socket.id);

    // Listen for connection events
    socket.on('connect', () => {
      console.log('🟢 Socket connected in Lobby:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.log('🔴 Socket connection error:', err.message);
      setError('Failed to connect to server');
    });

    // Listen for room events
    socket.on('room-created', (data) => {
      console.log('Room created:', data);
      setCreatedRoomCode(data.roomCode);
      currentRoomRef.current = data.roomCode;
      setWaitingForOpponent(true);
    });

    socket.on('room-joined', (data) => {
      console.log('Room joined:', data);
      currentRoomRef.current = data.roomCode;
      // Wait for duel-start event which has the problem
    });

    socket.on('player-joined', (data) => {
      console.log('Another player joined:', data);
      // Wait for duel-start event
    });

    // This is the main event - when duel starts with problem data
    socket.on('duel-start', (data) => {
      console.log('Duel starting:', data);
      // Navigate to duel page with problem data
      navigate('/duel', { state: { roomCode: currentRoomRef.current, problem: data.problem } });
    });

    socket.on('room-error', (message) => {
      setError(message);
      setWaitingForOpponent(false);
    });

    socket.on('error', (data) => {
      console.log('Socket error:', data);
      setError(data.message);
    });

    // Cleanup listeners when component unmounts
    return () => {
      socket.off('connect');
      socket.off('connect_error');
      socket.off('room-created');
      socket.off('room-joined');
      socket.off('player-joined');
      socket.off('duel-start');
      socket.off('room-error');
      socket.off('error');
    };
  }, [navigate]);

  const createRoom = () => {
    setError('');
    
    // Make sure socket is connected
    if (!socket.connected) {
      socket.connect();
    }
    
    console.log('Creating room for user:', user);
    // Emit create-room event with user info
    socket.emit('create-room', { userId: user.id, username: user.username });
  };

  const joinRoom = () => {
    setError('');
    if (!roomCode.trim()) {
      setError('Please enter a room code');
      return;
    }
    
    // Store room code in ref before joining
    currentRoomRef.current = roomCode.toUpperCase();
    
    socket.emit('join-room', { 
      roomCode: roomCode.toUpperCase(), 
      userId: user.id, 
      username: user.username 
    });
  };

  return (
    <div className="lobby-container">
      <h1>⚔️ CodeDuel Lobby</h1>
      <p className="welcome">Welcome, <strong>{user?.username}</strong>!</p>

      {error && <div className="error-message">{error}</div>}

      {waitingForOpponent ? (
        <div className="waiting-box">
          <h2>Room Created!</h2>
          <div className="room-code-display">
            <span>Room Code:</span>
            <h3>{createdRoomCode}</h3>
          </div>
          <p>Share this code with your opponent</p>
          <div className="spinner"></div>
          <p>Waiting for opponent to join...</p>
          <button onClick={() => setWaitingForOpponent(false)}>Cancel</button>
        </div>
      ) : (
        <div className="lobby-options">
          <div className="option-box">
            <h2>Create New Room</h2>
            <p>Start a new duel and get a room code</p>
            <button onClick={createRoom}>Create Room</button>
          </div>

          <div className="divider">OR</div>

          <div className="option-box">
            <h2>Join Existing Room</h2>
            <p>Enter the room code from your opponent</p>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="Enter room code"
              maxLength={6}
            />
            <button onClick={joinRoom}>Join Room</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Lobby;

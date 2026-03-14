/**
 * 🏆 LEADERBOARD PAGE
 * 
 * WHAT THIS DOES:
 * - Fetches top players from Redis (via backend API)
 * - Displays ranked list of players
 * - Shows current user's rank
 * 
 * WHY REDIS FOR LEADERBOARD?
 * - Redis Sorted Sets are PERFECT for leaderboards
 * - O(log N) to add/update scores
 * - O(log N) to get rank
 * - O(log N + M) to get top M players
 * - Much faster than SQL ORDER BY score DESC
 */

import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './Leaderboard.css';

function Leaderboard() {
  const [leaders, setLeaders] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user, token } = useAuth();

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      // Fetch top 100 players
      const res = await axios.get('http://localhost:5000/api/leaderboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setLeaders(res.data.leaderboard);
      setMyRank(res.data.myRank);
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const getMedal = (rank) => {
    switch(rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  };

  if (loading) {
    return (
      <div className="leaderboard-container">
        <h1>🏆 Leaderboard</h1>
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="leaderboard-container">
      <h1>🏆 Leaderboard</h1>
      
      {myRank && (
        <div className="my-rank">
          Your Rank: <strong>#{myRank}</strong> | Score: <strong>{user?.score || 0}</strong>
        </div>
      )}

      <div className="leaders-list">
        {leaders.map((player, index) => (
          <div 
            key={player.userId} 
            className={`leader-row ${player.userId === user?.id ? 'my-row' : ''}`}
          >
            <div className="rank">{getMedal(index + 1)}</div>
            <div className="player-name">{player.username}</div>
            <div className="player-score">{player.score} pts</div>
          </div>
        ))}

        {leaders.length === 0 && (
          <div className="no-data">No players yet. Be the first to win a duel!</div>
        )}
      </div>
    </div>
  );
}

export default Leaderboard;

/**
 * ⏱️ TIMER COMPONENT
 * 
 * WHAT THIS DOES:
 * - Counts down from a given duration
 * - Calls onTimeUp when timer reaches 0
 * - Displays in MM:SS format
 * 
 * REACT CONCEPTS USED:
 * - useState: Store remaining time
 * - useEffect: Run timer logic
 * - setInterval: Update every second
 * - Cleanup: Clear interval when component unmounts
 */

import { useState, useEffect } from 'react';
import './Timer.css';

function Timer({ duration, onTimeUp }) {
  // duration is in seconds (600 = 10 minutes)
  const [timeLeft, setTimeLeft] = useState(duration);

  useEffect(() => {
    // Don't start if no time
    if (timeLeft <= 0) {
      onTimeUp && onTimeUp();
      return;
    }

    // Create interval that runs every second
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          onTimeUp && onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // CLEANUP: Clear interval when component unmounts
    // This prevents memory leaks!
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);  // Empty array = run once on mount

  // Convert seconds to MM:SS format
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  // Determine if time is running low (for styling)
  const isLow = timeLeft < 60;  // Less than 1 minute
  const isCritical = timeLeft < 30;  // Less than 30 seconds

  return (
    <div className={`timer ${isLow ? 'low' : ''} ${isCritical ? 'critical' : ''}`}>
      <span className="timer-icon">⏱️</span>
      <span className="timer-value">
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </span>
    </div>
  );
}

export default Timer;

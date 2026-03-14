/**
 * 🧭 NAVBAR COMPONENT
 * 
 * The navigation bar shown on all pages.
 * Shows different options based on login status.
 * 
 * =====================================================
 * 📚 CONCEPT: Conditional Rendering
 * =====================================================
 * 
 * Based on whether user is logged in:
 * 
 * Logged OUT:   [Login] [Register]
 * Logged IN:    [Lobby] [Leaderboard] [Logout]
 * 
 * We use the ternary operator:
 *   {isAuthenticated ? <LogoutButton /> : <LoginButton />}
 */

import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  
  /**
   * Handle logout button click
   * Log out and redirect to home page
   */
  const handleLogout = () => {
    logout();
    navigate('/');
  };
  
  return (
    <nav className="navbar">
      {/* Logo / Brand */}
      <Link to="/" className="navbar-brand">
        <span className="logo-icon">⚔️</span>
        <span className="logo-text">CodeDuel</span>
      </Link>
      
      {/* Navigation Links */}
      <div className="navbar-links">
        {isAuthenticated ? (
          // ===== LOGGED IN =====
          <>
            <Link to="/lobby" className="nav-link">
              🎮 Lobby
            </Link>
            <Link to="/leaderboard" className="nav-link">
              🏆 Leaderboard
            </Link>
            
            {/* User info and logout */}
            <div className="user-section">
              <span className="username">
                👤 {user?.username}
              </span>
              <button onClick={handleLogout} className="btn btn-logout">
                Logout
              </button>
            </div>
          </>
        ) : (
          // ===== LOGGED OUT =====
          <>
            <Link to="/login" className="nav-link">
              Login
            </Link>
            <Link to="/register" className="btn btn-primary">
              Get Started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;

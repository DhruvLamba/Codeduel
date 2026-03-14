/**
 * 🚀 APP.JS - THE MAIN REACT FILE
 * 
 * This is where everything comes together:
 * - Wraps app in AuthProvider (so all pages can access user info)
 * - Sets up React Router (so we can navigate between pages)
 * - Defines which component loads for which URL
 * 
 * URL ROUTING:
 * /           → Redirects to /lobby if logged in, /login if not
 * /login      → Login page
 * /register   → Register page
 * /lobby      → Create/Join room (must be logged in)
 * /duel       → The actual coding battle (must be logged in)
 * /leaderboard → Top players ranking
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Lobby from './pages/Lobby';
import Duel from './pages/Duel';
import Leaderboard from './pages/Leaderboard';
import './App.css';

/**
 * PROTECTED ROUTE COMPONENT
 * 
 * This is a wrapper that checks if user is logged in.
 * If not logged in → redirect to login page
 * If logged in → show the requested page
 * 
 * Usage: <ProtectedRoute><Lobby /></ProtectedRoute>
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  // Wait until auth check is complete
  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }
  
  // If not logged in, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  // User is logged in, show the page
  return children;
}

/**
 * PUBLIC ROUTE COMPONENT
 * 
 * For pages like login/register.
 * If already logged in → redirect to lobby
 * If not logged in → show the page
 */
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }
  
  // If logged in, redirect to lobby
  if (isAuthenticated) {
    return <Navigate to="/lobby" replace />;
  }
  
  return children;
}

/**
 * MAIN APP COMPONENT
 * 
 * Wrapped in Router and AuthProvider
 */
function AppContent() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="App">
      {/* Show navbar only when logged in */}
      {isAuthenticated && <Navbar />}
      
      <Routes>
        {/* Public routes - redirect to lobby if logged in */}
        <Route 
          path="/login" 
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } 
        />
        <Route 
          path="/register" 
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          } 
        />
        
        {/* Protected routes - must be logged in */}
        <Route 
          path="/lobby" 
          element={
            <ProtectedRoute>
              <Lobby />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/duel" 
          element={
            <ProtectedRoute>
              <Duel />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/leaderboard" 
          element={
            <ProtectedRoute>
              <Leaderboard />
            </ProtectedRoute>
          } 
        />
        
        {/* Default route */}
        <Route 
          path="*" 
          element={<Navigate to={isAuthenticated ? "/lobby" : "/login"} replace />} 
        />
      </Routes>
    </div>
  );
}

/**
 * ROOT APP COMPONENT
 * 
 * Wraps everything in providers:
 * - Router: Enables navigation between pages
 * - AuthProvider: Provides user/auth state everywhere
 */
function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;

/**
 * 🔐 AUTH CONTEXT
 * 
 * This provides authentication state to the ENTIRE app.
 * 
 * =====================================================
 * 📚 CONCEPT: What is React Context?
 * =====================================================
 * 
 * Problem WITHOUT Context:
 * ------------------------
 * You want to check if user is logged in.
 * 
 * App.jsx has user data
 *   ↓ pass as prop
 * Layout.jsx
 *   ↓ pass as prop
 * Header.jsx
 *   ↓ pass as prop
 * ProfileButton.jsx  ← Finally uses it!
 * 
 * This is called "prop drilling" - very annoying!
 * 
 * Solution WITH Context:
 * ----------------------
 * 
 * App.jsx has user data (wrapped in Provider)
 *   
 * ProfileButton.jsx can directly use: const { user } = useAuth();
 * 
 * Any component can access user data without passing props!
 * 
 * =====================================================
 * 📚 CONCEPT: Provider + Consumer Pattern
 * =====================================================
 * 
 * 1. CREATE context:    createContext()
 * 2. PROVIDE data:      <AuthContext.Provider value={data}>
 * 3. CONSUME data:      useContext(AuthContext)
 */

import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import socket from '../socket';

// Step 1: Create the context
export const AuthContext = createContext(null);

// API base URL
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

/**
 * AuthProvider Component
 * 
 * This wraps your entire app and provides auth data to all children.
 * 
 * Usage in index.js:
 * <AuthProvider>
 *   <App />
 * </AuthProvider>
 */
export function AuthProvider({ children }) {
  // ==================== STATE ====================
  
  // The current logged-in user (null if not logged in)
  const [user, setUser] = useState(null);
  
  // JWT token for API requests
  const [token, setToken] = useState(localStorage.getItem('token'));
  
  // Loading state while checking authentication
  const [loading, setLoading] = useState(true);
  
  // Error messages
  const [error, setError] = useState(null);
  
  // ==================== EFFECTS ====================
  
  /**
   * On app load, check if we have a saved token and validate it
   * 
   * This runs ONCE when the app starts.
   * It checks if the user was previously logged in (token in localStorage).
   */
  useEffect(() => {
    const checkAuth = async () => {
      const savedToken = localStorage.getItem('token');
      
      if (savedToken) {
        try {
          // Set axios default header for all requests
          axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
          
          // Verify token by fetching user profile
          const response = await axios.get(`${API_URL}/auth/me`);
          setUser(response.data);
          setToken(savedToken);
          
          // Connect socket since user is logged in
          socket.connect();
          
        } catch (err) {
          // Token is invalid or expired
          console.error('Auth check failed:', err);
          localStorage.removeItem('token');
          delete axios.defaults.headers.common['Authorization'];
        }
      }
      
      setLoading(false);
    };
    
    checkAuth();
  }, []);
  
  // ==================== AUTH FUNCTIONS ====================
  
  /**
   * Register a new user
   * 
   * @param {string} username 
   * @param {string} email 
   * @param {string} password 
   * @returns {boolean} success
   */
  const register = async (username, email, password) => {
    try {
      setError(null);
      
      const response = await axios.post(`${API_URL}/auth/register`, {
        username,
        email,
        password
      });
      
      const { token: newToken, user: userData } = response.data;
      
      // Save token
      localStorage.setItem('token', newToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
      
      // Update state
      setToken(newToken);
      setUser(userData);
      
      // Connect socket
      socket.connect();
      
      return true;
      
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed';
      setError(message);
      throw new Error(message);  // Throw so caller can catch it
    }
  };
  
  /**
   * Login user
   * 
   * @param {string} email 
   * @param {string} password 
   * @returns {boolean} success
   */
  const login = async (email, password) => {
    try {
      setError(null);
      
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password
      });
      
      const { token: newToken, user: userData } = response.data;
      
      // Save token
      localStorage.setItem('token', newToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
      
      // Update state
      setToken(newToken);
      setUser(userData);
      
      // Connect socket
      socket.connect();
      
      return true;
      
    } catch (err) {
      const message = err.response?.data?.message || 'Login failed';
      setError(message);
      throw new Error(message);  // Throw so caller can catch it
    }
  };
  
  /**
   * Logout user
   * 
   * Clear all auth data and disconnect socket.
   */
  const logout = () => {
    // Clear localStorage
    localStorage.removeItem('token');
    
    // Clear axios header
    delete axios.defaults.headers.common['Authorization'];
    
    // Clear state
    setToken(null);
    setUser(null);
    
    // Disconnect socket
    socket.disconnect();
  };
  
  /**
   * Clear any error messages
   */
  const clearError = () => {
    setError(null);
  };
  
  // ==================== CONTEXT VALUE ====================
  
  /**
   * This object is what components receive when they use useAuth()
   */
  const value = {
    user,           // Current user object or null
    token,          // JWT token or null
    loading,        // True while checking initial auth
    error,          // Error message or null
    isAuthenticated: !!user,  // Boolean: is user logged in?
    
    // Functions
    register,
    login,
    logout,
    clearError
  };
  
  // ==================== RENDER ====================
  
  return (
    <AuthContext.Provider value={value}>
      {/* Don't render children until we've checked auth status */}
      {!loading && children}
    </AuthContext.Provider>
  );
}

/**
 * Custom hook to use auth context
 * 
 * Usage in any component:
 * 
 * import { useAuth } from '../context/AuthContext';
 * 
 * function MyComponent() {
 *   const { user, login, logout, isAuthenticated } = useAuth();
 *   
 *   if (!isAuthenticated) {
 *     return <p>Please log in</p>;
 *   }
 *   
 *   return <p>Welcome, {user.username}!</p>;
 * }
 */
export function useAuth() {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}

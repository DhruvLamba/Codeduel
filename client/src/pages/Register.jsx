import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const codeSnippets = [
  {
    lines: [
      { text: 'class Warrior {', delay: 0 },
      { text: '  constructor(name) {', delay: 800 },
      { text: '    this.name = name;', delay: 1600 },
      { text: '    this.level = 1;', delay: 2400 },
      { text: '  }', delay: 3200 },
      { text: '}', delay: 4000 },
    ]
  },
  {
    lines: [
      { text: 'async function battle(opponent) {', delay: 0 },
      { text: '  await prepare();', delay: 800 },
      { text: '  const winner = compete();', delay: 1600 },
      { text: '  celebrate(winner);', delay: 2400 },
      { text: '  return "GG!";', delay: 3200 },
      { text: '}', delay: 4000 },
    ]
  },
  {
    lines: [
      { text: 'const skills = [', delay: 0 },
      { text: '  "algorithms",', delay: 800 },
      { text: '  "data structures",', delay: 1600 },
      { text: '  "problem solving",', delay: 2400 },
      { text: '  "speed coding"', delay: 3200 },
      { text: '];', delay: 4000 },
    ]
  }
];

function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentSnippet, setCurrentSnippet] = useState(0);
  const [typedLines, setTypedLines] = useState([]);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');

  const { register } = useAuth();
  const navigate = useNavigate();

  // Typing animation effect
  useEffect(() => {
    const snippet = codeSnippets[currentSnippet];
    if (currentLineIndex >= snippet.lines.length) {
      const timeout = setTimeout(() => {
        setTypedLines([]);
        setCurrentLineIndex(0);
        setCurrentText('');
        setCurrentSnippet((prev) => (prev + 1) % codeSnippets.length);
      }, 3000);
      return () => clearTimeout(timeout);
    }

    const line = snippet.lines[currentLineIndex].text;
    
    if (currentText.length < line.length) {
      const timeout = setTimeout(() => {
        setCurrentText(line.slice(0, currentText.length + 1));
      }, 50 + Math.random() * 30);
      return () => clearTimeout(timeout);
    } else {
      const timeout = setTimeout(() => {
        setTypedLines([...typedLines, line]);
        setCurrentText('');
        setCurrentLineIndex(currentLineIndex + 1);
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [currentText, currentLineIndex, currentSnippet, typedLines]);

  const getProgress = () => {
    let filled = 0;
    if (username.length >= 3) filled += 25;
    if (email.includes('@')) filled += 25;
    if (password.length >= 6) filled += 25;
    if (confirmPassword === password && password.length > 0) filled += 25;
    return filled;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      await register(username, email, password);
      navigate('/lobby');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const highlightSyntax = (text) => {
    return text
      .replace(/(function|const|let|var|return|while|if|else|true|false|class|async|await|this|new)/g, '<span class="code-keyword">$1</span>')
      .replace(/(".*?")/g, '<span class="code-string">$1</span>')
      .replace(/(\d+)/g, '<span class="code-number">$1</span>')
      .replace(/(\/\/.*)/g, '<span class="code-comment">$1</span>')
      .replace(/([{}()\[\];,:])/g, '<span class="code-bracket">$1</span>');
  };

  const progress = getProgress();

  return (
    <div className="auth-page">
      {/* Left Panel - Interactive Code */}
      <div className="auth-left">
        <div className="floating-icons">
          <span className="float-icon">{'</>'}</span>
          <span className="float-icon">{'{ }'}</span>
          <span className="float-icon">{'( )'}</span>
          <span className="float-icon">{'&&'}</span>
          <span className="float-icon">{'=>'}</span>
        </div>
        
        <div className="left-content">
          <div className="code-preview interactive">
            <div className="code-header">
              <span className="code-dot red"></span>
              <span className="code-dot yellow"></span>
              <span className="code-dot green"></span>
              <span className="code-filename">warrior.js</span>
            </div>
            <div className="code-content">
              <div className="line-numbers">
                {[...Array(6)].map((_, i) => (
                  <span key={i} className="line-num">{i + 1}</span>
                ))}
              </div>
              <div className="code-lines">
                {typedLines.map((line, i) => (
                  <div key={i} className="code-line typed" dangerouslySetInnerHTML={{ __html: highlightSyntax(line) }} />
                ))}
                {currentLineIndex < codeSnippets[currentSnippet].lines.length && (
                  <div className="code-line typing">
                    <span dangerouslySetInnerHTML={{ __html: highlightSyntax(currentText) }} />
                    <span className="cursor">|</span>
                  </div>
                )}
                {[...Array(Math.max(0, 6 - typedLines.length - 1))].map((_, i) => (
                  <div key={"empty-"+i} className="code-line empty">&nbsp;</div>
                ))}
              </div>
            </div>
          </div>

          <div className="code-stats">
            <div className="stat">
              <span className="stat-icon"></span>
              <span className="stat-label">Active Players</span>
              <span className="stat-value">12,847</span>
            </div>
            <div className="stat">
              <span className="stat-icon"></span>
              <span className="stat-label">Problems Solved</span>
              <span className="stat-value">1.2M</span>
            </div>
            <div className="stat">
              <span className="stat-icon"></span>
              <span className="stat-label">Avg Rating</span>
              <span className="stat-value">4.9</span>
            </div>
          </div>
          
          <h2 className="left-title">Join the Arena</h2>
          <p className="left-subtitle">
            Create your warrior profile and start competing!
          </p>
        </div>
      </div>

      {/* Right Panel - Register Form */}
      <div className="auth-right">
        <div className="auth-box">
          <div className="logo-section">
            <span className="logo-icon"></span>
          </div>
          <h1>CodeDuel</h1>
          <h2>Create your account</h2>
          
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: progress + '%' }}></div>
          </div>
          
          {error && <div className="error-message">{error}</div>}
          
          <form onSubmit={handleSubmit}>
            <div className={'form-group' + (username.length >= 3 ? ' valid' : '')}>
              <label>Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose a username"
                required
              />
              {username.length >= 3 && <span className="check-mark"></span>}
            </div>

            <div className={'form-group' + (email.includes('@') ? ' valid' : '')}>
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
              {email.includes('@') && <span className="check-mark"></span>}
            </div>
            
            <div className={'form-group' + (password.length >= 6 ? ' valid' : '')}>
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                required
              />
              {password.length >= 6 && <span className="check-mark"></span>}
            </div>

            <div className={'form-group' + (confirmPassword === password && password.length > 0 ? ' valid' : '')}>
              <label>Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                required
              />
              {confirmPassword === password && password.length > 0 && <span className="check-mark"></span>}
            </div>
            
            <button 
              type="submit" 
              disabled={loading || progress < 100}
              className={'submit-btn' + (progress === 100 ? ' ready' : '')}
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
          
          <p className="switch-auth">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;

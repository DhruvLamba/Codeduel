import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const codeSnippets = [
  {
    lines: [
      { text: 'function solveProblem(challenge) {', delay: 0 },
      { text: '  const skill = "determination";', delay: 800 },
      { text: '  const result = skill + challenge;', delay: 1600 },
      { text: '  return "victory";', delay: 2400 },
      { text: '}', delay: 3200 },
      { text: '// Ready to compete?', delay: 4000 },
    ]
  },
  {
    lines: [
      { text: 'const warrior = {', delay: 0 },
      { text: '  name: "CodeMaster",', delay: 800 },
      { text: '  level: 99,', delay: 1600 },
      { text: '  skills: ["JS", "Python", "C++"],', delay: 2400 },
      { text: '  ready: true', delay: 3200 },
      { text: '};', delay: 4000 },
    ]
  },
  {
    lines: [
      { text: 'while (challenging) {', delay: 0 },
      { text: '  learn();', delay: 800 },
      { text: '  practice();', delay: 1600 },
      { text: '  compete();', delay: 2400 },
      { text: '  win();', delay: 3200 },
      { text: '}', delay: 4000 },
    ]
  }
];

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentSnippet, setCurrentSnippet] = useState(0);
  const [typedLines, setTypedLines] = useState([]);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [isTyping, setIsTyping] = useState(true);

  const { login } = useAuth();
  const navigate = useNavigate();

  // Typing animation effect
  useEffect(() => {
    const snippet = codeSnippets[currentSnippet];
    if (currentLineIndex >= snippet.lines.length) {
      // Finished typing all lines, wait and switch to next snippet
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
      // Still typing current line
      const timeout = setTimeout(() => {
        setCurrentText(line.slice(0, currentText.length + 1));
      }, 50 + Math.random() * 30); // Random typing speed for realism
      return () => clearTimeout(timeout);
    } else {
      // Finished typing current line, move to next
      const timeout = setTimeout(() => {
        setTypedLines([...typedLines, line]);
        setCurrentText('');
        setCurrentLineIndex(currentLineIndex + 1);
      }, 300);
      return () => clearTimeout(timeout);
    }
  }, [currentText, currentLineIndex, currentSnippet, typedLines]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/lobby');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const highlightSyntax = (text) => {
    return text
      .replace(/(function|const|let|var|return|while|if|else|true|false)/g, '<span class="code-keyword">$1</span>')
      .replace(/(".*?")/g, '<span class="code-string">$1</span>')
      .replace(/(\d+)/g, '<span class="code-number">$1</span>')
      .replace(/(\/\/.*)/g, '<span class="code-comment">$1</span>')
      .replace(/([{}()\[\];,:])/g, '<span class="code-bracket">$1</span>');
  };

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
              <span className="code-filename">battle.js</span>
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
              <span className="stat-label">Live Battles</span>
              <span className="stat-value">1,247</span>
            </div>
            <div className="stat">
              <span className="stat-icon"></span>
              <span className="stat-label">Online Now</span>
              <span className="stat-value">892</span>
            </div>
            <div className="stat">
              <span className="stat-icon"></span>
              <span className="stat-label">Matches Today</span>
              <span className="stat-value">5,421</span>
            </div>
          </div>
          
          <h2 className="left-title">Code. Compete. Conquer.</h2>
          <p className="left-subtitle">
            Challenge developers worldwide in real-time coding battles.
          </p>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="auth-right">
        <div className="auth-box">
          <div className="logo-section">
            <span className="logo-icon"></span>
          </div>
          <h1>CodeDuel</h1>
          <h2>Welcome back, warrior!</h2>
          
          {error && <div className="error-message">{error}</div>}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>
            
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>
            
            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          
          <p className="switch-auth">
            Don't have an account? <Link to="/register">Register</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;

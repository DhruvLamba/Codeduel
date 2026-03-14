/**
 * ⚔️ DUEL PAGE - The Main Battle Arena
 * 
 * Professional coding platform UI similar to LeetCode/HackerRank
 * 
 * Features:
 * - Split panel layout (Editor left, Problem right)
 * - Language selector
 * - Run & Submit buttons
 * - Test cases panel
 * - Real-time opponent status
 */

import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import socket from '../socket';
import CodeEditor, { LANGUAGE_MAP } from '../components/CodeEditor';
import Timer from '../components/Timer';
import './Duel.css';

// Starter code templates for different languages
const STARTER_TEMPLATES = {
  javascript: `/**
 * @param {number[]} nums
 * @return {number}
 */
function solution(nums) {
    // Write your solution here
    
    return -1;
}`,
  python: `class Solution:
    def solve(self, nums: list[int]) -> int:
        # Write your solution here
        
        return -1`,
  java: `class Solution {
    public int solve(int[] nums) {
        // Write your solution here
        
        return -1;
    }
}`,
  cpp: `class Solution {
public:
    int solve(vector<int>& nums) {
        // Write your solution here
        
        return -1;
    }
};`,
  c: `int solve(int* nums, int numsSize) {
    // Write your solution here
    
    return -1;
}`
};

function Duel() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Get room data passed from Lobby
  const { roomCode, problem: initialProblem } = location.state || {};

  // State
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState(STARTER_TEMPLATES.javascript);
  const [problem, setProblem] = useState(initialProblem);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [duelStatus, setDuelStatus] = useState('in-progress');
  const [winner, setWinner] = useState(null);
  const [opponentStatus, setOpponentStatus] = useState('coding');
  const [activeConsoleTab, setActiveConsoleTab] = useState('testcases');
  const [testResults, setTestResults] = useState([]);
  const [output, setOutput] = useState('');
  const [hintsExpanded, setHintsExpanded] = useState(false);

  // Handle language change
  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    // Update starter code if user hasn't modified much
    if (code === STARTER_TEMPLATES[language] || code.length < 50) {
      setCode(STARTER_TEMPLATES[newLang]);
    }
  };

  useEffect(() => {
    // Redirect if no room data
    if (!roomCode) {
      navigate('/lobby');
      return;
    }

    // Listen for duel start (if joining mid-setup)
    socket.on('duel-start', (data) => {
      setProblem(data.problem);
      if (data.problem?.starterCode) {
        setCode(data.problem.starterCode);
      }
    });

    // Listen for run results
    socket.on('run-result', (data) => {
      setIsRunning(false);
      setActiveConsoleTab('output');
      setTestResults(data.results || []);
      setOutput(data.message || '');
    });

    // Listen for submission results
    socket.on('submission-result', (data) => {
      setIsSubmitting(false);
      setActiveConsoleTab('output');
      setOutput(data.message);
      setTestResults(data.results || []);
    });

    socket.on('opponent-submitted', () => {
      setOpponentStatus('submitted');
    });

    socket.on('duel-result', (data) => {
      setWinner(data.winner);
      if (data.winner === user?.username) {
        setDuelStatus('won');
      } else {
        setDuelStatus('lost');
      }
    });

    socket.on('player-disconnected', () => {
      setOutput('⚠️ Opponent disconnected. You win by default!');
      setDuelStatus('won');
    });

    socket.on('time-up', () => {
      setOutput('⏰ Time is up!');
      setActiveConsoleTab('output');
    });

    return () => {
      socket.off('duel-start');
      socket.off('run-result');
      socket.off('submission-result');
      socket.off('opponent-submitted');
      socket.off('duel-result');
      socket.off('player-disconnected');
      socket.off('time-up');
    };
  }, [roomCode, navigate, user, language]);

  // Run code against sample test cases
  const handleRun = () => {
    if (isRunning) return;
    
    setIsRunning(true);
    setOutput('🔄 Running test cases...');
    setActiveConsoleTab('output');

    socket.emit('run-code', {
      roomCode,
      code,
      language
    });

    // Simulate run result for now (backend will handle this)
    setTimeout(() => {
      if (isRunning) {
        setIsRunning(false);
        setTestResults([
          { input: problem?.testCases?.[0]?.input || 'Sample input', expected: problem?.testCases?.[0]?.expectedOutput || 'Expected', actual: 'Running...', passed: null }
        ]);
      }
    }, 3000);
  };

  // Submit solution for evaluation
  const handleSubmit = () => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    setOutput('🔄 Submitting solution...');
    setActiveConsoleTab('output');

    socket.emit('submit-solution', {
      roomCode,
      code,
      language
    });
  };

  const handleTimeUp = () => {
    setOutput('⏰ Time is up!');
    socket.emit('time-up', { roomCode });
  };

  // Result screen
  if (duelStatus !== 'in-progress') {
    return (
      <div className="duel-container">
        <div className="duel-result">
          <div className="result-icon">{duelStatus === 'won' ? '🏆' : '😔'}</div>
          <h1>{duelStatus === 'won' ? 'Victory!' : 'Defeat'}</h1>
          <p className="result-message">
            {duelStatus === 'won' 
              ? 'Congratulations! You solved it first!' 
              : `${winner} solved it first. Better luck next time!`}
          </p>
          <div className="result-actions">
            <button className="btn-primary" onClick={() => navigate('/lobby')}>
              Play Again
            </button>
            <button className="btn-secondary" onClick={() => navigate('/leaderboard')}>
              Leaderboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="duel-container">
      {/* Top Header Bar */}
      <header className="duel-header">
        <div className="header-left">
          <span className="logo">⚔️ CodeDuel</span>
          <span className="room-code">Room: {roomCode}</span>
        </div>
        <div className="header-center">
          <Timer duration={900} onTimeUp={handleTimeUp} />
        </div>
        <div className="header-right">
          <div className={`opponent-badge ${opponentStatus}`}>
            {opponentStatus === 'coding' ? '💻 Opponent coding...' : '✅ Opponent submitted'}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="duel-main">
        {/* Left Panel - Code Editor */}
        <div className="editor-section">
          <div className="editor-header">
            <select 
              className="language-selector"
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {Object.entries(LANGUAGE_MAP).map(([key, lang]) => (
                <option key={key} value={key}>
                  {lang.name} {lang.version}
                </option>
              ))}
            </select>
            <div className="editor-actions">
              <button 
                className="btn-run" 
                onClick={handleRun}
                disabled={isRunning}
              >
                {isRunning ? '⏳ Running...' : '▶ Run'}
              </button>
              <button 
                className="btn-submit" 
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? '⏳ Submitting...' : '⬆ Submit'}
              </button>
            </div>
          </div>
          <div className="editor-wrapper">
            <CodeEditor 
              code={code} 
              onChange={setCode} 
              language={language}
              showLanguageSelector={false}
            />
          </div>
        </div>

        {/* Right Panel - Problem & Console */}
        <div className="problem-section">
          {/* Problem Panel */}
          <div className="problem-panel">
            <div className="problem-header">
              <h2 className="problem-title">
                {problem?.title || 'Loading Problem...'}
              </h2>
              <span className={`difficulty-badge ${problem?.difficulty || 'easy'}`}>
                {problem?.difficulty?.charAt(0).toUpperCase() + problem?.difficulty?.slice(1) || 'Easy'}
              </span>
            </div>

            <div className="problem-content">
              <p className="problem-description">
                {problem?.description || 'Loading problem description...'}
              </p>

              {problem?.testCases && problem.testCases.length > 0 && (
                <div className="examples-section">
                  <h4>Examples:</h4>
                  {problem.testCases.filter(tc => !tc.isHidden).slice(0, 2).map((tc, idx) => (
                    <div key={idx} className="example-box">
                      <div className="example-label">Example {idx + 1}:</div>
                      <div className="example-content">
                        <div className="example-row">
                          <span className="label">Input:</span>
                          <code>{tc.input}</code>
                        </div>
                        <div className="example-row">
                          <span className="label">Output:</span>
                          <code>{tc.expectedOutput}</code>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Hints Section */}
              <div className="hints-section">
                <button 
                  className="hints-toggle"
                  onClick={() => setHintsExpanded(!hintsExpanded)}
                >
                  💡 Hints {hintsExpanded ? '▼' : '▶'}
                </button>
                {hintsExpanded && (
                  <div className="hints-content">
                    <ul>
                      <li>Think about the problem constraints</li>
                      <li>Consider edge cases</li>
                      <li>What data structure would be most efficient?</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Console Panel */}
          <div className="console-panel">
            <div className="console-tabs">
              <button 
                className={`console-tab ${activeConsoleTab === 'testcases' ? 'active' : ''}`}
                onClick={() => setActiveConsoleTab('testcases')}
              >
                Test Cases
              </button>
              <button 
                className={`console-tab ${activeConsoleTab === 'output' ? 'active' : ''}`}
                onClick={() => setActiveConsoleTab('output')}
              >
                Output
              </button>
            </div>
            <div className="console-content">
              {activeConsoleTab === 'testcases' && (
                <div className="testcases-view">
                  {problem?.testCases?.filter(tc => !tc.isHidden).slice(0, 2).map((tc, idx) => (
                    <div key={idx} className="testcase-item">
                      <div className="testcase-header">Case {idx + 1}</div>
                      <div className="testcase-input">
                        <span>Input:</span>
                        <pre>{tc.input}</pre>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {activeConsoleTab === 'output' && (
                <div className="output-view">
                  {output && <pre className="output-text">{output}</pre>}
                  {testResults.length > 0 && (
                    <div className="test-results">
                      {testResults.map((result, idx) => (
                        <div key={idx} className={`result-item ${result.passed ? 'passed' : result.passed === false ? 'failed' : ''}`}>
                          <span className="result-icon">
                            {result.passed === true ? '✅' : result.passed === false ? '❌' : '⏳'}
                          </span>
                          <span>Test Case {idx + 1}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Duel;

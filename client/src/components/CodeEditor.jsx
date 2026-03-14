/**
 * 💻 CODE EDITOR COMPONENT
 * 
 * WHAT THIS IS:
 * - Monaco Editor = The same editor that powers VS Code!
 * - We're using it in the browser for players to write code
 * 
 * WHY MONACO:
 * - Syntax highlighting
 * - Auto-completion
 * - Error detection
 * - Multiple language support
 * - Professional feel
 */

import Editor from '@monaco-editor/react';

const LANGUAGE_MAP = {
  javascript: { id: 'javascript', name: 'JavaScript', version: 'ES6+' },
  python: { id: 'python', name: 'Python', version: '3.10' },
  java: { id: 'java', name: 'Java', version: '17' },
  cpp: { id: 'cpp', name: 'C++', version: '17' },
  c: { id: 'c', name: 'C', version: '11' },
};

function CodeEditor({ code, onChange, language = 'javascript', onLanguageChange, showLanguageSelector = true }) {
  
  const handleEditorChange = (value) => {
    onChange(value);
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {showLanguageSelector && (
        <div className="editor-toolbar">
          <select 
            className="language-selector"
            value={language}
            onChange={(e) => onLanguageChange && onLanguageChange(e.target.value)}
          >
            {Object.entries(LANGUAGE_MAP).map(([key, lang]) => (
              <option key={key} value={key}>
                {lang.name} {lang.version}
              </option>
            ))}
          </select>
        </div>
      )}
      <div style={{ flex: 1, minHeight: '300px' }}>
        <Editor
          height="100%"
          language={language}
          value={code}
          onChange={handleEditorChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
            padding: { top: 10 },
            fontFamily: "'Fira Code', 'Consolas', monospace",
            renderLineHighlight: 'all',
            cursorBlinking: 'smooth',
            smoothScrolling: true,
          }}
        />
      </div>
    </div>
  );
}

export { LANGUAGE_MAP };
export default CodeEditor;

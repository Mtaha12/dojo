import React, { useState, useEffect } from 'react';
import './PasswordProtection.css';

const PasswordProtection = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [showError, setShowError] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  const CORRECT_PASSWORD = "Dojo$$SecureDevMode@!";

  useEffect(() => {
    // Check if user is already authenticated in session
    const authStatus = sessionStorage.getItem('dojo_auth_status');
    if (authStatus === 'authenticated') {
      setIsAuthenticated(true);
    }
  }, []);

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    
    if (password === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
      sessionStorage.setItem('dojo_auth_status', 'authenticated');
    } else {
      setShowError(true);
      setIsRedirecting(true);
      
      // Redirect to Google after 2 seconds
      setTimeout(() => {
        window.location.href = 'https://www.google.com';
      }, 2000);
    }
  };

  if (isAuthenticated) {
    return children;
  }

  return (
    <div className="password-protection-overlay">
      <div className="password-protection-dialog">
        <div className="dojo-logo">
          <img src="/logo.png" alt="SamurAI Dojo Logo" className="logo-image"  h="true" />
          <h2>TheSamurAI Dojo</h2>
        </div>
        
        {!showError ? (
          <form onSubmit={handlePasswordSubmit} className="password-form">
            <h3>Enter Password to visit TheSamurAI Dojo Platform</h3>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password..."
              className="password-input"
              autoFocus
            />
            <button type="submit" className="submit-btn">
              Access Platform
            </button>
          </form>
        ) : (
          <div className="error-message">
            <h3>🚫 Access Denied</h3>
            <p>Haha! Not from Team, kick out! 👋</p>
            {isRedirecting && (
              <p className="redirect-text">Redirecting in 2 seconds...</p>
            )}
          </div>
        )}
        
        <div className="footer">
          <p>Authorized Personnel Only</p>
        </div>
      </div>
    </div>
  );
};

export default PasswordProtection;

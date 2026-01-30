import React, { useState } from 'react';
import authService from '../../services/authService'; // Assure-toi du bon chemin
import { showSuccess, showError } from '../../utils/toast';

const ResetPasswordPage = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      showError('Passwords do not match!');
      return;
    }
  
    setIsSubmitting(true);
    try {
      // Extraire le token depuis l'URL
      const pathParts = window.location.pathname.split('/');
      const token = pathParts[pathParts.length - 1]; // récupère le dernier segment
      if (!token) throw new Error('Invalid password reset link.');
  
      await authService.resetPassword(token, password, confirmPassword);
      showSuccess('Password reset successfully! You can now log in.');
    } catch (error) {
      showError(error.message || 'Failed to reset password.');
    } finally {
      setIsSubmitting(false);
    }
  };
  

  const handleResendEmail = async () => {
    setIsResending(true);
    try {
      // Ici tu peux utiliser l’email stocké temporairement ou demander à l’utilisateur
      const email = localStorage.getItem('reset_email');
      if (!email) throw new Error('Email not found.');
      await authService.forgotPassword(email);
      showSuccess('Password reset email resent!');
    } catch (error) {
      showError(error.message || 'Failed to resend email.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F9F9F9] flex flex-col lg:flex-row">
      {/* Left Panel */}
      <div className="relative overflow-hidden lg:w-[536px] w-full lg:sticky lg:top-0 lg:h-screen h-[400px] bg-[#071437] flex-shrink-0">
        {/* Animated background + points */}
        <div className="absolute inset-0 overflow-hidden">
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="wave-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00E6E3" stopOpacity="0.1"/>
                <stop offset="50%" stopColor="#0099CC" stopOpacity="0.05"/>
                <stop offset="100%" stopColor="#071437" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d="M0,200 Q100,150 200,200 T400,200 L400,400 L0,400 Z" fill="url(#wave-gradient)">
              <animateTransform attributeName="transform" type="translate" values="0,0;-50,10;0,0" dur="8s" repeatCount="indefinite"/>
            </path>
            <path d="M0,250 Q150,200 300,250 T600,250 L600,400 L0,400 Z" fill="url(#wave-gradient)" opacity="0.7">
              <animateTransform attributeName="transform" type="translate" values="0,0;30,-15;0,0" dur="12s" repeatCount="indefinite"/>
            </path>
          </svg>
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-cyan-400 rounded-full opacity-60"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animation: `float-${i % 3} ${3 + Math.random() * 4}s infinite ease-in-out`
              }}
            />
          ))}
        </div>

        {/* Left content */}
        <div className="relative z-10 flex flex-col h-full text-white w-full px-6 lg:px-12 py-6 lg:py-12">
          <div className="flex items-center mb-6 lg:mb-0">
            <img src="/logo.png" alt="SamurAI Logo" className="h-8 lg:h-12 w-auto" />
          </div>
          <div className="flex flex-col space-y-4 lg:space-y-6 mt-8 lg:mt-16">
            <h1 className="text-3xl lg:text-5xl font-bold leading-tight">
              Secure<br/>
              <span className="text-[#00E6E3]">password</span><br/>
              recovery
            </h1>
            <p className="text-white text-sm lg:text-base opacity-90">
              Your security is our priority. Multi-factor authentication ensures only you can reset your password.
            </p>
            <div className="space-y-3 lg:space-y-4">
              {["Multi-factor authentication", "End-to-end encryption", "Audit trail for compliance"].map((f, i) => (
                <div key={i} className="flex items-center space-x-3">
                  <div className="w-5 h-5 bg-[#00D4D4] rounded-full flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                    </svg>
                  </div>
                  <span className="text-white text-sm">{f}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center lg:p-16 p-6">
        <div className="w-full max-w-lg space-y-6">
          <h2 className="text-3xl font-bold text-gray-900 text-center">Reset your password</h2>
          <p className="text-gray-600 text-center">Enter your new password and confirm it below.</p>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#00D4D4]"
                placeholder="Enter new password"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-[#00D4D4]"
                placeholder="Confirm new password"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[#00D4D4] text-white rounded-lg hover:bg-[#00B8B8]"
            >
              {isSubmitting ? 'Resetting...' : 'Reset Password →'}
            </button>

            <div className="text-center mt-2">
              <p className="text-sm text-gray-600 mb-2">Didn't receive the email?</p>
              <button
                type="button"
                disabled={isResending}
                onClick={handleResendEmail}
                className="text-[#00D4D4] hover:text-[#00B8B8] text-sm font-medium disabled:opacity-50"
              >
                {isResending ? 'Sending...' : 'Resend email'}
              </button>
            </div>
          </form>

          <div className="text-center mt-6">
            <a href="/signin" className="text-[#00D4D4] hover:underline text-sm font-medium">Back to Sign In</a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;

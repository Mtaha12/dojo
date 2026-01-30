import React, { useState } from 'react';
import authService from '../../services/authService';
import { showSuccess, showError } from '../../utils/toast';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    try {
   
      await authService.forgotPassword(email);
      showSuccess('Password reset link sent to your email!');
    } catch (error) {
      console.error(error);
      showError(error.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="w-full min-h-screen bg-[#F9F9F9] dark:bg-gray-900 flex flex-col lg:flex-row">

      <div 
        className="relative overflow-hidden lg:w-[536px] w-full lg:sticky lg:top-0 lg:h-screen h-[400px] lg:min-h-0 min-h-[400px]" 
        style={{ 
          background: '#071437',
          flexShrink: 0
        }}
      >
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Animated Waves */}
          <div className="absolute inset-0">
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
          </div>
          
          {/* Animated Points */}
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

        <style jsx>{`
          @keyframes fade-in {
            0% { opacity: 0; transform: translateY(20px); }
            100% { opacity: 1; transform: translateY(0); }
          }
          @keyframes slide-up {
            0% { opacity: 0; transform: translateY(30px); }
            100% { opacity: 1; transform: translateY(0); }
          }
          @keyframes slide-in {
            0% { opacity: 0; transform: translateX(-20px); }
            100% { opacity: 1; transform: translateX(0); }
          }
          @keyframes glow {
            0%, 100% { text-shadow: 0 0 20px rgba(0, 230, 227, 0.5); }
            50% { text-shadow: 0 0 30px rgba(0, 230, 227, 0.8); }
          }
          @keyframes lightning {
            0%, 100% { filter: brightness(1) drop-shadow(0 0 5px rgba(0, 230, 227, 0.3)); }
            50% { filter: brightness(1.2) drop-shadow(0 0 20px rgba(0, 230, 227, 0.8)); }
          }
          @keyframes float-0 {
            0%, 100% { transform: translateY(0px) translateX(0px); }
            33% { transform: translateY(-10px) translateX(5px); }
            66% { transform: translateY(5px) translateX(-5px); }
          }
          @keyframes float-1 {
            0%, 100% { transform: translateY(0px) translateX(0px); }
            33% { transform: translateY(8px) translateX(-3px); }
            66% { transform: translateY(-6px) translateX(8px); }
          }
          @keyframes float-2 {
            0%, 100% { transform: translateY(0px) translateX(0px); }
            33% { transform: translateY(-8px) translateX(-6px); }
            66% { transform: translateY(10px) translateX(3px); }
          }
          @keyframes fade-in-form {
            0% { opacity: 0; transform: translateY(20px); }
            100% { opacity: 1; transform: translateY(0); }
          }
          @keyframes form-slide-up {
            0% { opacity: 0; transform: translateY(30px); }
            100% { opacity: 1; transform: translateY(0); }  
          }
          @keyframes button-float {
            0% { opacity: 0; transform: translateY(10px); }
            100% { opacity: 1; transform: translateY(0); }
          }
          @keyframes input-float {
            0% { opacity: 0; transform: translateY(15px); }
            100% { opacity: 1; transform: translateY(0); }
          }
        `}</style>

        {/* Content */}
        <div className="relative z-10 flex flex-col h-full text-white w-full px-6 lg:px-12 py-6 lg:py-12">
          {/* Logo */}
          <div className="flex items-center mb-6 lg:mb-0">
            <img 
              src="/logo.png" 
              alt="SamurAI Logo" 
              className="h-8 lg:h-12 w-auto"
              style={{ 
                maxWidth: '273px'
              }} 
            />
          </div>

          {/* Main Content */}
          <div className="flex flex-col space-y-4 lg:space-y-6 mt-8 lg:mt-16">
            <div className="space-y-4 lg:space-y-6">
              <h1 
                className="text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold leading-tight animate-fade-in"
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  color: '#FFF'
                }}
              >
                Secure<br />
                <span style={{ color: '#00E6E3' }} className="animate-glow">password</span><br />
                recovery
              </h1>
              
              <p className="text-white text-sm lg:text-base leading-relaxed opacity-90 animate-slide-up">
                Your security is our priority. We use enterprise-grade multi-factor authentication to ensure only you can reset your password.
              </p>
            </div>

            {/* Features */}
            <div className="space-y-3 lg:space-y-4">
              {[
                "Multi-factor authentication required",
                "End-to-end encrypted process", 
                "Audit trail for compliance"
              ].map((feature, index) => (
                <div key={index} className="flex items-center space-x-3 lg:space-x-4 animate-slide-in" style={{ animationDelay: `${index * 0.2}s` }}>
                  <div className="w-5 h-5 lg:w-6 lg:h-6 bg-[#00D4D4] rounded-full flex items-center justify-center flex-shrink-0 animate-pulse">
                    <svg className="w-3 h-3 lg:w-4 lg:h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="text-white font-medium text-sm lg:text-base">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Lock Image - Positioned at top right for mobile, very bottom for large screens */}
          <div className="absolute top-4 right-4 lg:bottom-0 lg:left-1/2 lg:right-auto lg:top-auto lg:transform lg:-translate-x-1/2 lg:translate-y-2">
            <div className="relative">
              <img 
                src="/lock.png" 
                alt="Security Lock" 
                className="w-20 h-20 lg:w-40 lg:h-40 xl:w-44 xl:h-44"
                style={{
                  animation: 'lightning 3s infinite ease-in-out',
                  maxWidth: '220px',
                  maxHeight: '220px'
                }}
              />
              {/* Lightning effect overlay */}
              <div className="absolute inset-0 bg-gradient-radial from-cyan-400/20 via-transparent to-transparent animate-ping" style={{ animationDuration: '2s' }}></div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Password Reset Form */}
      <div className="flex-1 flex items-center justify-center lg:p-16 p-6">
        <div className="w-full max-w-lg space-y-6 animate-fade-in-form" style={{ animationDelay: '0.5s' }}>
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center space-x-3">
            <img src="/logo.png" alt="SamurAI Logo" className="h-8 w-8" />
            <div className="text-xl font-bold text-gray-800 dark:text-white">
              The SamurAI <span className="text-[#00D4D4]">dojo</span>
            </div>
          </div>

          {/* Email Icon */}
          <div className="flex justify-center mb-8 animate-input-float" style={{ animationDelay: '0.8s' }}>
            <div className="w-20 h-20 bg-[#E6F7FF] dark:bg-gray-800 border-2 border-[#00D4D4] rounded-2xl flex items-center justify-center">
              <svg className="w-10 h-10 text-[#00D4D4]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
          </div>

          {/* Form Header */}
          <div className="text-center mb-8 animate-form-slide-up" style={{ animationDelay: '1.0s' }}>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Reset your password</h2>
            <p className="text-gray-600 dark:text-gray-300">Enter your corporate email address and we'll help you reset your password securely</p>
          </div>

          {/* Reset Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="animate-input-float" style={{ animationDelay: '1.2s' }}>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Corporate Email Address
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400 group-focus-within:text-[#00D4D4] transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-300 hover:shadow-md focus:shadow-lg placeholder-gray-500 dark:placeholder-gray-400"
                  placeholder="john.doe@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#00D4D4] hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#00D4D4] transition-colors animate-button-float"
            >
              {loading ? 'Sending...' : 'Send Reset Link →'}
            </button>
          </form>

                
          <div className="text-center animate-input-float" style={{ animationDelay: '1.6s' }}>
            <a href="/signin" className="inline-flex items-center text-[#00D4D4] hover:underline text-sm font-medium">
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Sign In
            </a>
          </div>

          {/* Security Notice */}
          <div className="bg-[#E6F7FF] border border-[#91D5FF] rounded-lg p-4 animate-input-float" style={{ animationDelay: '1.8s' }}>
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-[#1890FF] mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="text-sm">
                <p className="font-medium text-[#1890FF] mb-1">Security Notice</p>
                <p className="text-gray-700">
                  If you don't receive a password reset, please contact our security team immediately at security@samuraidojo.com
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;

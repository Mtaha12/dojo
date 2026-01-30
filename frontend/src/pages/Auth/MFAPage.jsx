import React, { useState } from 'react';

const MFAPage = () => {
  const [verificationMethod, setVerificationMethod] = useState('authenticator');
  const [code, setCode] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Verification submitted:', { method: verificationMethod, code });
  };

  return (
    <div className="w-full min-h-screen bg-[#F9F9F9] flex flex-col lg:flex-row">
      {/* Left Panel - Marketing Content */}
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
                <span style={{ color: '#00E6E3' }} className="animate-glow">verification</span><br />
                process
              </h1>
              
              <p className="text-white text-sm lg:text-base leading-relaxed opacity-90 animate-slide-up">
                Your security is our priority. We use enterprise-grade multi-factor authentication to ensure only you can access your account.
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

      {/* Right Panel - MFA Verification Form */}
      <div className="flex-1 flex items-center justify-center lg:p-16 p-6">
        <div className="w-full max-w-lg space-y-6 animate-fade-in-form" style={{ animationDelay: '0.5s' }}>
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center space-x-3">
            <img src="/logo.png" alt="SamurAI Logo" className="h-8 w-8" />
            <div className="text-xl font-bold text-gray-800">
              The SamurAI <span className="text-[#00D4D4]">dojo</span>
            </div>
          </div>

          {/* Form Header */}
          <div className="text-center mb-8">
            <h2 className="text-xl font-medium text-gray-500 mb-2">Choose verification method:</h2>
          </div>

          {/* Verification Methods */}
          <div className="space-y-4 animate-form-slide-up" style={{ animationDelay: '0.8s' }}>
            {/* Authenticator App */}
            <div 
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all duration-300 ${
                verificationMethod === 'authenticator' 
                  ? 'border-[#00D4D4] bg-[#E6F7FF]' 
                  : 'border-gray-300 hover:border-[#00D4D4]'
              }`}
              onClick={() => setVerificationMethod('authenticator')}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-[#00D4D4] rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Authenticator App</h3>
                    <p className="text-sm text-gray-600">Microsoft Authenticator, Google Authenticator</p>
                  </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  verificationMethod === 'authenticator' 
                    ? 'border-[#00D4D4] bg-[#00D4D4]' 
                    : 'border-gray-300'
                }`}>
                  {verificationMethod === 'authenticator' && (
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
              </div>
            </div>

            {/* SMS Text Message */}
            <div 
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all duration-300 ${
                verificationMethod === 'sms' 
                  ? 'border-[#00D4D4] bg-[#E6F7FF]' 
                  : 'border-gray-300 hover:border-[#00D4D4]'
              }`}
              onClick={() => setVerificationMethod('sms')}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gray-400 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">SMS Text Message</h3>
                    <p className="text-sm text-gray-600">Send code to •••• •••• 1234</p>
                  </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  verificationMethod === 'sms' 
                    ? 'border-[#00D4D4] bg-[#00D4D4]' 
                    : 'border-gray-300'
                }`}>
                  {verificationMethod === 'sms' && (
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
              </div>
            </div>

            {/* Backup Recovery Code */}
            <div 
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all duration-300 ${
                verificationMethod === 'backup' 
                  ? 'border-[#00D4D4] bg-[#E6F7FF]' 
                  : 'border-gray-300 hover:border-[#00D4D4]'
              }`}
              onClick={() => setVerificationMethod('backup')}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gray-400 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Backup Recovery Code</h3>
                    <p className="text-sm text-gray-600">Use one of your backup codes</p>
                  </div>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  verificationMethod === 'backup' 
                    ? 'border-[#00D4D4] bg-[#00D4D4]' 
                    : 'border-gray-300'
                }`}>
                  {verificationMethod === 'backup' && (
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Code Input */}
          <div className="space-y-4 animate-input-float" style={{ animationDelay: '1.2s' }}>
            <label className="block text-sm font-medium text-gray-700 text-center">
              Enter your authenticator code
            </label>
            
            <div className="flex justify-center">
              <input
                type="text"
                maxLength="6"
                className="w-48 text-center py-4 text-2xl font-mono tracking-widest border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-300"
                placeholder="● ● ● ● ● ●"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            
            <p className="text-center text-sm text-gray-500">
              6-digit code from your authenticator app
            </p>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#00D4D4] hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#00D4D4] transition-colors animate-button-float"
            style={{ animationDelay: '1.4s' }}
          >
            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Verify and Continue
          </button>

          {/* Cancel Link */}
          <div className="text-center animate-input-float" style={{ animationDelay: '1.6s' }}>
            <button className="text-gray-600 hover:text-gray-800 text-sm font-medium">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MFAPage;

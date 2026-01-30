import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { showError, showSuccess } from '../../utils/toast';

const OTPVerificationPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, setAuth } = useAuthStore();
  
  const [selectedMethod, setSelectedMethod] = useState('sms'); 
  const [verificationCode, setVerificationCode] = useState('');
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [userContact, setUserContact] = useState({ email: '', phoneNumber: '' });
  const [isLoading, setIsLoading] = useState(false);
  useEffect(() => {
    let userData = location.state?.userData;
  
    if (!userData) {
      const storedUser = localStorage.getItem('pendingUser') || localStorage.getItem('samurai_user_data');
      if (storedUser) {
        try {
          userData = JSON.parse(storedUser);
        } catch (e) {
          console.error('Failed to parse stored user data:', e);
        }
      }
    }
  
    console.log("🔍 Raw user data:", userData);
    
    if (userData) {
      // Handle different data structures
      // Could be: userData.user.email OR userData.email OR userData.data.user.email
      const userObj = userData.user || userData.data?.user || userData;
      
      const email = userObj.email || userData.email || '';
      const phoneNumber = userObj.phoneNumber || userData.phoneNumber || '';
      
      console.log("📧 Extracted email:", email);
      console.log("📱 Extracted phoneNumber:", phoneNumber);
      
      setUserContact({
        email: email,
        phoneNumber: phoneNumber
      });
    }
  
    // Don't redirect if we have at least email or phone
    const hasEmail = userData?.user?.email || userData?.email || userData?.data?.user?.email;
    const hasPhone = userData?.user?.phoneNumber || userData?.phoneNumber || userData?.data?.user?.phoneNumber;
    
    if (!hasEmail && !hasPhone) {
      console.warn('⚠️ No email or phone number found, redirecting to signin');
      navigate('/signin');
    }
  }, [location.state, navigate]);
  
  const handleSendCode = async () => {
    console.log('🔍 Current userContact state:', userContact);
    console.log('🔍 Selected method:', selectedMethod);
    
    if (!userContact.email && selectedMethod === 'email') {
      showError('Email address not available');
      return;
    }
    if (!userContact.phoneNumber && selectedMethod === 'sms') {
      console.error('❌ Phone number missing from userContact:', userContact);
      showError('Phone number not available. Please sign in again.');
      return;
    }
  
    setIsLoading(true);
  
    try {
      const endpoint = selectedMethod === 'sms'
        ? '/api/auth/send-login-sms'
        : '/api/auth/send-login-email';
  
      const payload = selectedMethod === 'sms'
        ? { phoneNumber: userContact.phoneNumber, email: userContact.email }
        : { email: userContact.email };
  
      console.log(`📤 Sending ${selectedMethod.toUpperCase()} request to:`, endpoint);
      console.log('📦 Payload:', payload);
  
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
  
      const data = await response.json();
      console.log('📥 Response:', data);
  
      // ✅ un seul check propre
      if (response.ok && (data.success || (data.message && data.message.toLowerCase().includes("success")))) {
        setIsCodeSent(true);
        showSuccess(data.message || `Verification code sent to your ${selectedMethod === 'sms' ? 'phone' : 'email'}!`);
      } else {
        throw new Error(data.message || `Failed to send ${selectedMethod.toUpperCase()} code`);
      }
  
    } catch (error) {
      console.error(`❌ ${selectedMethod.toUpperCase()} send error:`, error);
      showError(error.message || `Failed to send verification code via ${selectedMethod.toUpperCase()}`);
    } finally {
      setIsLoading(false);
    }
  };
  
  
  const handleVerifyCode = async () => {
    if (verificationCode.length !== 6) {
      showError('Please enter a valid 6-digit verification code');
      return;
    }

    setIsVerifying(true);

    try {
      const endpoint = selectedMethod === 'sms' ? '/api/auth/verify-otp-sms' : '/api/auth/verify-otp-email';
      const payload = {
        code: verificationCode,
        email: userContact.email,
        ...(selectedMethod === 'sms' && { phoneNumber: userContact.phoneNumber })
      };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        if (data.token) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('samurai_auth_token', data.token);
          if (data.refreshToken) {
            localStorage.setItem('refreshToken', data.refreshToken);
            localStorage.setItem('samurai_refresh_token', data.refreshToken);
          }

          setAuth({
            user: data.data?.user || user,
            profile: data.data?.profile || null,
            workspaces: data.data?.workspaces || [],
            token: data.token,
            refreshToken: data.refreshToken
          });
        }

        showSuccess('Login successful!');
        
        // Use backend's redirectTo if available, otherwise fallback to legacy logic
        setTimeout(() => {
          if (data.redirectTo) {
            console.log('🔄 Using backend redirectTo:', data.redirectTo);
            navigate(data.redirectTo);
          } else {
            // Fallback to legacy profiling status check
            const profileStatus = data.data?.user?.legacyProfilingStatus;
            if (profileStatus && profileStatus.isComplete === false) {
              navigate('/profiling/professional-identity');
            } else {
              navigate('/dashboard');
            }
          }
        }, 1000);
      
      } else {
        throw new Error(data.message || 'Verification failed');
      }
    } catch (error) {
      console.error('❌ Verification error:', error);
      if (error.message.includes('incorrect') || error.message.includes('invalid')) {
        showError('Code incorrect. Please check and try again.');
      } else {
        showError(error.message || 'Verification failed');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setVerificationCode(value);
  };

  const handleMethodChange = (method) => {
    setSelectedMethod(method);
    setIsCodeSent(false);
    setVerificationCode('');
  };

  const maskContact = (contact, type) => {
    if (type === 'email') {
      const [username, domain] = contact.split('@');
      return `${username.substring(0, 2)}****@${domain}`;
    } else if (type === 'phone') {
      return `****${contact.slice(-4)}`;
    }
    return contact;
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Animated Background Elements - Falling Circles with Lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Falling animated circles with trailing lines */}
        {[...Array(12)].map((_, i) => (
          <div
            key={`falling-element-${i}`}
            className="absolute"
            style={{
              left: `${Math.random() * 100}%`,
              top: `-${Math.random() * 20}%`,
              animation: `fall-${i % 3} ${8 + Math.random() * 4}s linear infinite`,
              animationDelay: `${Math.random() * 5}s`
            }}
          >
            {/* Vertical line trailing behind circle */}
            <div
              className="absolute w-0.5 bg-gradient-to-b from-transparent via-cyan-400 to-transparent"
              style={{
                height: '120px',
                left: '5px',
                top: '-120px',
                opacity: 0.3
              }}
            />
            {/* Falling circle */}
            <div
              className="w-3 h-3 rounded-full bg-cyan-400"
              style={{
                opacity: 0.5 + Math.random() * 0.3
              }}
            />
          </div>
        ))}
      </div>

      {/* Bottom Multi-Wave Pattern */}
      <svg
        className="absolute bottom-0 left-0 w-full pointer-events-none"
        viewBox="0 0 1440 400"
        preserveAspectRatio="none"
        style={{ height: '300px' }}
      >
        <defs>
          <linearGradient id="wave-gradient-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00D4D4" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#00B8B8" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#00D4D4" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="wave-gradient-2" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00D4D4" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#00B8B8" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#00D4D4" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="wave-gradient-3" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00D4D4" stopOpacity="0.08" />
            <stop offset="50%" stopColor="#00B8B8" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#00D4D4" stopOpacity="0.08" />
          </linearGradient>
        </defs>
        
        {/* Wave 1 - Front layer with grid pattern */}
        <path
          fill="url(#wave-gradient-1)"
          d="M0,160L48,170C96,180,192,200,288,200C384,200,480,180,576,165C672,150,768,140,864,145C960,150,1056,170,1152,175C1248,180,1344,170,1392,165L1440,160L1440,400L0,400Z"
        >
          <animate attributeName="d" dur="12s" repeatCount="indefinite"
            values="M0,160L48,170C96,180,192,200,288,200C384,200,480,180,576,165C672,150,768,140,864,145C960,150,1056,170,1152,175C1248,180,1344,170,1392,165L1440,160L1440,400L0,400Z;
                    M0,180L48,175C96,170,192,160,288,160C384,160,480,170,576,185C672,200,768,220,864,215C960,210,1056,180,1152,170C1248,160,1344,170,1392,175L1440,180L1440,400L0,400Z;
                    M0,160L48,170C96,180,192,200,288,200C384,200,480,180,576,165C672,150,768,140,864,145C960,150,1056,170,1152,175C1248,180,1344,170,1392,165L1440,160L1440,400L0,400Z"
          />
        </path>
        
        {/* Wave 2 - Middle layer */}
        <path
          fill="url(#wave-gradient-2)"
          d="M0,240L48,235C96,230,192,220,288,220C384,220,480,230,576,245C672,260,768,280,864,275C960,270,1056,240,1152,230C1248,220,1344,230,1392,235L1440,240L1440,400L0,400Z"
        >
          <animate attributeName="d" dur="15s" repeatCount="indefinite"
            values="M0,240L48,235C96,230,192,220,288,220C384,220,480,230,576,245C672,260,768,280,864,275C960,270,1056,240,1152,230C1248,220,1344,230,1392,235L1440,240L1440,400L0,400Z;
                    M0,260L48,255C96,250,192,240,288,240C384,240,480,250,576,265C672,280,768,300,864,295C960,290,1056,260,1152,250C1248,240,1344,250,1392,255L1440,260L1440,400L0,400Z;
                    M0,240L48,235C96,230,192,220,288,220C384,220,480,230,576,245C672,260,768,280,864,275C960,270,1056,240,1152,230C1248,220,1344,230,1392,235L1440,240L1440,400L0,400Z"
          />
        </path>
        
        {/* Wave 3 - Back layer */}
        <path
          fill="url(#wave-gradient-3)"
          d="M0,300L48,295C96,290,192,280,288,280C384,280,480,290,576,305C672,320,768,340,864,335C960,330,1056,300,1152,290C1248,280,1344,290,1392,295L1440,300L1440,400L0,400Z"
        >
          <animate attributeName="d" dur="18s" repeatCount="indefinite"
            values="M0,300L48,295C96,290,192,280,288,280C384,280,480,290,576,305C672,320,768,340,864,335C960,330,1056,300,1152,290C1248,280,1344,290,1392,295L1440,300L1440,400L0,400Z;
                    M0,320L48,315C96,310,192,300,288,300C384,300,480,310,576,325C672,340,768,360,864,355C960,350,1056,320,1152,310C1248,300,1344,310,1392,315L1440,320L1440,400L0,400Z;
                    M0,300L48,295C96,290,192,280,288,280C384,280,480,290,576,305C672,320,768,340,864,335C960,330,1056,300,1152,290C1248,280,1344,290,1392,295L1440,300L1440,400L0,400Z"
          />
        </path>
        
        {/* Grid pattern overlay on waves */}
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(0, 212, 212, 0.05)" strokeWidth="0.5"/>
        </pattern>
        <rect x="0" y="150" width="1440" height="250" fill="url(#grid)" />
      </svg>

      <style>{`
        @keyframes fall-0 {
          0% { transform: translateY(0) translateX(0); }
          100% { transform: translateY(100vh) translateX(-20px); }
        }
        @keyframes fall-1 {
          0% { transform: translateY(0) translateX(0); }
          100% { transform: translateY(100vh) translateX(30px); }
        }
        @keyframes fall-2 {
          0% { transform: translateY(0) translateX(0); }
          100% { transform: translateY(100vh) translateX(-10px); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.6; }
        }
      `}</style>

      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 max-w-md w-full relative z-10 border border-gray-100 dark:border-gray-700">
        {/* Header with Logo */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-6">
            <img 
              src="/lighlogo.png" 
              alt="Logo" 
              className="h-12 w-auto"
              onError={(e) => { e.target.src = '/logo.png' }}
            />
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">Choose verification method:</p>
        </div>

        {/* Verification Methods */}
        <div className="space-y-3 mb-6">

          {/* SMS Text Message Option */}
          <div 
            className={`flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
              selectedMethod === 'sms' 
                ? 'border-cyan-400 bg-cyan-50 dark:bg-cyan-900/20 dark:border-cyan-400' 
                : 'border-gray-200 dark:border-gray-600 hover:border-cyan-200 dark:hover:border-cyan-400 bg-white dark:bg-gray-700'
            }`}
            onClick={() => handleMethodChange('sms')}
          >
            <div className="flex-shrink-0 mr-4">
              <div className="relative" style={{ width: '48px', height: '48px' }}>
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <polygon 
                    points="50,3 93.3,28 93.3,72 50,97 6.7,72 6.7,28" 
                    fill="white"
                    stroke={selectedMethod === 'sms' ? '#00D4D4' : '#D1D5DB'}
                    strokeWidth="2"
                  />
                </svg>
                <svg className="w-6 h-6 text-gray-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
            </div>
            <div className="flex-1">
              <h3 className={`font-semibold ${selectedMethod === 'sms' ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>SMS Text Message</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Send code to {userContact.phoneNumber ? maskContact(userContact.phoneNumber, 'phone') : '•••• •••• 1234'}
              </p>
            </div>
            <div className="flex-shrink-0">
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                selectedMethod === 'sms' ? 'border-cyan-500 bg-cyan-500' : 'border-gray-300 bg-white'
              }`}>
                {selectedMethod === 'sms' && (
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            </div>
          </div>

          {/* Email Option */}
          <div 
            className={`flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
              selectedMethod === 'email' 
                ? 'border-cyan-400 bg-cyan-50' 
                : 'border-gray-200 hover:border-cyan-200 bg-white'
            }`}
            onClick={() => handleMethodChange('email')}
          >
            <div className="flex-shrink-0 mr-4">
              <div className="relative" style={{ width: '48px', height: '48px' }}>
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <polygon 
                    points="50,3 93.3,28 93.3,72 50,97 6.7,72 6.7,28" 
                    fill="white"
                    stroke={selectedMethod === 'email' ? '#00D4D4' : '#D1D5DB'}
                    strokeWidth="2"
                  />
                </svg>
                <svg className="w-6 h-6 text-gray-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
            </div>
            <div className="flex-1">
              <h3 className={`font-semibold ${selectedMethod === 'email' ? 'text-gray-900' : 'text-gray-700'}`}>Email Verification</h3>
              <p className="text-xs text-gray-500">
                Send code to {userContact.email ? maskContact(userContact.email, 'email') : 'ni****@esprit.tn'}
              </p>
            </div>
            <div className="flex-shrink-0">
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                selectedMethod === 'email' ? 'border-cyan-500 bg-cyan-500' : 'border-gray-300 bg-white'
              }`}>
                {selectedMethod === 'email' && (
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Send Code Button */}
        {!isCodeSent && (
          <button
            onClick={handleSendCode}
            disabled={isLoading}
            className="w-full bg-[#00D4D4] hover:bg-[#00B8B8] text-white font-semibold py-3 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed mb-4 shadow-lg hover:shadow-xl"
          >
            {isLoading ? (
              <div className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Sending {selectedMethod === 'sms' ? 'SMS' : 'Email'}...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                Send {selectedMethod === 'sms' ? 'SMS' : 'Email'} Code
              </div>
            )}
          </button>
        )}

        {/* Verification Code Input */}
        {isCodeSent && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 text-center">
                Enter your authenticator code
              </label>
              <div className="flex justify-center mb-4">
                <input
                  type="text"
                  maxLength="6"
                  className="w-48 text-center py-4 text-2xl font-mono tracking-widest border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all"
                  placeholder="● ● ● ● ● ●"
                  value={verificationCode}
                  onChange={handleCodeChange}
                  autoFocus
                />
              </div>
              <p className="text-center text-sm text-gray-500 mb-4">
                6-digit code from your {selectedMethod === 'sms' ? 'phone' : 'email'}
              </p>
            </div>

            <button
              onClick={handleVerifyCode}
              disabled={verificationCode.length !== 6 || isVerifying}
              className="w-full bg-[#00D4D4] hover:bg-[#00B8B8] text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isVerifying ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Verifying...
                </div>
              ) : (
                <>
                  <svg className="w-5 h-5 inline mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Verify and Continue
                </>
              )}
            </button>

            <button
              onClick={() => {
                setIsCodeSent(false);
                setVerificationCode('');
              }}
              className="w-full text-gray-500 hover:text-gray-700 py-2 text-sm"
            >
              ← Try different method
            </button>
          </div>
        )}

        {/* Cancel Button */}
        <div className="text-center mt-6">
          <button
            onClick={() => navigate('/signin')}
            className="text-gray-500 hover:text-gray-700 text-sm"
          >
            Cancel
          </button>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">
            Powered by <span className="font-semibold text-[#00D4D4]">Okta</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default OTPVerificationPage;

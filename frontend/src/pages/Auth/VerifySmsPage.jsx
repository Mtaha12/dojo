import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import authService from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { showError, showWarning, showSuccess } from '../../utils/toast';
import AuthCarouselSidebar from '../../components/AuthCarouselSidebar';

const VerifyPhonePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user } = useAuthStore();
  const [code, setCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [userPhone, setUserPhone] = useState('');
  const [userName, setUserName] = useState('');
  const [developmentCode, setDevelopmentCode] = useState('');
  const [userContact, setUserContact] = useState({ email: '', phoneNumber: '' });
  const [AuthToken, setAuthToken] = useState('');
  const [smsSent, setSmsSent] = useState(false);
  // Get user data from location state or localStorage
  useEffect(() => {
    let userData = location.state?.userData 
      || JSON.parse(localStorage.getItem("pendingUser") || '{}') 
      || JSON.parse(localStorage.getItem("samurai_user_data") || '{}');
  
    if (userData && !userData.user) {
      userData = { user: userData };
    }
  
    if (!userData?.user?.phoneNumber) {
     
      navigate("/signin");
      return;
    }
  
    setUserContact({
      email: userData.user.email || "",
      phoneNumber: userData.user.phoneNumber || ""
    });
    setUserPhone(userData.user.phoneNumber || "");
    setUserName(userData.user.firstName || "");
  
    const authToken = location.state?.token || userData._tempToken 
      || localStorage.getItem("token") || localStorage.getItem("samurai_auth_token");
  
    setAuthToken(authToken);
  
    if (userData.user.phoneNumber && authToken) {
      handleSendSMS(userData.user.phoneNumber, userData.user.firstName || "");
    }
  }, [location.state, navigate]);
  
  const handleSendSMS = async (phoneNumber, email) => {
    try {
    
  
      console.log('🎫 Sending SMS with token:', AuthToken.substring(0, 20) + '...');
  
      const response = await fetch('/api/auth/send-login-sms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AuthToken}`
        },
        body: JSON.stringify({ 
          phoneNumber: phoneNumber,
          email: email 
        })
      });
  
      const data = await response.json();
  
      if (response.ok) {
        showSuccess(`Verification code sent to ${phoneNumber}!`);
        console.log('✅ SMS sent successfully:', data.data?.smsDetails);
      } else {
        throw new Error(data.message || 'Failed to send SMS');
      }
    } catch (error) {
      console.error('❌ SMS send error:', error);
      showError(error.message || 'Failed to send verification code');
    }
  };
  

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (code.length !== 6) {
      showError('Please enter a valid 6-digit verification code');
      return;
    }

    setIsVerifying(true);

    try {
      // Use same token prioritization as SMS sending
      let authToken = null;
      
      // First check if we have a fresh token from email verification in navigation state
      const navigationToken = location.state?.token;
      
      // Check other token sources
      const storeToken = token;
      const localToken = AuthToken;
      const samuraiToken = localStorage.getItem('samurai_auth_token');
      
      // Check for temp token in pending user data
      const pendingUser = JSON.parse(localStorage.getItem('pendingUser') || '{}');
      const tempToken = pendingUser._tempToken;
      
      console.log('🎫 SMS Verify Token Sources:', {
        navigationToken: navigationToken ? navigationToken.substring(0, 20) + '...' : 'null',
        tempToken: tempToken ? tempToken.substring(0, 20) + '...' : 'null',
        storeToken: storeToken || 'null',
        localToken: localToken ? localToken.substring(0, 20) + '...' : 'null',
        samuraiToken: samuraiToken ? samuraiToken.substring(0, 20) + '...' : 'null'
      });
      
      // Priority order: navigation token -> temp token -> local tokens
      authToken = navigationToken || tempToken || localToken || samuraiToken || storeToken;
      console.log(authService);
      if (!authToken || authToken === 'null' || authToken === 'undefined' || authToken.length < 10) {
        showError('Authentication required. Please log in again.');
        navigate('/signin');
        return;
      }
      
      console.log('🎫 Selected token for SMS verification:', authToken.substring(0, 20) + '...');

      const response = await fetch('/api/auth/verify-sms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ 
          code: code
        })
      });

      const data = await response.json();

      if (response.ok) {
        showSuccess('✅ Phone number verified successfully!');
        console.log('✅ Phone verified:', data.data);
        
        // Store updated user data and token
        if (data.token) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('samurai_auth_token', data.token);
        }
        
        if (data.data && data.data.user) {
          localStorage.setItem('userData', JSON.stringify(data.data.user));
          
          // Update auth store with user data
          const { setAuth } = useAuthStore.getState();
          setAuth({
            user: data.data.user,
            token: data.token || localStorage.getItem('token'),
            isAuthenticated: true
          });
          
          console.log('✅ Auth state updated - User authenticated');
        }
        
        // Clear pending user data
        localStorage.removeItem('pendingUser');
        
        // Smart redirect based on user status
        const user = data.data?.user;
        let redirectPath = '/profiling/professional-identity';
        
        if (user) {
          if (!user.emailVerified) {
            redirectPath = '/verify-email';
          } else if (!user.phoneVerified) {
            redirectPath = '/verify-phone';
          } else if (!user.profileCompleted) {
            redirectPath = '/profiling/professional-identity';
          } else {
            redirectPath = '/welcome';
          }
        }
          
        console.log('🔄 Smart redirecting to:', redirectPath);
        
        setTimeout(() => {
          navigate(redirectPath, { replace: true });
        }, 1500);
      } else {
        // Handle specific error cases
        if (response.status === 429) {
          showError('❌ Too many failed attempts. Please request a new code.');
        } else if (response.status === 400) {
          showError(`❌ ${data.message}`);
        } else {
          throw new Error(data.message || 'Verification failed');
        }
      }
    } catch (error) {
      console.error('❌ Phone verification failed:', error);
      showError(error.message || 'Invalid or expired verification code');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;

    setIsResending(true);

    try {
      // Get token from multiple sources with validation
      let authToken = null;
      
      if (token && token !== 'null' && token !== 'undefined' && token.length > 10) {
        authToken = token;
      }
      else if (localStorage.getItem('token') && localStorage.getItem('token') !== 'null') {
        authToken = localStorage.getItem('token');
      }
      else if (localStorage.getItem('samurai_auth_token') && localStorage.getItem('samurai_auth_token') !== 'null') {
        authToken = localStorage.getItem('samurai_auth_token');
      }
      
      if (!authToken) {
        showError('Authentication required. Please log in again.');
        navigate('/signin');
        return;
      }

      const response = await fetch('/api/auth/resend-verification-sms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ 
          phoneNumber: userPhone,
          username: userName 
        })
      });

      const data = await response.json();

      if (response.ok) {
        
        setResendCooldown(60); // 60 second cooldown
        
        // Countdown timer
        const timer = setInterval(() => {
          setResendCooldown(prev => {
            if (prev <= 1) {
              clearInterval(timer);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
        
        if (response.ok) {
          
          console.log('✅ SMS sent successfully');
          showSuccess('SMS sent successfully! Please check your phone.');
          setSmsSent(true);
        } else {
          console.error('❌ SMS send failed:', data);
          
          // Handle token expiration specifically
          if (response.status === 401 && (data.code === 'TOKEN_EXPIRED' || data.message?.includes('expired'))) {
            console.log('🔑 Token expired, redirecting to login');
            showError('Your session has expired. Please log in again.');
            // Clear expired tokens
            localStorage.removeItem('token');
            localStorage.removeItem('samurai_auth_token');
            localStorage.removeItem('pendingUser');
            navigate('/login'); // Change '/signin' to '/login'
            return;
          }
          
          throw new Error(data.message || 'Failed to send SMS');
        }
      } else {
        if (response.status === 429) {
          const retryAfter = data.retryAfter || 60;
          showError(`❌ Please wait ${retryAfter} seconds before requesting a new code.`);
        } else {
          throw new Error(data.message || 'Failed to resend SMS');
        }
      }
    } catch (error) {
      console.error('❌ Resend SMS error:', error);
      showError(error.message || 'Failed to resend verification code');
    } finally {
      setIsResending(false);
    }
  };

  // Handle verification code input (only numbers, max 6 digits)
  const handleCodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setCode(value);
  };

  return (
    <div className="w-full min-h-screen bg-[#F9F9F9] dark:bg-gray-900 flex flex-col lg:flex-row">
      {/* Carousel Sidebar */}
      <AuthCarouselSidebar />

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center lg:p-16 p-6">
        <div className="w-full max-w-lg space-y-6">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-[#00D4D4] rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">Verify your phone number</h2>
            <p className="text-gray-600 dark:text-gray-300">Enter the 6-digit code we sent to <strong>{userPhone}</strong></p>
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 text-center">
              Enter verification code
            </label>
            <form onSubmit={handleSubmit}>
              <div className="flex justify-center">
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength="6"
                  className="w-48 text-center py-4 text-2xl font-mono tracking-widest border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-300 placeholder-gray-500 dark:placeholder-gray-400"
                  placeholder="000000"
                  value={code}
                  onChange={handleCodeChange}
                  autoComplete="one-time-code"
                  autoFocus
                  onKeyDown={(e) => {
                    // Prevent form submission on Enter unless code is complete
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (code.length === 6 && !isVerifying) {
                        handleSubmit(e);
                      }
                    }
                  }}
                />
              </div>
            </form>
            <p className="text-center text-sm text-gray-500">Enter the 6-digit code from SMS</p>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isVerifying || code.length !== 6}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#00D4D4] hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#00D4D4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isVerifying ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Verifying...
              </div>
            ) : (
              'Verify Phone Number'
            )}
          </button>

          <div className="text-center">
            <p className="text-sm text-gray-600 mb-2">Didn't receive the code?</p>
            <button 
              type="button"
              onClick={handleResend}
              disabled={resendCooldown > 0 || isResending}
              className="text-[#00D4D4] hover:text-[#00B8B8] text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isResending ? 'Sending...' : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
            </button>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="text-gray-600 hover:text-gray-800 text-sm font-medium"
            >
              ← Back to Registration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyPhonePage;

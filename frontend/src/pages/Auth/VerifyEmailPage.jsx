import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AuthCarouselSidebar from '../../components/AuthCarouselSidebar';
import { useAuthStore } from '../../store/authStore';
import { showError, showSuccess } from '../../utils/toast';
import authService from '../../services/authService';

const VerifyEmailPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [userContact, setUserContact] = useState({ email: '', phoneNumber: '' });
  const [initialEmailSent, setInitialEmailSent] = useState(false);

  useEffect(() => {
    // 1️⃣ Essayer de récupérer userData depuis location.state
    let userData = location.state?.userData;
  
    // 2️⃣ Si absent, fallback sur localStorage
    if (!userData) {
      const storedUser = localStorage.getItem('pendingUser') || localStorage.getItem('samurai_user_data');
      if (storedUser) {
        userData = JSON.parse(storedUser);
      }
    }
  
    console.log("user data",userData);
    if (userData) {
      setUserContact({
        email: userData.user.email || '',
        phoneNumber: userData.user.phoneNumber || ''
      });
    }
  
    // 4️⃣ Redirection vers sign-in uniquement si aucune info utilisateur
    if (!userData?.user?.email && !userData?.user.phoneNumber) {
      navigate('/signin');
    }
  }, [location.state, navigate]);

  // Auto-send verification email when page loads
  useEffect(() => {
    const sendInitialVerificationEmail = async () => {
      if (userContact.email && !initialEmailSent) {
        console.log('📧 Auto-sending verification email on page load...');
        setInitialEmailSent(true);
        setIsResending(true);
        
        try {
          await authService.resendVerificationCode(userContact.email);
          showSuccess('Verification code sent to your email!');
        } catch (error) {
          console.error('❌ Auto-send verification error:', error);
          showError('Failed to send verification code. You can request a new one using the resend button.');
        } finally {
          setIsResending(false);
        }
      }
    };

    sendInitialVerificationEmail();
  }, [userContact.email, initialEmailSent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
  
    const email = userContact.email;
  
    if (!email) {
      showError('Email not available');
      return;
    }
  
    if (code.length !== 6) {
      showError('Please enter a valid 6-digit verification code');
      return;
    }
  
    setIsVerifying(true);
  
    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      });
  
      const data = await response.json();
  
      if (response.ok) {
        // Stocke le token et met à jour l'état auth
        if (data.token) {
          localStorage.setItem('token', data.token);
          localStorage.setItem('samurai_auth_token', data.token);
          if (data.refreshToken) {
            localStorage.setItem('refreshToken', data.refreshToken);
            localStorage.setItem('samurai_refresh_token', data.refreshToken);
          }
  
          setAuth({
            user: data.data.user,
            token: data.token,
            refreshToken: data.refreshToken
          });
        }
  
        localStorage.removeItem('pendingUser');
        setShowThankYouModal(true);
        
        showSuccess('Email verified successfully!');
        const pendingUserData = { user: data.data.user, _tempToken: data.token };
        localStorage.setItem("pendingUser", JSON.stringify(pendingUserData));
  
        // 3️⃣ Navigue vers VerifyPhonePage en passant state complet
        navigate("/verify-phone", { state: { userData: pendingUserData, token: data.token } });
        
      } else {
        throw new Error(data.message || 'Email verification failed');
      }
    } catch (error) {
      console.error('❌ Email verification error:', error);
      showError(error.message || 'Failed to verify email');
    } finally {
      setIsVerifying(false);
    }
  };
  

  const handleResend = async () => {
    const email = userContact.email;
    if (!email) {
      showError('Email not found. Please register again.');
      return;
    }

    setIsResending(true);

    try {
      await authService.resendVerificationCode(email);
    } catch (error) {
      console.error('❌ Resend error:', error);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F9F9F9] dark:bg-gray-900 flex flex-col lg:flex-row">
      {/* Left Panel - Carousel Marketing Content */}
      <AuthCarouselSidebar />

      {/* Right Panel - Email Verification Form */}
      <div className="flex-1 flex items-center justify-center lg:p-16 p-6">
        <div className="w-full max-w-lg space-y-6 animate-fade-in-form" style={{ animationDelay: '0.5s' }}>
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center space-x-3">
            <img src="/lighlogo.png" alt="SamurAI Logo" className="h-12 w-42" />
        
          </div>

          {/* Form Header */}
          <div className="text-center mb-8 animate-form-slide-up" style={{ animationDelay: '0.8s' }}>
            <div className="w-16 h-16 bg-[#00D4D4] rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">Verify your email</h2>
            <p className="text-gray-600 dark:text-gray-300">We sent a verification code to your email address</p>
          </div>

          <style>{`
            .animate-fade-in-form { animation: fade-in-form 1s ease-out both; }
            .animate-form-slide-up { animation: form-slide-up 0.8s ease-out both; }
            .animate-button-float { animation: button-float 0.6s ease-out both; }
            .animate-input-float { animation: input-float 0.6s ease-out both; }
            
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

          {/* Code Input */}
          <div className="space-y-4 animate-input-float" style={{ animationDelay: '1.2s' }}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 text-center">
              Enter verification code
            </label>
            
            <div className="flex justify-center">
              <input
                type="text"
                maxLength="6"
                className="w-48 text-center py-4 text-2xl font-mono tracking-widest border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-300 placeholder-gray-500 dark:placeholder-gray-400"
                placeholder="● ● ● ● ● ●"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            
            <p className="text-center text-sm text-gray-500 dark:text-gray-400">
              Enter the 6-digit code from your email
            </p>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={code.length !== 6 || isVerifying}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#00D4D4] hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#00D4D4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed animate-button-float"
            style={{ animationDelay: '1.4s' }}
          >
            {isVerifying ? (
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            {isVerifying ? 'Verifying...' : 'Verify Email'}
          </button>

          {/* Resend Code */}
          <div className="text-center animate-input-float" style={{ animationDelay: '1.6s' }}>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">Didn't receive the code?</p>
            <button 
              onClick={handleResend}
              disabled={isResending}
              className="text-[#00D4D4] hover:text-[#00B8B8] text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isResending ? 'Sending...' : 'Resend code'}
            </button>
          </div>

          {/* Back Link */}
          <div className="text-center animate-input-float" style={{ animationDelay: '1.8s' }}>
            <a href="/signin" className="text-gray-600 hover:text-gray-800 text-sm font-medium">
              ← Back to Sign In
            </a>
          </div>
        </div>
      </div>

      {/* Thank You Success Modal */}
      {showThankYouModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center animate-scale-in">
            {/* Success Icon */}
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce-in">
              <svg className="w-10 h-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            
            {/* Thank You Message */}
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              🎉 Thank you for verifying your email!
            </h2>
            
            <p className="text-gray-600 mb-6 leading-relaxed">
              Your email has been successfully verified. Please log in again to verify your phone number and complete your profile setup.
            </p>
            
            {/* Continue Button */}
            <button
              onClick={() => {
                setShowThankYouModal(false);
                setTimeout(() => navigate('/signin'), 300);
              }}
              className="w-full bg-[#00D4D4] hover:bg-[#00B8B8] text-white font-medium py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 animate-slide-up"
            >
              Continue to Login
            </button>
            
            {/* Additional Info */}
            <p className="text-sm text-gray-500 mt-4">
              Complete your phone verification and profile to get started
            </p>
          </div>
        </div>
      )}

      <style >{`
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out;
        }
        .animate-scale-in {
          animation: scaleIn 0.4s ease-out;
        }
        .animate-bounce-in {
          animation: bounceIn 0.6s ease-out;
        }
        .animate-slide-up {
          animation: slideUp 0.5s ease-out;
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes scaleIn {
          from { 
            opacity: 0; 
            transform: scale(0.8) translateY(-20px); 
          }
          to { 
            opacity: 1; 
            transform: scale(1) translateY(0); 
          }
        }
        
        @keyframes bounceIn {
          0% { 
            opacity: 0; 
            transform: scale(0.3); 
          }
          50% { 
            opacity: 1; 
            transform: scale(1.1); 
          }
          100% { 
            opacity: 1; 
            transform: scale(1); 
          }
        }
        
        @keyframes slideUp {
          from { 
            opacity: 0; 
            transform: translateY(10px); 
          }
          to { 
            opacity: 1; 
            transform: translateY(0); 
          }
        }
      `}</style>
    </div>
  );
};

export default VerifyEmailPage;

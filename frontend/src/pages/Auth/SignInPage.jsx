
import React, { useState } from 'react'
import { Link, redirect, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { showError, showSuccess } from '../../utils/toast'
import AuthCarouselSidebar from '../../components/AuthCarouselSidebar'
import OktaSSOLogin from '../../components/Auth/OktaSSOLogin'
import api, { apiWithLongTimeout } from '../../utils/api';

const SignInPage = () => {
  const navigate = useNavigate()
  const { loginWithOktaCredentials } = useAuthStore()

  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [showCredentialLogin, setShowCredentialLogin] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',         
    rememberMe: false,
  })

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

// SignInPage.jsx
const handleOktaLogin = async (e) => {
  e.preventDefault();
  e.stopPropagation();

  if (!formData.email || !formData.password) {
    showError('Please enter your email and password');
    return;
  }

  setSubmitting(true);
  setIsLoading(true);

  try {
    const response = await api.post('/auth/login', {
      email: formData.email,
      password: formData.password
    });

    const { token, refreshToken, data: userData, redirectTo } = response.data || {};

    if (!userData) {
      showError('User data not found. Please register again.');
      return;
    }

    // Stockage tokens
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('samurai_auth_token', token);
    }
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('samurai_refresh_token', refreshToken);
    }

    // Stockage userData
    localStorage.setItem('samurai_user_data', JSON.stringify(userData));
    localStorage.setItem('userData', JSON.stringify(userData));

    // Smart redirection based on user verification status
    let smartRedirectPath = '/otp-verification';
    
    // Check verification and profile completion status
    if (!userData.emailVerified) {
      smartRedirectPath = '/verify-email';
      localStorage.setItem('pendingUser', JSON.stringify(userData));
      // Removed warning - user will be redirected to verification page
    } else if (!userData.phoneVerified) {
      smartRedirectPath = '/verify-phone';
      localStorage.setItem('pendingUser', JSON.stringify(userData));
      // Removed warning - user will be redirected to phone verification page
    } else if (!userData.profileCompleted) {
      smartRedirectPath = '/profiling/professional-identity';
      // Update auth store - user is authenticated but needs to complete profile
      const { setAuth } = useAuthStore.getState();
      setAuth({
        user: userData,
        token: token || localStorage.getItem('token'),
        isAuthenticated: true
      });
      showSuccess(`Welcome back, ${userData?.firstName || 'User'}! Please complete your profile.`);
    } else {
      // Fully verified user - redirect to OTP verification for login
      smartRedirectPath = '/otp-verification';
      const { setAuth } = useAuthStore.getState();
      setAuth({
        user: userData,
        token: token || localStorage.getItem('token'),
        isAuthenticated: true
      });
      localStorage.setItem('pendingUser', JSON.stringify(userData));
      showSuccess('Please verify the OTP sent to your email');
    }

    console.log('🔄 Smart redirect to:', smartRedirectPath, 'Status:', {
      emailVerified: userData.emailVerified,
      phoneVerified: userData.phoneVerified,
      profileCompleted: userData.profileCompleted
    });

    // Use backend redirectTo if provided, otherwise use smart redirect
    const finalRedirectPath = redirectTo ? 
      (redirectTo === 'verify-phone' ? '/verify-phone' :
       redirectTo === 'verify-email' ? '/verify-email' :
       redirectTo === 'otp-verification' ? '/otp-verification' :
       redirectTo === 'otp' ? '/otp-verification' :
       redirectTo === 'profiling' ? '/profiling/professional-identity' :
       redirectTo === 'dashboard' ? '/welcome' : smartRedirectPath)
      : smartRedirectPath;

    setTimeout(() => {
      navigate(finalRedirectPath, { state: { userData, token }, replace: true });
    }, 500);

  } catch (error) {
    console.error('❌ Login error:', error);

    // Extraction info backend pour erreurs 403 / login partiel
    const errorData = error.response?.data || {};
    const userData = errorData.data || null;
    const redirectTo = errorData.redirectTo || null;
    const tempToken = errorData.token || null;
    const errorMessage = errorData.message || error.message || 'Login failed';

    if (userData) {
      // Stockage temporaire pour verification flow
      localStorage.setItem('pendingUser', JSON.stringify({ ...userData, _tempToken: tempToken }));
    }

    // Navigation selon le redirect indiqué par le backend
    switch (redirectTo) {
      case 'verify-phone':
        navigate('/verify-phone', { state: { userData, token: tempToken } });
        return;
      case 'verify-email':
        navigate('/verify-email', { state: { userData } });
        return;
      case 'otp-verification':
        navigate('/OTP-Verification', { state: { userData, token: tempToken } });
        return;
      case 'profiling':
        navigate('/profiling/professional-identity', { state: { userData, token: tempToken } });
        return;
    }

    // Handle invalid credentials error
    if (errorMessage.toLowerCase().includes('invalid email or password') || 
        errorMessage.toLowerCase().includes('invalid credentials') ||
        error.response?.status === 401) {
      showError(
        `<div style="text-align: left;">
          <div style="font-weight: 600; margin-bottom: 8px;">Invalid Credentials</div>
          <div style="font-size: 13px; margin-bottom: 8px;">Please check your email or password.</div>
          <div style="font-size: 13px; margin-top: 8px;">
            Don't have an account? 
            <a href="/signup" style="color: #00D4D4; text-decoration: underline; font-weight: 500; margin-left: 4px;">
              Create one now →
            </a>
          </div>
        </div>`,
        8000
      );
    } else if (errorMessage.toLowerCase().includes('account locked') || 
               errorMessage.toLowerCase().includes('too many attempts')) {
      showError(
        `<div style="text-align: left;">
          <div style="font-weight: 600; margin-bottom: 8px;">Account Locked</div>
          <div style="font-size: 13px;">Your account has been temporarily locked due to multiple failed login attempts.</div>
          <div style="font-size: 13px; margin-top: 8px;">Please try again later or contact support.</div>
        </div>`,
        8000
      );
    } else if (errorMessage.toLowerCase().includes('account not found') ||
               errorMessage.toLowerCase().includes('user not found')) {
      showError(
        `<div style="text-align: left;">
          <div style="font-weight: 600; margin-bottom: 8px;">Account Not Found</div>
          <div style="font-size: 13px; margin-bottom: 8px;">No account exists with this email address.</div>
          <div style="font-size: 13px; margin-top: 8px;">
            <a href="/signup" style="color: #00D4D4; text-decoration: underline; font-weight: 500;">
              Create an account →
            </a>
          </div>
        </div>`,
        8000
      );
    } else {
      // Generic error
      showError(errorMessage || 'Login failed. Please try again.');
    }
  } finally {
    setSubmitting(false);
    setIsLoading(false);
  }
};


  return (
     
    <div className="w-full min-h-screen bg-white dark:bg-gray-900 flex flex-col lg:flex-row">
      {/* Left Panel - Carousel Marketing Content */}
      <AuthCarouselSidebar />
      
      {/* Right Panel - Sign In Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div
          className="w-full max-w-md space-y-6 animate-fade-in-form"
          style={{ animationDelay: '0.5s' }}
        >
          {/* Form Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Welcome back</h2>
            <p className="mt-2 text-gray-600 dark:text-gray-300">Sign in to your SamurAI Dojo account</p>
          </div>

          {/* Animations */}
          <style>{`
            .animate-fade-in-form { animation: fade-in-form 1s ease-out both; }
            .animate-form-slide-up { animation: form-slide-up 0.8s ease-out both; }
            .animate-button-float { animation: button-float 0.6s ease-out both; }
            .animate-input-float { animation: input-float 0.6s ease-out both; }
            @keyframes fade-in-form { 0% { opacity: 0; transform: translateX(30px); } 100% { opacity: 1; transform: translateX(0); } }
            @keyframes form-slide-up { 0% { opacity: 0; transform: translateY(20px); } 100% { opacity: 1; transform: translateY(0); } }
            @keyframes button-float { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
            @keyframes input-float { 0% { opacity: 0; transform: translateY(15px); } 100% { opacity: 1; transform: translateY(0); } }
          `}</style>

          {/* Corporate Access Notice */}
          <div className="bg-[#E6F7FF] dark:bg-gray-800 border border-[#91D5FF] dark:border-gray-600 rounded-lg" style={{ padding: '16px', marginBottom: '24px' }}>
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-[#1890FF] dark:text-cyan-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="text-sm">
                <p className="font-medium text-[#1890FF] dark:text-cyan-400 mb-1">Corporate Access Only</p>
                <p className="text-gray-700 dark:text-gray-300">
                  SamurAI Dojo is exclusively for enterprises and organizational users. Please use your corporate email address to access the platform.
                </p>
              </div>
            </div>
          </div>

          {/* Social Login Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <button className="flex items-center justify-center px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium transition-all duration-300 hover:shadow-lg hover:scale-105 animate-button-float" style={{ animationDelay: '0.8s' }}>
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="#0077B5" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
              LinkedIn
            </button>
            
            <button className="flex items-center justify-center px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-medium transition-all duration-300 hover:shadow-lg hover:scale-105 animate-button-float" style={{ animationDelay: '1.0s' }}>
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path fill="#333" d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.30.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
              GitHub
            </button>
          </div>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300 dark:border-gray-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400">Or sign in with corporate email</span>
            </div>
          </div>

          {/* Enterprise Login Form - Always Visible */}
          <form
            className="space-y-5 animate-form-slide-up"
            onSubmit={handleOktaLogin}
            style={{ animationDelay: '0.8s' }}
          >
            <div className="animate-input-float" style={{ animationDelay: '1.0s' }}>
              <label htmlFor="corporateEmail" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Corporate Email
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
                  autoComplete="email"
                  required
                  className="w-full pl-10 pr-3 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-300 hover:shadow-md focus:shadow-lg placeholder-gray-500 dark:placeholder-gray-400"
                  placeholder="john.doe@company.com"
                  value={formData.email}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            {/* Champ mot de passe gardé pour l'UX mais non utilisé côté SPA (pas de ROPG) */}
            <div className="animate-input-float" style={{ animationDelay: '1.2s' }}>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Password
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400 group-focus-within:text-[#00D4D4] transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
       </svg>
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-[#00D4D4] focus:border-[#00D4D4] outline-none transition-all duration-300 hover:shadow-md focus:shadow-lg placeholder-gray-500 dark:placeholder-gray-400"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleInputChange}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <svg className="h-5 w-5 text-gray-400 hover:text-[#00D4D4] transition-colors duration-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    {showPassword ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    )}
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="flex items-start animate-input-float" style={{ animationDelay: '1.4s' }}>
              <input
                id="rememberMe"
                name="rememberMe"
                type="checkbox"
                className="h-4 w-4 text-[#00D4D4] focus:ring-[#00D4D4] border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded mt-1"
                checked={formData.rememberMe}
                onChange={handleInputChange}
              />
              <label htmlFor="rememberMe" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                Remember Me
              </label>
              <Link
                to="/forgot-password"
                className="ml-auto text-[#00D4D4] hover:underline text-sm font-medium"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading || submitting}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-[#00D4D4] hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#00D4D4] transition-colors animate-button-float disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ animationDelay: '1.6s' }}
            >
              {isLoading || submitting ? (
                <div className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </div>
              ) : (
                'Sign in to SamurAI Dojo →'
              )}
            </button>

            {/* Back to SSO Option */}
          </form>

          {/* Enterprise Security Notice */}
          <div className="bg-[#E6F7FF] dark:bg-gray-800 border border-[#BAE6FD] dark:border-gray-600 rounded-lg p-4 animate-input-float" style={{ animationDelay: '1.8s' }}>
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-[#0284C7] dark:text-cyan-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="text-sm">
                <p className="font-medium text-[#0284C7] dark:text-cyan-400 mb-1">Enterprise Security</p>
                <p className="text-gray-700 dark:text-gray-300">
                  Your account will be protected by multi-factor authentication and enterprise-grade security protocols.
                </p>
              </div>
            </div>
          </div>

          <div className="text-center text-gray-600 dark:text-gray-400 text-sm animate-input-float" style={{ animationDelay: '2.0s' }}>
            Don't have an account?{' '}
            <Link to="/signup" className="text-[#00D4D4] hover:underline font-medium">
              Create one now
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SignInPage

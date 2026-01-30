import api, { apiWithLongTimeout } from '../utils/api';
import { handleError } from '../utils/errorHandler';
import { showSuccess, showError } from '../utils/toast';

const authService = {
  // Validate corporate email with server
  validateEmail: async (email) => {
    try {
      const response = await api.post('/auth/validate-email', { email });
      return response.data;
    } catch (error) {
      throw handleError(error, 'Email validation').message;
    }
  },

  // Register new user
  register: async (userData) => {
    try {
      console.log('🚀 Starting registration with extended timeout (30s)...');
      const response = await apiWithLongTimeout.post('/auth/register', userData);
      showSuccess('Account created successfully! Please check your email for verification code.');
      return response.data;
    } catch (error) {
      console.log('❌ Registration error:', error);
      
      // Handle timeout specifically - user might have been created
      if (error.code === 'ECONNABORTED' && error.message.includes('timeout')) {
        console.log('⏰ Registration timeout detected - checking if user was created...');
        
        // Try to check if user exists now (might have been created despite timeout)
        try {
          const emailCheckResponse = await api.post('/auth/validate-email', { email: userData.email });
          if (emailCheckResponse.data && emailCheckResponse.data.userExists) {
            console.log('✅ User was created successfully despite timeout');
            showSuccess('Account created successfully! Please check your email for verification code.');
            return {
              success: true,
              message: 'Account created successfully',
              redirectTo: 'verify-email',
              data: { email: userData.email }
            };
          }
        } catch (checkError) {
          console.log('❌ Could not verify user creation:', checkError);
        }
        
        // If we can't verify, show timeout error with helpful message
        throw {
          message: 'Registration is taking longer than expected. Your account may have been created. Please try signing in or contact support.',
          isTimeout: true,
          originalError: error
        };
      }
      
      // Don't show automatic error toast, let the calling component handle it
      const errorInfo = handleError(error, 'Registration', false);
      throw error; // Throw the original error so SignUpPage can access response data
    }
  },

  // Verify email with code
  verifyEmail: async (email, code) => {
    try {
      const response = await api.post('/auth/verify-email', { email, code });
      showSuccess('Email verified successfully!');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Email verification');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Resend verification code
  resendVerificationCode: async (email) => {
    try {
      const response = await api.post('/auth/resend-verification', { email });
      showSuccess('Verification code sent successfully!');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Resend verification code');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Login user
 // authStore.js
 loginWithOktaCredentials: async (credentials) => {
  try {
    const response = await api.post('/auth/login', credentials);

    const { token, refreshToken } = response.data;
    const user = response.data?.data || null; // prends tout data, pas seulement user

    // Stockage tokens
    if (token) {
      localStorage.setItem('token', token);
      localStorage.setItem('samurai_auth_token', token);
    }
    if (refreshToken) {
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('samurai_refresh_token', refreshToken);
    }
    if (user) {
      localStorage.setItem('samurai_user_data', JSON.stringify(user));
    }

    return {
      success: true,
      data: user,
      token,
      refreshToken,
      redirectTo: response.data.redirectTo || null,
      message: response.data.message || null
    };
  } catch (error) {
    if (error.response) {
      const { status, data: responseData } = error.response;
      const user = responseData?.data || null;

      if (status === 403 && responseData.redirectTo) {
        return {
          success: false,
          data: user, // <-- on renvoie directement tout data
          token: responseData.token || null,
          redirectTo: responseData.redirectTo,
          message: responseData.message
        };
      }

      if (status === 401) return { success: false, message: responseData.message || 'Invalid email or password' };
      if (status === 423) return { success: false, message: responseData.message || 'Account locked' };
    }

    const errorInfo = handleError(error, 'Login', false);
    return { success: false, message: errorInfo.message || 'Login failed' };
  }
},



  // Logout user
  logout: async () => {
    try {
      await api.post('/auth/logout');
      
      // Clear local storage
      localStorage.removeItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token');
      localStorage.removeItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token');
      localStorage.removeItem(import.meta.env.VITE_USER_STORAGE_KEY || 'samurai_user_data');
      
      showSuccess('Logged out successfully!');
      return true;
    } catch (error) {
      // Even if logout fails on server, clear local data
      localStorage.removeItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token');
      localStorage.removeItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token');
      localStorage.removeItem(import.meta.env.VITE_USER_STORAGE_KEY || 'samurai_user_data');
      return true;
    }
  },

  // Get current user
  getCurrentUser: async () => {
    try {
      const response = await api.get('/auth/me');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Get current user');
      throw errorInfo;
    }
  },

  // Refresh authentication token
  refreshToken: async (refreshToken) => {
    try {
      const response = await api.post('/auth/refresh-token', { refreshToken });
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Token refresh');
      throw errorInfo;
    }
  },

  // Forgot password
  forgotPassword: async (email) => {
    try {
      const response = await api.post('/auth/forgot-password', { email });
      showSuccess('Password reset link sent to your email!');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Forgot password');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Reset password
  resetPassword: async (token, password, confirmPassword) => {
    try {
      const response = await api.patch(`/auth/reset-password/${token}`, {
        password,
        confirmPassword
      });
      showSuccess('Password reset successfully!');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Password reset');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Update password
  updatePassword: async (currentPassword, newPassword, confirmPassword) => {
    try {
      const response = await api.patch('/auth/update-password', {
        currentPassword,
        newPassword,
        confirmPassword
      });
      showSuccess('Password updated successfully!');
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Password update');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    const token = localStorage.getItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token');
    return !!token;
  },

  // Get stored user data
  getStoredUser: () => {
    try {
      const userData = localStorage.getItem(import.meta.env.VITE_USER_STORAGE_KEY || 'samurai_user_data');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      return null;
    }
  },

  // Validate corporate email locally (quick check)
  validateCorporateEmail: (email) => {
    const blockedDomains = [
      'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com',
      'icloud.com', 'me.com', 'mac.com', 'live.com', 'msn.com', 'ymail.com',
      'protonmail.com', 'tutanota.com', 'proton.me', 'pm.me', 'hey.com',
      'mailfence.com', 'fastmail.com', 'zoho.com', 'yandex.com', 'mail.com'
    ];
    
    if (!email || !email.includes('@')) return false;
    
    const domain = email.split('@')[1]?.toLowerCase();
    if (!domain) return false;
    
    return !blockedDomains.includes(domain);
  },
  // Send SMS verification code
  sendSMS: async (phoneNumber, username, customMessage = '') => {
    try {
      const response = await api.post('/auth/send-sms', { phoneNumber, username, customMessage });
      // Return full response data including developmentCode if present
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Send verification SMS');
      throw errorInfo;
    }
  },

  // Resend SMS verification code  
  resendSMS: async (phoneNumber, username, customMessage = '') => {
    try {
      const response = await api.post('/auth/resend-verification-sms', { phoneNumber, username, customMessage });
      // Return full response data including developmentCode if present
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Resend verification SMS');
      throw errorInfo;
    }
  },

  // Verify SMS code
  verifySMS: async (code) => {
    try {
      const response = await api.post('/auth/verify-sms', { code });
      
      // Handle authentication tokens if present (user is now authenticated)
      if (response.data.data && response.data.data.token) {
        const { token, refreshToken, user } = response.data.data;
        localStorage.setItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token', token);
        localStorage.setItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token', refreshToken);
        localStorage.setItem(import.meta.env.VITE_USER_STORAGE_KEY || 'samurai_user_data', JSON.stringify(user));
      }
      
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Phone verification');
      throw errorInfo;
    }
  },
  handleCallback: async () => {
    try {
      // 1️⃣ Récupérer code et state depuis l'URL
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const state = params.get('state');
      const codeVerifier = sessionStorage.getItem('okta_code_verifier');

      if (!code) {
        throw new Error('Authorization code not found in URL');
      }
      if (!codeVerifier) {
        throw new Error('Code verifier not found in sessionStorage');
      }

      console.log('🔐 Exchanging authorization code for tokens...');

      // 2️⃣ Échanger le code contre tokens
      const tokenResponse = await axios.post(
        `${oktaDomain}/v1/token`,
        new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          redirect_uri: redirectUri,
          code,
          code_verifier: codeVerifier
        }).toString(),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      );

      const { access_token, id_token, refresh_token } = tokenResponse.data;
      console.log('✅ Tokens received from Okta');

    
      const userInfoResponse = await axios.get(`${oktaDomain}/v1/userinfo`, {
        headers: { Authorization: `Bearer ${access_token}` }
      });

      const oktaUser = userInfoResponse.data;
      console.log('👤 User info from Okta:', oktaUser);

      // 4️⃣ Synchroniser avec ton backend
      const backendResponse = await axios.post('/api/auth/callback', {
        oktaUser
      });

      const syncResult = {
        data: {
          user: backendResponse.data.user,
          profile: backendResponse.data.profile,
          workspaces: backendResponse.data.workspaces || []
        },
        token: access_token,
        refreshToken: refresh_token
      };

      console.log('🎯 Sync with backend complete:', syncResult);

      return syncResult;

    } catch (err) {
      console.error('handleCallback error:', err);
      throw err;
    }
  }

}

export default authService;

import api from '../utils/api';
import { oktaAuth } from '../oktaConfig';
import { handleError } from '../utils/errorHandler';
import { showSuccess, showError } from '../utils/toast';

const oktaService = {
  // Initialize Okta authentication
  initAuth: async () => {
    try {
      await oktaAuth.start();
      return oktaAuth.authStateManager.getAuthState();
    } catch (error) {
      console.error('Okta initialization error:', error);
      throw error;
    }
  },

  // Sign in with Okta
  signIn: async () => {
    try {
      await oktaAuth.signInWithRedirect();
    } catch (error) {
      console.error('Okta sign in error:', error);
      showError('Failed to initiate Okta sign in');
      throw error;
    }
  },

  // Sign out from Okta
  signOut: async () => {
    try {
      await oktaAuth.signOut();
      showSuccess('Signed out successfully');
    } catch (error) {
      console.error('Okta sign out error:', error);
      showError('Sign out failed');
      throw error;
    }
  },

  // Handle authentication callback
  handleCallback: async () => {
    try {
      // Parse tokens from callback
      await oktaAuth.handleLoginRedirect();
      
      // Get auth state
      const authState = oktaAuth.authStateManager.getAuthState();
      
      if (authState.isAuthenticated) {
        // Sync with backend
        const syncResult = await oktaService.syncWithBackend(authState);
        return syncResult;
      } else {
        throw new Error('Authentication failed');
      }
    } catch (error) {
      console.error('Okta callback error:', error);
      showError('Authentication callback failed');
      throw error;
    }
  },

  // Sync Okta authentication with backend
  syncWithBackend: async (authState) => {
    try {
      const accessToken = authState.accessToken?.accessToken;
      
      if (!accessToken) {
        throw new Error('No access token available');
      }

      // Call backend to sync user data
      const response = await api.post('/auth/okta/callback', {}, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      // Store backend tokens
      const { token, refreshToken } = response.data;
      if (token) {
        localStorage.setItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token', token);
      }
      if (refreshToken) {
        localStorage.setItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token', refreshToken);
      }

      showSuccess(`Welcome, ${response.data.data.user.firstName}!`);
      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Backend sync');
      showError(errorInfo.message);
      throw errorInfo;
    }
  },

  // Get current authentication state
  getAuthState: () => {
    return oktaAuth.authStateManager.getAuthState();
  },

  // Get current user from Okta
  getUser: async () => {
    try {
      const authState = oktaAuth.authStateManager.getAuthState();
      if (authState.isAuthenticated) {
        return await oktaAuth.getUser();
      }
      return null;
    } catch (error) {
      console.error('Get user error:', error);
      return null;
    }
  },

  // Validate current token
  validateToken: async () => {
    try {
      const authState = oktaAuth.authStateManager.getAuthState();
      
      if (!authState.isAuthenticated || !authState.accessToken) {
        return false;
      }

      // Check if token is expired
      const now = Math.floor(Date.now() / 1000);
      if (authState.accessToken.expiresAt <= now) {
        // Try to renew token
        try {
          await oktaAuth.tokenManager.renew('accessToken');
          return true;
        } catch (renewError) {
          console.error('Token renewal failed:', renewError);
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error('Token validation error:', error);
      return false;
    }
  },

  // Get backend profile using Okta token
  getProfile: async () => {
    try {
      const authState = oktaAuth.authStateManager.getAuthState();
      const accessToken = authState.accessToken?.accessToken;
      
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const response = await api.get('/auth/okta/profile', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      return response.data;
    } catch (error) {
      const errorInfo = handleError(error, 'Get profile');
      throw errorInfo;
    }
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    const authState = oktaAuth.authStateManager.getAuthState();
    return authState?.isAuthenticated || false;
  },

  // Get access token
  getAccessToken: () => {
    const authState = oktaAuth.authStateManager.getAuthState();
    return authState?.accessToken?.accessToken;
  },

  // Get user permissions from token
  getUserPermissions: () => {
    const authState = oktaAuth.authStateManager.getAuthState();
    const user = authState?.user;
    
    if (!user || !user.groups) {
      return [];
    }

    // Map groups to permissions (same logic as backend)
    const permissions = new Set();
    
    user.groups.forEach(group => {
      const groupName = group.toLowerCase();
      
      if (groupName.includes('admin')) {
        permissions.add('admin:*');
        permissions.add('workspace:create');
        permissions.add('workspace:delete');
        permissions.add('workspace:manage');
        permissions.add('user:manage');
        permissions.add('billing:manage');
      } else if (groupName.includes('manager')) {
        permissions.add('workspace:create');
        permissions.add('workspace:manage');
        permissions.add('team:manage');
        permissions.add('reports:full');
      } else if (groupName.includes('analyst')) {
        permissions.add('workspace:read');
        permissions.add('analysis:create');
        permissions.add('reports:view');
      } else if (groupName.includes('viewer')) {
        permissions.add('workspace:read');
        permissions.add('reports:view');
      }
    });
    
    return Array.from(permissions);
  },

  // Check if user has specific permission
  hasPermission: (permission) => {
    const permissions = oktaService.getUserPermissions();
    return permissions.includes(permission) || permissions.includes('admin:*');
  }
};

export default oktaService;

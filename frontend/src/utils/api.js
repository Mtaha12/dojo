import axios from 'axios';

// Create axios instance with default configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: parseInt(import.meta.env.VITE_API_TIMEOUT) || 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Create a special instance for registration with longer timeout
const apiWithLongTimeout = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 30000, // 30 seconds for registration
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    // Try multiple token sources for Okta integration
    const token = localStorage.getItem('token') || 
                  localStorage.getItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token') ||
                  localStorage.getItem('okta-token-storage')?.accessToken?.value;
    
    // Also try getting token from Okta SDK if available
    if (window.oktaAuth?.getAccessToken) {
      try {
        const oktaToken = window.oktaAuth.getAccessToken();
        if (oktaToken) {
          config.headers.Authorization = `Bearer ${oktaToken}`;
          return config;
        }
      } catch (e) {
        // Okta token not available, continue with localStorage token
      }
    }
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling and token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 errors (token expired)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token');
      
      if (refreshToken) {
        try {
          const response = await axios.post(`${api.defaults.baseURL}/auth/refresh-token`, {
            refreshToken
          });

          const { token, refreshToken: newRefreshToken } = response.data.data;
          
          // Update tokens in localStorage
          localStorage.setItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token', token);
          localStorage.setItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token', newRefreshToken);

          // Retry original request with new token
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed, clear tokens and redirect to login
          localStorage.removeItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token');
          localStorage.removeItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token');
          localStorage.removeItem(import.meta.env.VITE_USER_STORAGE_KEY || 'samurai_user_data');
          
          // Only redirect if not already on signin page
          if (window.location.pathname !== '/signin') {
            window.location.href = '/signin';
          }
          return Promise.reject(refreshError);
        }
      } else {
        // No refresh token, redirect to login only if not already there
        if (window.location.pathname !== '/signin') {
          window.location.href = '/signin';
        }
      }
    }

    return Promise.reject(error);
  }
);

// Add same interceptors to the long timeout instance
apiWithLongTimeout.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || 
                  localStorage.getItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token') ||
                  localStorage.getItem('okta-token-storage')?.accessToken?.value;
    
    if (window.oktaAuth?.getAccessToken) {
      try {
        const oktaToken = window.oktaAuth.getAccessToken();
        if (oktaToken) {
          config.headers.Authorization = `Bearer ${oktaToken}`;
          return config;
        }
      } catch (e) {
        // Okta token not available, continue with localStorage token
      }
    }
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

apiWithLongTimeout.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token');
      
      if (refreshToken) {
        try {
          const response = await axios.post(`${apiWithLongTimeout.defaults.baseURL}/auth/refresh-token`, {
            refreshToken
          });

          const { token, refreshToken: newRefreshToken } = response.data.data;
          
          localStorage.setItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token', token);
          localStorage.setItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token', newRefreshToken);

          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiWithLongTimeout(originalRequest);
        } catch (refreshError) {
          localStorage.removeItem(import.meta.env.VITE_JWT_STORAGE_KEY || 'samurai_auth_token');
          localStorage.removeItem(import.meta.env.VITE_REFRESH_TOKEN_KEY || 'samurai_refresh_token');
          localStorage.removeItem(import.meta.env.VITE_USER_STORAGE_KEY || 'samurai_user_data');
          
          // Only redirect if not already on signin page
          if (window.location.pathname !== '/signin') {
            window.location.href = '/signin';
          }
          return Promise.reject(refreshError);
        }
      } else {
        // Only redirect if not already on signin page
        if (window.location.pathname !== '/signin') {
          window.location.href = '/signin';
        }
      }
    }

    return Promise.reject(error);
  }
);

export default api;
export { apiWithLongTimeout };

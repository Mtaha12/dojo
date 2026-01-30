import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5175/api'

// Create authenticated axios instance
const createAuthenticatedApi = () => {
  const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json',
    },
  })

  // Request interceptor to add auth token
  api.interceptors.request.use(
    (config) => {
      // Get token from auth store first (our custom JWT tokens)
      let token = localStorage.getItem('token') || 
                  localStorage.getItem('samurai_auth_token')

      console.log('🔍 Debug - Available tokens:')
      console.log('   localStorage.token:', localStorage.getItem('token') ? 'exists' : 'missing')
      console.log('   localStorage.samurai_auth_token:', localStorage.getItem('samurai_auth_token') ? 'exists' : 'missing')
      
      // If no custom token, skip Okta token as it's incompatible with our backend
      // The backend expects our custom JWT tokens, not Okta tokens
      
      // Add token to request if available
      if (token) {
        console.log('🎫 Token found, length:', token.length)
        console.log('🎫 Token preview:', token.substring(0, 50) + '...')
        
        // Validate token format before sending
        try {
          // Basic check if token looks like a JWT (has 3 parts separated by dots)
          const tokenParts = token.split('.')
          console.log('🎫 Token parts:', tokenParts.length)
          
          if (tokenParts.length === 3) {
            config.headers.Authorization = `Bearer ${token}`
            console.log('✅ Valid JWT token added to request')
            console.log('🔗 API Request:', config.method?.toUpperCase(), config.url)
          } else {
            console.warn('⚠️ Invalid token format (not 3 parts), skipping authorization header')
            console.log('🔗 API Request:', config.method?.toUpperCase(), config.url, '(no auth)')
          }
        } catch (e) {
          console.warn('⚠️ Token validation failed:', e.message)
          console.log('🔗 API Request:', config.method?.toUpperCase(), config.url, '(no auth)')
        }
      } else {
        console.warn('❌ No token found in localStorage')
        console.log('🔗 API Request:', config.method?.toUpperCase(), config.url, '(no token)')
      }

      return config
    },
    (error) => {
      console.error('❌ Request interceptor error:', error)
      return Promise.reject(error)
    }
  )

  // Response interceptor for error handling
  api.interceptors.response.use(
    (response) => {
      console.log('✅ API Response:', response.status, response.config.url)
      return response
    },
    (error) => {
      console.error('❌ API Error:', error.response?.status, error.config?.url, error.response?.data)
      return Promise.reject(error)
    }
  )

  return api
}

// Create API instance
const api = createAuthenticatedApi()

// API service methods
export const apiService = {
  // Job suggestions
  getJobSuggestions: async (domain) => {
    try {
      const response = await api.post('/profiling/job-suggestions', { domain })
      return response.data
    } catch (error) {
      console.error('Job suggestions API error:', error)
      throw error
    }
  },

  // Complete profile
  completeProfile: async (profileData) => {
    try {
      const response = await api.post('/user/complete-profile', profileData)
      return response.data
    } catch (error) {
      console.error('Complete profile API error:', error)
      throw error
    }
  },

  // Get user profile
  getUserProfile: async () => {
    try {
      const response = await api.get('/user/profile')
      return response.data
    } catch (error) {
      console.error('Get user profile API error:', error)
      throw error
    }
  },

  // Update user profile
  updateUserProfile: async (profileData) => {
    try {
      const response = await api.put('/user/profile', profileData)
      return response.data
    } catch (error) {
      console.error('Update user profile API error:', error)
      throw error
    }
  }
}

export default api

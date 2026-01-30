import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import { useOktaAuth } from '@okta/okta-react'
import { oktaAuth, oktaUtils } from '../oktaConfig'
import authService from '../services/authService'
import { sha256 } from 'js-sha256';


const useAuthStore = create(
  persist(
    immer((set, get) => ({
      // State
      user: null,
      profile: null,
      workspaces: [],
      token: null,
      refreshToken: null,
      isLoading: false,
      isAuthenticated: false,
      lastActivity: null,

      // Okta auth instance
      oktaAuth: null,
      authState: null,
      
      // Actions
      setLoading: (loading) => {
        set((state) => {
          state.isLoading = loading
        })
      },
      
      setOktaAuth: (oktaAuthInstance, authState) => {
        set((state) => {
          state.oktaAuth = oktaAuthInstance
          state.authState = authState
          
          if (authState?.isAuthenticated) {
            state.isAuthenticated = true
            state.user = authState.user
            state.token = authState.accessToken?.accessToken
            state.refreshToken = authState.refreshToken?.refreshToken
            state.lastActivity = new Date().toISOString()
          } else {
            state.isAuthenticated = false
            state.user = null
            state.token = null
            state.refreshToken = null
          }
        })
      },

      setAuth: (authData) => {
        console.log('💾 Updating auth store with database data:', {
          user: authData.user?.email,
          profile: authData.profile?.jobTitle,
          industry: authData.profile?.industry,
          region: authData.profile?.region
        })
        
        set((state) => {
          state.user = authData.user
          state.profile = authData.profile
          state.workspaces = authData.workspaces || []
          state.token = authData.token
          state.refreshToken = authData.refreshToken
          state.isAuthenticated = true
          state.lastActivity = new Date().toISOString()
        })
        
        // Only persist tokens to localStorage (not user/profile data - that comes from database)
        if (authData.token) {
          localStorage.setItem('token', authData.token)
          localStorage.setItem('samurai_auth_token', authData.token)
          console.log('🔑 Token stored (data from database)')
        }
        if (authData.refreshToken) {
          localStorage.setItem('refreshToken', authData.refreshToken)
          localStorage.setItem('samurai_refresh_token', authData.refreshToken)
        }
        
        console.log('✅ Auth store updated - localStorage synced automatically by zustand')
      },

      updateProfile: (profileData) => {
        set((state) => {
          state.profile = { ...state.profile, ...profileData }
        })
      },

      updateUser: (userData) => {
        set((state) => {
          state.user = { ...state.user, ...userData }
        })
      },

      addWorkspace: (workspace) => {
        set((state) => {
          state.workspaces.push(workspace)
        })
      },

      updateWorkspace: (workspaceId, updates) => {
        set((state) => {
          const index = state.workspaces.findIndex(w => w._id === workspaceId)
          if (index !== -1) {
            state.workspaces[index] = { ...state.workspaces[index], ...updates }
          }
        })
      },

      removeWorkspace: (workspaceId) => {
        set((state) => {
          state.workspaces = state.workspaces.filter(w => w._id !== workspaceId)
        })
      },

      clearAuth: () => {
        console.log('🚪 Logging out - clearing all authentication data...');
        
        set((state) => {
          state.user = null
          state.profile = null
          state.workspaces = []
          state.token = null
          state.refreshToken = null
          state.isAuthenticated = false
          state.lastActivity = null
          
          // Reset Okta auth state
          if (state.oktaAuth) {
            state.authState = {
              ...state.authState,
              isAuthenticated: false,
              isPending: false,
              user: null,
              accessToken: null,
              idToken: null,
              refreshToken: null
            }
          }
        })
        
        // Clear ALL auth-related items from localStorage AND sessionStorage
        const authKeys = [
          'token',
          'refreshToken',
          'samurai_auth_token',
          'samurai_refresh_token',
          'samurai_user_data',
          'samurai-auth', // Zustand persisted state
          'pendingUser',
          'jwt',
          'okta-token-storage',
          'okta-cache-storage',
          'okta_state',
          'okta_nonce',
          'okta_code_verifier'
        ];
        
        authKeys.forEach(key => {
          localStorage.removeItem(key);
          sessionStorage.removeItem(key);
        });
        
        console.log('✅ All authentication data cleared from memory and storage');
      },

      // Okta authentication methods
      loginWithOkta: async () => {
        try {
          console.log('🔐 Starting Okta login...')
          set((state) => { state.isLoading = true })
          
          // Check if oktaAuth is properly configured
          console.log('🔍 Okta config check:', {
            issuer: oktaAuth.options.issuer,
            clientId: oktaAuth.options.clientId,
            redirectUri: oktaAuth.options.redirectUri
          })
          
          console.log('🔄 Calling signInWithRedirect...')
          await oktaAuth.signInWithRedirect()
          console.log('✅ Okta redirect initiated successfully')
          return { success: true }
        } catch (error) {
          console.error('❌ Okta login error:', error)
          console.error('❌ Error details:', {
            name: error.name,
            message: error.message,
            stack: error.stack
          })
          set((state) => { state.isLoading = false })
          return { 
            success: false, 
            error: `Okta login failed: ${error.message || 'Network error'}` 
          }
        }
      },
      
      logoutFromOkta: async () => {
        try {
          set((state) => { state.isLoading = true })
          
          // Call backend logout first
          const accessToken = get().getAccessToken();
          if (accessToken) {
            try {
              await fetch('/api/auth/okta/logout', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${accessToken}`,
                  'Content-Type': 'application/json'
                }
              });
            } catch (backendError) {
              console.error('Backend logout error:', backendError);
              // Continue with Okta logout even if backend fails
            }
          }
          
          // Sign out from Okta
          await oktaAuth.signOut()
          get().clearAuth()
          return { success: true }
        } catch (error) {
          console.error('Okta logout error:', error)
          get().clearAuth() // Clear anyway
          return { success: false, error: 'Logout failed' }
        } finally {
          set((state) => { state.isLoading = false })
        }
      },
      
      // Get Okta access token
      getAccessToken: () => {
        const authState = oktaAuth.authStateManager.getAuthState();
        return authState?.accessToken?.accessToken;
      },
      
      syncWithBackend: async (oktaUser, tokens) => {
        try {
          // Send Okta user data to backend for sync/creation
          const response = await fetch('/api/auth/okta/callback', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${tokens.accessToken}`
            },
            body: JSON.stringify({
              oktaUser,
              tokens
            })
          })
          
          const data = await response.json()
          
          if (response.ok) {
            // Update store with backend user data
            set((state) => {
              state.profile = data.data.profile
              state.workspaces = data.data.workspaces || []
              state.user = data.data.user
              state.token = data.token
              state.refreshToken = data.refreshToken
              state.isAuthenticated = true
              state.lastActivity = new Date().toISOString()
            })

            // Store tokens in localStorage
            if (data.token) {
              localStorage.setItem('token', data.token)
              localStorage.setItem('samurai_auth_token', data.token)
            }
            if (data.refreshToken) {
              localStorage.setItem('refreshToken', data.refreshToken)
              localStorage.setItem('samurai_refresh_token', data.refreshToken)
            }

            return { success: true, data: data.data }
          } else {
            throw new Error(data.message || 'Backend sync failed')
          }
        } catch (error) {
          console.error('Backend sync error:', error)
          return { success: false, error: error.message }
        }
      },
      
      // Okta credential login (email/password)
      loginWithOktaCredentials: async (credentials) => {
        set((state) => {
          state.isLoading = true
        })

        try {
          console.log('🔐 Starting Okta credential login...')
          const response = await authService.loginWithOktaCredentials(credentials)
          
          console.log('📊 Login response:', response)
          
          // Check if profile completion is required
          if (response.data && response.data.requiresProfileCompletion) {
            console.log('📝 Profile completion required')
            
            // Set partial auth state for profile completion flow
            get().setAuth({
              user: response.data.user,
              profile: response.data.profile,
              workspaces: response.data.workspaces || [],
              token: response.data.token,
              refreshToken: response.data.refreshToken
            })
            
            // Sync with Okta auth state
            set((state) => {
              state.isLoading = false
              if (state.oktaAuth) {
                state.authState = {
                  ...state.authState,
                  isAuthenticated: true,
                  isPending: false,
                  user: response.data.user,
                  accessToken: { accessToken: response.data.token }
                }
              }
            })
            
            // Return success but indicate profile completion needed
            return { 
              success: true, 
              requiresProfileCompletion: true,
              redirectTo: '/profiling/professional-identity',
              data: response.data
            }
          }
          
          // Check if email verification is required
          if (response.data && response.data.user && !response.data.user.emailVerified) {
            console.log('📧 Email verification required')
            
            set((state) => {
              state.isLoading = false
            })
            
            return {
              success: false,
              requiresEmailVerification: true,
              redirectTo: '/verify-email',
              message: 'Please verify your email address to continue',
              data: response.data
            }
          }
          
          // Standard successful login
          get().setAuth({
            user: response.data.user,
            profile: response.data.profile,
            workspaces: response.data.workspaces || [],
            token: response.data.token,
            refreshToken: response.data.refreshToken
          })

          // Sync with Okta auth state for route protection
          set((state) => {
            state.isLoading = false
            // Update Okta auth state to reflect authentication
            if (state.oktaAuth) {
              state.authState = {
                ...state.authState,
                isAuthenticated: true,
                isPending: false,
                user: response.data.user,
                accessToken: { accessToken: response.data.token }
              }
            }
          })
          
          // Check if profile is complete and user is verified to determine redirect
          const user = response.data.user
          const profile = response.data.profile
          
          const isProfileComplete = profile?.isProfileComplete || false
          const isEmailVerified = user?.emailVerified || false
          const isPhoneVerified = user?.phoneVerified || false
          
          console.log('🔍 Verification status:', {
            isProfileComplete,
            isEmailVerified,
            isPhoneVerified
          })
          
          // Only redirect to welcome if everything is complete and verified
          if (isProfileComplete && isEmailVerified) {
            return { 
              success: true, 
              redirectTo: '/welcome',
              data: response.data 
            }
          } else if (!isProfileComplete) {
            return { 
              success: true, 
              redirectTo: '/profiling/professional-identity',
              data: response.data 
            }
          } else if (!isEmailVerified) {
            return { 
              success: true, 
              redirectTo: '/verify-email',
              data: response.data 
            }
          }
          
          // Default fallback
          return { success: true, data: response.data }
          
        } catch (error) {
          console.error('❌ Okta credential login error:', error)
          
          set((state) => {
            state.isLoading = false
          })
          
          // Handle specific error cases
          if (error.redirectTo === 'verify-email') {
            return {
              success: false,
              requiresEmailVerification: true,
              redirectTo: '/verify-email',
              message: error.message,
              data: error.data
            }
          }
          
          if (error.redirectTo === 'verify-phone') {
            // Store token if provided for phone verification
            if (error.token) {
              localStorage.setItem('token', error.token);
              localStorage.setItem('samurai_auth_token', error.token);
              console.log('🎫 Stored phone verification token from authStore:', error.token.substring(0, 20) + '...');
            }
            
            return {
              success: false,
              requiresPhoneVerification: true,
              redirectTo: '/verify-phone',
              message: error.message,
              data: error.data,
              token: error.token
            }
          }
          
          const message = error.message || 'Login failed'
          return { success: false, error: message }
        }
      },

      // Legacy authentication methods (for backward compatibility)
      register: async (userData) => {
        set((state) => {
          state.isLoading = true
        })

        try {
          const response = await authService.register(userData)
          
          // Registration successful - don't auto-login, user needs to verify email
          console.log('Registration successful:', response)
          
          set((state) => {
            state.isLoading = false
          })

          return { success: true, data: response.data }
        } catch (error) {
          console.error('Registration error in authStore:', error)
          
          set((state) => {
            state.isLoading = false
          })

          // Extract error message with prioritization of validation and conflict
          let errorMessage = 'Registration failed'
          const data = error.response?.data
          const status = error.response?.status
          
          if (Array.isArray(data?.errors) && data.errors.length) {
            // express-validator errors
            errorMessage = data.errors.map(err => err.msg || err.message).join(', ')
          } else if (data?.message) {
            errorMessage = data.message
          } else if (status === 409) {
            errorMessage = 'User with this email already exists'
          } else if (error.message) {
            errorMessage = error.message
          }
          
          return { success: false, error: errorMessage }
        }
      },

      login: async (credentials) => {
        set((state) => {
          state.isLoading = true
        })

        try {
          const response = await authService.login(credentials)
          
          console.log('Auth store - login response:', response); // Debug log
          
          get().setAuth({
            user: response.data.user,
            profile: response.data.profile,
            workspaces: response.data.workspaces || [],
            token: response.token,
            refreshToken: response.refreshToken
          })

          set((state) => {
            state.isLoading = false
          })

          console.log('Auth store - state after login:', get()); // Debug log

          return { success: true, data: response.data }
        } catch (error) {
          console.error('Auth store - login error:', error);
          
          set((state) => {
            state.isLoading = false
          })

          // Handle backend redirect responses for incomplete verification
          if (error.response?.status === 403 && error.response?.data) {
            const errorData = error.response.data;
            return { 
              success: false, 
              error: errorData.message,
              statusCode: 403,
              redirectTo: errorData.redirectTo,
              data: errorData.data
            };
          }

          const message = error.response?.data?.message || 'Login failed'
          
          return { success: false, error: message }
        }
      },

      logout: async () => {
        console.log('🚪 Logging out user...');
        
        try {
          // Get current user email for logging
          const { user, oktaAuth, authState, token } = get()
          const userEmail = user?.email || 'unknown'
          
          console.log('👤 Logging out user:', userEmail)
          
          // If we have a token, try to invalidate it on backend
          if (token) {
            try {
              await api.post('/auth/logout')
              console.log('✅ Backend logout successful')
            } catch (backendError) {
              console.error('⚠️ Backend logout failed:', backendError.message)
              // Continue with local logout even if backend fails
            }
          }
          
          // If Okta is initialized and has an access token, logout via Okta
          if (oktaAuth && authState?.accessToken) {
            console.log('🔓 Logging out via Okta...')
            try {
              await oktaAuth.signOut()
              console.log('✅ Okta logout successful')
            } catch (oktaError) {
              console.error('⚠️ Okta logout error:', oktaError.message)
              // Continue with local logout even if Okta fails
            }
          }
          
          // Always clear local auth state
          console.log('🧹 Clearing local authentication state...')
          get().clearAuth()
          
          console.log('✅ Logout complete - redirecting to signin')
          
          // Redirect to login page after short delay
          setTimeout(() => {
            window.location.href = '/signin'
          }, 500)
          
        } catch (error) {
          console.error('❌ Logout error:', error)
          // Clear auth anyway on error
          get().clearAuth()
          window.location.href = '/signin'
        }
      },

      forgotPassword: async (email) => {
        set((state) => {
          state.isLoading = true
        })

        try {
          await authService.forgotPassword(email)
          
          set((state) => {
            state.isLoading = false
          })

          return { success: true }
        } catch (error) {
          set((state) => {
            state.isLoading = false
          })

          const message = error.response?.data?.message || 'Failed to send reset link'
          
          return { success: false, error: message }
        }
      },

      resetPassword: async (token, passwords) => {
        set((state) => {
          state.isLoading = true
        })

        try {
          const response = await authService.resetPassword(token, passwords)
          
          get().setAuth({
            user: response.data.user,
            token: response.token,
            refreshToken: response.refreshToken
          })

          set((state) => {
            state.isLoading = false
          })

          return { success: true }
        } catch (error) {
          set((state) => {
            state.isLoading = false
          })

          const message = error.response?.data?.message || 'Password reset failed'
          
          return { success: false, error: message }
        }
      },

      verifyEmail: async (token) => {
        set((state) => {
          state.isLoading = true
        })

        try {
          await authService.verifyEmail(token)
          
          // Update user's email verification status
          set((state) => {
            if (state.user) {
              state.user.emailVerified = true
            }
            state.isLoading = false
          })

          return { success: true }
        } catch (error) {
          set((state) => {
            state.isLoading = false
          })

          const message = error.response?.data?.message || 'Email verification failed'
          
          return { success: false, error: message }
        }
      },

      updatePassword: async (passwords) => {
        set((state) => {
          state.isLoading = true
        })

        try {
          await authService.updatePassword(passwords)
          
          set((state) => {
            state.isLoading = false
          })

          return { success: true }
        } catch (error) {
          set((state) => {
            state.isLoading = false
          })

          const message = error.response?.data?.message || 'Password update failed'
          
          return { success: false, error: message }
        }
      },

      refreshAuthToken: async () => {
        const { refreshToken } = get()
        
        if (!refreshToken) {
          get().clearAuth()
          return false
        }

        try {
          const response = await authService.refreshToken(refreshToken)
          
          set((state) => {
            state.token = response.token
            state.refreshToken = response.refreshToken
            state.lastActivity = new Date().toISOString()
          })

          return true
        } catch (error) {
          console.error('Token refresh failed:', error)
          get().clearAuth()
          return false
        }
      },

      initializeAuth: async () => {
        const { token, refreshToken, user: cachedUser } = get()
        const storedToken = localStorage.getItem('token') || localStorage.getItem('samurai_auth_token')
        const storedRefreshToken = localStorage.getItem('refreshToken') || localStorage.getItem('samurai_refresh_token')
        
        // Use stored tokens if available and not in state
        const activeToken = token || storedToken
        const activeRefreshToken = refreshToken || storedRefreshToken
        
        if (!activeToken) {
          console.log('⚠️ No token found - user not authenticated')
          set((state) => {
            state.isLoading = false
            state.isAuthenticated = false
            state.user = null
            state.profile = null
            state.workspaces = []
          })
          return
        }

        try {
          set((state) => {
            state.isLoading = true
          })

          // Fetch fresh data from database to sync with latest changes
          console.log('🔄 Fetching fresh user data from database...', {
            cachedUser: cachedUser?.email,
            hasToken: !!activeToken
          })
          
          const response = await authService.getCurrentUser()
          
          // Check if user exists in database
          if (!response.data.user) {
            console.error('❌ User not found in database - token invalid or user deleted')
            get().clearAuth()
            
            // Redirect to login after a short delay
            setTimeout(() => {
              window.location.href = '/signin'
            }, 1000)
            return
          }
          
          console.log('✅ Fresh data loaded from database:', {
            user: response.data.user?.email,
            profileCompleted: response.data.user?.profileCompleted,
            profile: response.data.profile?.jobTitle,
            workspaces: response.data.workspaces?.length
          })
          
          // Update store with fresh database data (will be persisted by zustand)
          get().setAuth({
            user: response.data.user,
            profile: response.data.profile,
            workspaces: response.data.workspaces,
            token: activeToken,
            refreshToken: activeRefreshToken
          })

        } catch (error) {
          console.error('❌ Auth initialization failed:', error.response?.status, error.message)
          
          // If 401/403, user doesn't exist or token invalid - clear everything
          if (error.response?.status === 401 || error.response?.status === 403) {
            console.log('🚫 Session expired or invalid - clearing auth and redirecting to login')
            get().clearAuth()
            
            // Redirect to login
            setTimeout(() => {
              window.location.href = '/signin'
            }, 1000)
            return
          }
          
          // For network errors, use cached data if available
          if (cachedUser && error.message?.includes('Network Error')) {
            console.log('⚠️ Network error - using cached data')
            set((state) => {
              state.isLoading = false
            })
            return
          }
          
          // For other errors, try to refresh token
          console.log('🔄 Attempting token refresh...')
          const refreshed = await get().refreshAuthToken()
          
          if (!refreshed) {
            console.log('🚫 Token refresh failed - clearing auth and redirecting')
            get().clearAuth()
            setTimeout(() => {
              window.location.href = '/signin'
            }, 1000)
          }
        } finally {
          set((state) => {
            state.isLoading = false
          })
        }
      },

      // Utility methods
      hasPermission: (permission, workspaceId) => {
        const { user, workspaces } = get()
        
        // Check Okta-based permissions first
        if (user?.permissions) {
          return oktaUtils.hasPermission(user.permissions, permission)
        }
        
        // Fallback to workspace-based permissions
        if (!workspaceId) return false
        
        const workspace = workspaces.find(w => w.workspace._id === workspaceId)
        return workspace?.permissions?.[permission] || false
      },
      
      hasRole: (role) => {
        const { user } = get()
        return oktaUtils.hasRole(user?.roles, role)
      },
      
      getHighestRole: () => {
        const { user } = get()
        return oktaUtils.getHighestRole(user?.roles)
      },

      isWorkspaceAdmin: (workspaceId) => {
        const { workspaces } = get()
        
        if (!workspaceId) return false
        
        const workspace = workspaces.find(w => w.workspace._id === workspaceId)
        return ['creator', 'admin'].includes(workspace?.role)
      },

      canCreateWorkspace: () => {
        const { profile, user } = get()
       
        const hasProfileComplete = profile?.isProfileComplete || false
        const hasPermission = oktaUtils.hasPermission(user?.permissions, 'workspace:create')
        return hasProfileComplete && hasPermission
      },

      // Debug utility - force clear all cached data
      forceClearCache: () => {
        console.log('🧹 Force clearing all cached authentication data...')
        
        // Clear Zustand state
        set((state) => {
          state.user = null
          state.profile = null
          state.workspaces = []
          state.token = null
          state.refreshToken = null
          state.isAuthenticated = false
          state.lastActivity = null
        })
        
        // Clear all storage
        localStorage.clear()
        sessionStorage.clear()
        
        console.log('✅ All cache cleared - please refresh the page')
        
        // Refresh page after short delay
        setTimeout(() => {
          window.location.href = '/login'
        }, 1000)
      },
   

     
     
     
      
      
      ssoRedirect : async ({ mode = 'signin' } = {}) => {
        try {
          const clientId = '0oauwmh0xfqCdJS8S697';
          const redirectUri = `${window.location.origin}/login/callback`;
      
          if (mode === 'signup') {
            const signupUrl = `https://integrator-1868611.okta.com/signin/register?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=openid profile email`;
            console.log('🎯 Redirection INSCRIPTION:', signupUrl);
            window.location.href = signupUrl;
          } else {
            const state = Math.random().toString(36).substring(2) + Date.now();
            const nonce = Math.random().toString(36).substring(2) + Date.now();
            const codeVerifier = Math.random().toString(36).substring(2) + Date.now();
      
            sessionStorage.setItem('okta_state', state);
            sessionStorage.setItem('okta_nonce', nonce);
            sessionStorage.setItem('okta_code_verifier', codeVerifier);
      
            const challengeBuffer = await sha256.arrayBuffer(codeVerifier);
            const codeChallenge = base64URLEncode(challengeBuffer);
      
            const loginUrl = `https://integrator-1868611.okta.com/oauth2/default/v1/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=openid profile email&state=${state}&nonce=${nonce}&code_challenge=${codeChallenge}&code_challenge_method=S256`;
      
            console.log('🔐 Redirection LOGIN:', loginUrl);
            window.location.href = loginUrl;
          }
        } catch (err) {
          console.error('SSO redirect error:', err);
          return { success: false, error: err.message };
        }
      }
     

    })),
    {
      name: 'samurai-auth',
      version: 3, // Increment to clear old cache
      partialize: (state) => ({
        // Persist everything - but will refresh from DB on initializeAuth
        user: state.user,
        profile: state.profile,
        workspaces: state.workspaces,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
        lastActivity: state.lastActivity
      }),
      migrate: (persistedState, version) => {
        console.log('🔄 Migrating auth storage from version', version, 'to 3');
        if (version < 3) {
          // Preserve all data but will refresh from DB on next initializeAuth
          return {
            user: persistedState.user || null,
            profile: persistedState.profile || null,
            workspaces: persistedState.workspaces || [],
            token: persistedState.token,
            refreshToken: persistedState.refreshToken,
            isAuthenticated: !!persistedState.token,
            lastActivity: persistedState.lastActivity
          };
        }
        return persistedState;
      }
    },
   
  )
 
 
  
)
function base64URLEncode(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}


export { useAuthStore }

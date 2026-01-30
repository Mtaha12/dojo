import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAdminAuthStore = create(
  persist(
    (set, get) => ({
      // Auth State
      isAuthenticated: false,
      user: null,
      token: null,
      isLoading: false,
      error: null,

      // Actions
      login: async (email, password) => {
        set({ isLoading: true, error: null });
        
        try {
          // Validate @thesamurai.com domain
          if (!email.endsWith('@thesamurai.com')) {
            throw new Error('Access denied. Only @thesamurai.com emails are authorized for admin access.');
          }

          const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/auth/login`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Login failed');
          }

          // Validate admin role
          if (data.user.role !== 'admin') {
            throw new Error('Insufficient privileges. Admin access required.');
          }

          set({
            isAuthenticated: true,
            user: data.user,
            token: data.token,
            isLoading: false,
            error: null,
          });

          // Store token for API calls
          localStorage.setItem('adminToken', data.token);

          return data;
        } catch (error) {
          set({
            isAuthenticated: false,
            user: null,
            token: null,
            isLoading: false,
            error: error.message,
          });
          throw error;
        }
      },

      logout: () => {
        localStorage.removeItem('adminToken');
        set({
          isAuthenticated: false,
          user: null,
          token: null,
          isLoading: false,
          error: null,
        });
      },

      clearError: () => set({ error: null }),

      // Check token validity on app load
      checkAuth: async () => {
        const token = localStorage.getItem('adminToken');
        if (!token) return;

        try {
          const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/admin/auth/verify`, {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          if (response.ok) {
            const data = await response.json();
            set({
              isAuthenticated: true,
              user: data.user,
              token,
            });
          } else {
            localStorage.removeItem('adminToken');
          }
        } catch (error) {
          localStorage.removeItem('adminToken');
          console.error('Auth check failed:', error);
        }
      },
    }),
    {
      name: 'admin-auth-storage',
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        token: state.token,
      }),
    }
  )
);

export { useAdminAuthStore };

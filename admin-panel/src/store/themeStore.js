import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useThemeStore = create(
  persist(
    (set, get) => ({
      // Theme State - Dark mode as default
      isDark: true,
      
      // Actions
      toggleTheme: () => {
        const currentTheme = get().isDark;
        const newTheme = !currentTheme;
        
        set({ isDark: newTheme });
        
        // Update document class for Tailwind dark mode
        if (newTheme) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      },
      
      setTheme: (isDark) => {
        set({ isDark });
        
        // Update document class for Tailwind dark mode
        if (isDark) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      },
      
      // Initialize theme on app load
      initializeTheme: () => {
        const { isDark } = get();
        
        // Set the initial theme class
        if (isDark) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
    }),
    {
      name: 'admin-theme-storage',
      // Only persist the theme preference
      partialize: (state) => ({ isDark: state.isDark })
    }
  )
);

export default useThemeStore;

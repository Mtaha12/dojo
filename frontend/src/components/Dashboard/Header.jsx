import React from 'react'
import { useLocation } from 'react-router-dom'
import { useTheme } from '../../contexts/ThemeContext'
import { useAuthStore } from '../../store/authStore'
import { useSidebar } from '../../contexts/SidebarContext'
import UserDropdown from './UserDropdown'

const Header = () => {
  const { isDark, toggleTheme } = useTheme()
  const { user, profile } = useAuthStore()
  const { isCollapsed, toggleSidebar } = useSidebar()
  const location = useLocation()
  
  // Get display name for welcome message (same logic as Sidebar to prevent splitting)
  const displayName = user?.firstName && user?.lastName 
    ? `${user.firstName} ${user.lastName}`
    : profile?.firstName && profile?.lastName 
      ? `${profile.firstName} ${profile.lastName}`
      : user?.firstName || profile?.firstName || user?.given_name || user?.fullName || user?.name || 'User'

  // Get current page name based on route
  const getPageName = () => {
    switch (location.pathname) {
      case '/dashboard':
        return 'Dashboard'
      case '/workspaces':
        return 'Workspaces'
      case '/product-search':
        return 'Product Search'
      case '/security-labs':
        return 'Security Labs'
      case '/analytics':
        return 'Analytics'
      case '/settings':
        return 'Settings'
      case '/welcome':
        return 'Welcome'
      default:
        return 'Dashboard'
    }
  }

  return (
    <header className="bg-white dark:bg-gray-900 border-b border-blue-200 dark:border-blue-500/30 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Left Side - Sidebar Toggle & Page Title */}
        <div className="flex items-center space-x-4">
          {/* Sidebar Toggle Button */}
          <button
            onClick={toggleSidebar}
            className={`p-2 rounded-lg transition-all duration-200 group hover:scale-110 ${
              isDark 
                ? 'bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-cyan-400' 
                : 'bg-gray-100 hover:bg-gray-200 text-gray-700 hover:text-cyan-600'
            }`}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <svg 
              className={`w-5 h-5 transition-transform duration-300 ${isCollapsed ? 'rotate-180' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M15 19l-7-7 7-7" 
              />
            </svg>
          </button>
          
          {/* Page Title */}
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white whitespace-nowrap">
            {getPageName()}
          </h1>
        </div>

        {/* Right Side - User Info & Theme Toggle */}
        <div className="flex items-center space-x-4">
          {/* Notifications */}
          <button className="relative p-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all duration-300 group hover:scale-110 hover:shadow-lg">
            <svg className="w-5 h-5 text-gray-700 dark:text-gray-300 transition-all duration-200 group-hover:scale-110 group-hover:rotate-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.73 21a2 2 0 01-3.46 0" />
            </svg>
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse group-hover:scale-125 transition-transform duration-200"></span>
          </button>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all duration-300 group hover:scale-110 hover:shadow-lg overflow-hidden relative"
            aria-label="Toggle theme"
          >
            <div className={`absolute inset-0 ${isDark ? 'bg-gradient-to-r from-yellow-500/0 via-yellow-500/10 to-orange-500/0' : 'bg-gradient-to-r from-blue-500/0 via-purple-500/10 to-indigo-500/0'} opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-[-100%] group-hover:translate-x-[100%]`}></div>
            {isDark ? (
              <svg className="w-5 h-5 text-yellow-500 transition-all duration-500 group-hover:rotate-180 group-hover:scale-110 relative z-10" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-gray-700 transition-all duration-500 group-hover:-rotate-180 group-hover:scale-110 relative z-10" fill="currentColor" viewBox="0 0 20 20">
                <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
              </svg>
            )}
          </button>

          {/* User Dropdown */}
          <UserDropdown />
        </div>
      </div>
    </header>
  )
}

export default Header

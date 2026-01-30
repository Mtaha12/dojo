import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTheme } from '../../contexts/ThemeContext'
import { useAuthStore } from '../../store/authStore'
import { useSidebar } from '../../contexts/SidebarContext'

const Sidebar = () => {
  const { isDark } = useTheme()
  const location = useLocation()
  const { user, profile, workspaces } = useAuthStore()
  const { isCollapsed } = useSidebar()
  
  // Get user display data
  const displayName = user?.firstName && user?.lastName 
    ? `${user.firstName} ${user.lastName}`
    : profile?.firstName && profile?.lastName 
      ? `${profile.firstName} ${profile.lastName}`
      : user?.fullName || user?.name || user?.preferred_username || 'User'
  
  const getInitials = () => {
    if (profile?.firstName && profile?.lastName) {
      return `${profile.firstName[0]}${profile.lastName[0]}`
    }
    if (user?.name) {
      const names = user.name.split(' ')
      return names.length > 1 ? `${names[0][0]}${names[names.length-1][0]}` : names[0][0]
    }
    return displayName[0]?.toUpperCase() || 'U'
  }

  const workspaceName = workspaces?.[0]?.name || `${displayName} - Workspace`
  const workspaceDescription = profile?.industry || profile?.company || 'Healthcare Technology Path'

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      href: '/dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
        </svg>
      )
    },
    {
      id: 'product-catalog',
      label: 'Product Catalog',
      href: '/product-search',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      )
    },
    {
      id: 'samurai-labs',
      label: 'Samurai Labs',
      href: '/security-labs',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      )
    },
    {
      id: 'analytics',
      label: 'Analytics',
      href: '/analytics',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      )
    },
    {
      id: 'workspaces',
      label: 'Workspaces',
      href: '/workspaces',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      )
    },
  ]

  return (
    <div className={`bg-white dark:bg-gray-900 h-screen flex flex-col fixed left-0 top-0 transition-all duration-300 ${
      isCollapsed ? 'w-20' : 'w-64'
    }`}>
      {/* Logo (No toggle button here - moved to header) */}
      <div className="p-6 flex-shrink-0 relative">
        <Link to="/welcome" className={`flex items-center ${
          isCollapsed ? 'justify-center' : 'space-x-4'
        }`}>
          {isCollapsed ? (
            <img 
              src={isDark ? "/smalllogo.png" : "/smalllighlogo.png"} 
              alt="SamurAI Logo" 
              className="w-12 h-12 cursor-pointer object-contain"
            />
          ) : (
            <img 
              src={isDark ? "/logo.png" : "/lighlogo.png"} 
              alt="SamurAI Logo" 
              className="cursor-pointer"
              style={{ width: '200px', height: '50px' }}
            />
          )}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.href
          return (
            <Link
              key={item.id}
              to={item.href}
              className={`flex items-center px-4 py-3 rounded-xl transition-all duration-200 ${
                isCollapsed ? 'justify-center' : 'space-x-3'
              } ${
                isActive 
                  ? 'bg-gradient-to-r from-cyan-50 to-cyan-100 dark:from-cyan-900/30 dark:to-cyan-800/30 text-cyan-700 dark:text-cyan-300' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50'
              }`}
              title={isCollapsed ? item.label : ''}
            >
              <span className={`${isActive ? 'text-cyan-600 dark:text-cyan-400' : 'text-gray-500 dark:text-gray-500'}`}>
                {item.icon}
              </span>
              {!isCollapsed && (
                <span className="font-medium text-sm">{item.label}</span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Current Workspace - Fixed at Bottom */}
      <div className="p-4 flex-shrink-0 mt-auto">
        {!isCollapsed && (
          <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
            Current Workspace
          </div>
        )}
        <Link 
          to="/workspaces"
          className={`flex items-center hover:bg-gray-50 dark:hover:bg-gray-800/50 rounded-xl p-2 -m-2 transition-all duration-200 group cursor-pointer ${
            isCollapsed ? 'justify-center' : ''
          }`}
          title={isCollapsed ? workspaceName : ''}
        >
          <div className={`w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-full flex items-center justify-center text-white text-sm font-semibold overflow-hidden ring-2 ring-transparent group-hover:ring-cyan-500/50 transition-all duration-200 ${
            isCollapsed ? '' : 'mr-3'
          }`}>
            {user?.profilePicture ? (
              <img 
                src={user.profilePicture} 
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              getInitials()
            )}
          </div>
          {!isCollapsed && (
            <>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-gray-900 dark:text-white whitespace-nowrap truncate group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                  {displayName}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {workspaceDescription}
                </p>
              </div>
              <svg 
                className="w-4 h-4 text-gray-400 group-hover:text-cyan-500 transition-colors flex-shrink-0"
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </>
          )}
        </Link>
      </div>
    </div>
  )
}

export default Sidebar

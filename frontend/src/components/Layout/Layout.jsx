import React from 'react'

const Layout = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-900 dark:bg-gray-900">
      <header className="bg-gray-800 dark:bg-gray-800 shadow-sm border-b border-gray-700 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-white dark:text-white">SamurAI Dojo</h1>
            </div>
            <nav className="flex space-x-4">
              <a href="/dashboard" className="text-gray-300 dark:text-gray-300 hover:text-cyan-400 dark:hover:text-cyan-400">Dashboard</a>
              <a href="/settings" className="text-gray-300 dark:text-gray-300 hover:text-cyan-400 dark:hover:text-cyan-400">Settings</a>
            </nav>
          </div>
        </div>
      </header>
      
      <main className="flex-1">
        {children}
      </main>
      
      <footer className="bg-gray-800 dark:bg-gray-800 border-t border-gray-700 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-gray-400 dark:text-gray-400 text-sm">
            © 2024 SamurAI Dojo. Built with ❤️ by Nihed Ben Abdennour & Team.
          </p>
        </div>
      </footer>
    </div>
  )
}

export default Layout

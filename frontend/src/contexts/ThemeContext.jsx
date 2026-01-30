import React, { createContext, useContext, useState, useEffect } from 'react'

const ThemeContext = createContext()

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(true) // Always default to dark theme

  useEffect(() => {
    console.log('🎨 ThemeProvider initializing...')
    // Check for saved theme preference, but always default to dark if none exists
    const savedTheme = localStorage.getItem('theme')
    console.log('🎨 Saved theme from localStorage:', savedTheme)
    
    if (savedTheme) {
      const shouldBeDark = savedTheme === 'dark'
      console.log('🎨 Setting theme from localStorage:', shouldBeDark ? 'dark' : 'light')
      setIsDark(shouldBeDark)
    } else {
      // Always default to dark theme - ignore system preferences
      console.log('🎨 No saved theme, defaulting to DARK theme')
      setIsDark(true)
      // Immediately set dark theme in localStorage for new users
      localStorage.setItem('theme', 'dark')
    }
  }, [])

  useEffect(() => {
    // Apply theme to document
    console.log('🎨 Applying theme to document:', isDark ? 'dark' : 'light')
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    // Save to localStorage
    localStorage.setItem('theme', isDark ? 'dark' : 'light')
    console.log('🎨 Theme saved to localStorage:', isDark ? 'dark' : 'light')
    console.log('🎨 Current document classes:', document.documentElement.className)
  }, [isDark])

  const toggleTheme = () => {
    console.log('🎨 Toggle theme clicked. Current:', isDark ? 'dark' : 'light', '→ New:', !isDark ? 'dark' : 'light')
    setIsDark(!isDark)
  }

  const value = {
    isDark,
    toggleTheme,
    theme: isDark ? 'dark' : 'light'
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

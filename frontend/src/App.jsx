import React, { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { LoginCallback } from '@okta/okta-react'
import { useAuthStore } from './store/authStore'
import { ThemeProvider } from './contexts/ThemeContext'
import { SidebarProvider } from './contexts/SidebarContext'

// Import components
import Layout from './components/Layout/Layout'
import ProtectedRoute from './components/Auth/ProtectedRoute'
import PublicRoute from './components/Auth/PublicRoute'
import PasswordProtection from './components/PasswordProtection'

// Import pages
import SignUpPage from './pages/Auth/SignUpPage'
import SignInPage from './pages/Auth/SignInPage'
import ForgotPasswordPage from './pages/Auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/Auth/ResetPasswordPage'
import VerifyEmailPage from './pages/Auth/VerifyEmailPage'
import VerifySmsPage from './pages/Auth/VerifySmsPage'
import OTPVerificationPage from './pages/Auth/OTPVerificationPage'
import MFAPage from './pages/Auth/MFAPage'
import InviteSignup from './pages/Auth/InviteSignup'
import ProfilingWizardPage from './pages/Profiling/ProfilingWizardPage'
import ProfessionalIdentityPage from './pages/Profiling/ProfessionalIdentityPage'
import IndustryLocationPage from './pages/Profiling/IndustryLocationPage'
import SecurityContextPage from './pages/Profiling/SecurityContextPage'
import DashboardPage from './pages/Dashboard/DashboardPage'
import WelcomePage from './pages/WelcomePage'
import ProductSearchPage from './pages/ProductSearch/ProductSearchPage'
import SecurityLabsPage from './pages/SecurityLabs/SecurityLabsPage'
import AnalyticsPage from './pages/Analytics/AnalyticsPage'
import WorkspacesPage from './pages/Workspaces/WorkspacesPage'
// import WorkspacePage from './pages/Workspace/WorkspacePage' // TODO: Create individual workspace view page
import SettingsPage from './pages/SettingsPage'
import NotFoundPage from './pages/Error/NotFoundPage'
import ApiTestPage from './pages/Debug/ApiTestPage'
import LoginCallbackPage from './components/Auth/LoginCallbackPage'

function App() {
  console.log('🎯 App.jsx rendered');
  console.log('🎯 Current location:', window.location.pathname);
  
  const { isLoading, initializeAuth, isAuthenticated, user } = useAuthStore();

  // Initialize auth on app load
  useEffect(() => {
    console.log('🔄 Initializing authentication...');
    initializeAuth();
  }, [initializeAuth]);

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-gray-300 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <SidebarProvider>
        <PasswordProtection>
          <div className="App">
            <Routes>
    
        <Route
          path="/"
          element={
            <>
              {console.log('🎯 Root route hit - redirecting to /signup')}
              <Navigate to="/signup" replace />
            </>
          }
        />
        
        <Route
          path="/signup"
          element={
            <>
              {console.log('🎯 /signup route hit - rendering SignUpPage')}
              <PublicRoute>
                {console.log('🎯 Inside PublicRoute wrapper')}
                <SignUpPage />
              </PublicRoute>
            </>
          }
        />
        
        <Route
          path="/signin"
          element={
            <PublicRoute>
              <SignInPage />
            </PublicRoute>
          }
        />
        <Route
          path="/verify-phone"
          element={
            <PublicRoute>
              <VerifySmsPage />
            </PublicRoute>
          }
        />
        
        <Route
          path="/otp-verification"
          element={
            <PublicRoute>
              <OTPVerificationPage />
            </PublicRoute>
          }
        />
        
        <Route
          path="/invite/:token"
          element={
            <PublicRoute>
              <InviteSignup />
            </PublicRoute>
          }
        />
        
        <Route
          path="/forgot-password"
          element={
            <PublicRoute>
              <ForgotPasswordPage />
            </PublicRoute>
          }
        />
        
        <Route
          path="/reset-password/:token"
          element={
            <PublicRoute>
              <ResetPasswordPage />
            </PublicRoute>
          }
        />
        
        <Route
          path="/forgot-password"
          element={
            <PublicRoute>
              <ResetPasswordPage />
            </PublicRoute>
          }
        />
        
        <Route
          path="/verify-email/:token"
          element={
            <PublicRoute>
              <VerifyEmailPage />
            </PublicRoute>
          }
        />
        
        <Route
          path="/verify-email"
          element={
            <PublicRoute>
              <VerifyEmailPage />
            </PublicRoute>
          }
        />
        
        <Route
          path="/mfa/:token"
          element={
            <PublicRoute>
              <MFAPage />
            </PublicRoute>
          }
        />
        
        <Route
          path="/mfa"
          element={
            <PublicRoute>
              <MFAPage />
            </PublicRoute>
          }
        />

        {/* Debug route - only in development */}
        <Route
          path="/debug"
          element={<ApiTestPage />}
        />

        {/* Protected routes */}
        <Route
          path="/profiling"
          element={
            <ProtectedRoute>
              <ProfilingWizardPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/profiling/professional-identity"
          element={
            <ProtectedRoute>
              <ProfessionalIdentityPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/profiling/industry-location"
          element={
            <ProtectedRoute>
              <IndustryLocationPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/profiling/security-context"
          element={
            <ProtectedRoute>
              <SecurityContextPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/welcome"
          element={
            <ProtectedRoute>
              <WelcomePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/product-search"
          element={
            <ProtectedRoute>
              <ProductSearchPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/security-labs"
          element={
            <ProtectedRoute>
              <SecurityLabsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/workspaces"
          element={
            <ProtectedRoute>
              <WorkspacesPage />
            </ProtectedRoute>
          }
        />
        
        {/* TODO: Implement individual workspace view page */}
        {/* <Route
          path="/workspace/:workspaceId"
          element={
            <ProtectedRoute>
              <Layout>
                <WorkspacePage />
              </Layout>
            </ProtectedRoute>
          }
        /> */}
        
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Okta Callback */}
        <Route path="/login/callback" element={<LoginCallbackPage />} />
        
        {/* Redirects */}
        <Route path="/login" element={<Navigate to="/signin" replace />} />
        <Route path="/register" element={<Navigate to="/signup" replace />} />

        {/* 404 */}
        <Route
          path="*"
          element={
            <Layout>
              <NotFoundPage />
            </Layout>
          }
        />
        </Routes>
          </div>
        </PasswordProtection>
      </SidebarProvider>
    </ThemeProvider>
  )
}

export default App

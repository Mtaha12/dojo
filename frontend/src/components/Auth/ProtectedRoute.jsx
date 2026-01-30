import React from "react";
import { Navigate } from "react-router-dom";
import { useOktaAuth } from "@okta/okta-react";
import { useAuthStore } from "../../store/authStore";

const ProtectedRoute = ({ children }) => {
  const { authState } = useOktaAuth();
  const { isAuthenticated, isLoading, user, token } = useAuthStore();

  console.log('🔍 ProtectedRoute check:', {
    oktaAuthenticated: authState?.isAuthenticated,
    storeAuthenticated: isAuthenticated,
    hasUser: !!user,
    hasToken: !!token,
    isLoading,
    userEmail: user?.email
  });

  // Show loading while checking authentication
  if (isLoading || authState?.isPending) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00D4D4] mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying authentication...</p>
        </div>
      </div>
    );
  }

  // Check authentication from either Okta or custom auth
  const isAuthed = authState?.isAuthenticated || (isAuthenticated && user && token);

  if (!isAuthed) {
    console.log('❌ User not authenticated - redirecting to signin');
    return <Navigate to="/signin" replace />;
  }

  console.log('✅ User authenticated - rendering protected content');
  return children;
};

export default ProtectedRoute;

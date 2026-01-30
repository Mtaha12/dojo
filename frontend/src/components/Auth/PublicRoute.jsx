import React from "react";
import { Navigate } from "react-router-dom";
import { useOktaAuth } from "@okta/okta-react";

const PublicRoute = ({ children }) => {
  console.log('🔍 PublicRoute rendered');
  const { authState } = useOktaAuth();
  
  console.log('🔍 PublicRoute authState:', authState);

  // No loading state check needed since SecurityWrapper handles it
  if (authState?.isAuthenticated) {
    console.log('🔄 User authenticated - redirecting to dashboard');
    return <Navigate to="/dashboard" replace />;
  }

  console.log('✅ User not authenticated - showing public content');
  return children;
};

export default PublicRoute;

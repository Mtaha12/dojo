import React, { useEffect, useState } from 'react';
import { LoginCallback } from '@okta/okta-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import oktaService from '../../services/oktaService';

const LoginCallbackPage = () => {
  const navigate = useNavigate();
  const { setAuth, setLoading } = useAuthStore();
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        setLoading(true);
        
        // Handle Okta callback and sync with backend
        const syncResult = await oktaService.handleCallback();
        
        // Update auth store with backend data

        console.log('👤 Full user data from Okta:', syncResult.data.user);
        console.log('📄 Full profile data:', syncResult.data.profile);
        console.log('🎯 Additional backend data:', {
          workspaces: syncResult.data.workspaces,
          token: syncResult.token,
          refreshToken: syncResult.refreshToken
        });

        setAuth({
          user: syncResult.data.user,
          profile: syncResult.data.profile,
          workspaces: syncResult.data.workspaces || [],
          token: syncResult.token,
          refreshToken: syncResult.refreshToken
        });


        // Redirect based on verification and profile completion status
        const user = syncResult.data.user;
        const profile = syncResult.data.profile;
        
        console.log('📊 SSO User login - checking verification sequence:', {
          hasProfile: !!profile,
          emailVerified: user?.emailVerified,
          phoneVerified: user?.phoneVerified,
          isProfileComplete: profile?.isProfileComplete,
          profileCompletionStatus: profile?.completionStatus
        });
        
        // Step 1: Check email verification first
        if (!user?.emailVerified) {
          console.log('🔄 SSO User needs email verification - redirecting to verify-email');
          navigate('/verify-email');
        } 
        // Step 2: Check phone verification
        else if (!user?.phoneVerified) {
          console.log('🔄 SSO User needs phone verification - redirecting to verify-phone');
          navigate('/verify-phone');
        }
        // Step 3: Check profile completion
        else if (syncResult.data.requiresProfileCompletion || !profile?.isProfileComplete || profile?.completionStatus === 'Pending') {
          console.log('🔄 SSO User needs profile completion - redirecting to profiling');
          navigate('/profiling/professional-identity');
        }
        // Step 4: All verifications complete - go to OTP verification
        else {
          console.log('🔄 SSO User verified - redirecting to OTP verification');
          navigate('/otp-verification');
        }
      } catch (error) {
        console.error('Okta callback error:', error);
        setError('Authentication failed. Please try again.');
        setTimeout(() => {
          navigate('/signin?error=okta_callback_failed');
        }, 3000);
      } finally {
        setLoading(false);
      }
    };

    handleCallback();
  }, [navigate, setAuth, setLoading]);

  const handleLoginSuccess = async (tokens, user) => {
 
    console.log('Okta login success callback triggered');
  };

  const handleLoginError = (error) => {
    console.error('Okta login error:', error);
    setError('Okta authentication failed');
    setTimeout(() => {
      navigate('/signin?error=okta_login_failed');
    }, 3000);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 text-red-500">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <p className="text-red-600 font-medium">{error}</p>
          <p className="text-sm text-gray-500 mt-2">Redirecting to sign in...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center">
      <div className="text-center">
        <div className="loading-spinner w-12 h-12 mx-auto mb-4"></div>
        <p className="text-gray-600">Completing sign in...</p>
        <p className="text-sm text-gray-500 mt-2">Please wait while we finish authenticating your account</p>
      </div>
      
      <LoginCallback
        onSuccess={handleLoginSuccess}
        onError={handleLoginError}
        loadingElement={null} // We handle loading UI above
      />
    </div>
  );
};

export default LoginCallbackPage;

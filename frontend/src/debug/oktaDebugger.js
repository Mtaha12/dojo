// Okta Debug Helper
export const oktaDebugger = {
  logAuthState: (authState) => {
    console.group('🔍 Okta AuthState Debug');
    console.log('isAuthenticated:', authState?.isAuthenticated);
    console.log('isPending:', authState?.isPending);
    console.log('accessToken:', authState?.accessToken ? '✅ Present' : '❌ Missing');
    console.log('idToken:', authState?.idToken ? '✅ Present' : '❌ Missing');
    console.log('error:', authState?.error);
    console.groupEnd();
  },

  logCallback: (source, data) => {
    console.group(`🔄 Callback from: ${source}`);
    console.log('Timestamp:', new Date().toISOString());
    console.log('Data:', data);
    console.log('Current URL:', window.location.href);
    console.groupEnd();
  },

  logError: (error, context) => {
    console.group(`❌ Okta Error in: ${context}`);
    console.error('Error:', error);
    console.log('Error name:', error?.name);
    console.log('Error message:', error?.message);
    console.log('Stack:', error?.stack);
    console.groupEnd();
  },

  logOktaInstance: (oktaAuth) => {
    console.group('🔧 OktaAuth Instance Debug');
    console.log('Instance:', oktaAuth);
    console.log('Options:', oktaAuth?.options);
    console.log('Token Manager:', oktaAuth?.tokenManager);
    console.log('Has restoreOriginalUri:', typeof oktaAuth?.options?.restoreOriginalUri === 'function');
    console.groupEnd();
  }
};

// Global error handler for unhandled Okta errors
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason?.name === 'AuthSdkError') {
    console.group('🚨 Unhandled Okta Error');
    console.error('AuthSdkError:', event.reason);
    console.log('Promise:', event.promise);
    console.groupEnd();
  }
});

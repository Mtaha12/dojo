import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from 'react-query'
import { ReactQueryDevtools } from 'react-query/devtools'
import { HelmetProvider } from 'react-helmet-async'
import { Toaster } from 'react-hot-toast'
import { Security } from '@okta/okta-react'
import { oktaAuth } from './oktaConfig'
import { oktaDebugger } from './debug/oktaDebugger'
import ErrorBoundary from './components/ErrorBoundary'
import App from './App.jsx'
import './index.css'

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
    mutations: {
      retry: 1,
    },
  },
})

// Debug callback functions
const restoreOriginalUri = (oktaAuth, originalUri) => {
  oktaDebugger.logCallback('restoreOriginalUri', { oktaAuth, originalUri });
  console.log('🔄 restoreOriginalUri called with:', { oktaAuth, originalUri });
  console.log('🔄 Current location:', window.location.href);
  console.log('🔄 Redirecting to:', originalUri || '/');
  
  try {
    window.location.replace(originalUri || '/');
  } catch (error) {
    console.error('❌ Error in restoreOriginalUri:', error);
    oktaDebugger.logError(error, 'restoreOriginalUri');
    // Fallback redirect
    window.location.href = '/';
  }
};

const onAuthRequired = () => {
  oktaDebugger.logCallback('onAuthRequired', {});
  console.log('🔐 onAuthRequired triggered');
  window.location.href = '/signin';
};

// Security wrapper to debug auth state
const SecurityWrapper = () => {
  const [authState, setAuthState] = React.useState(null);
  const [error, setError] = React.useState(null);
  
  React.useEffect(() => {
    console.log('🔍 SecurityWrapper mounted');
    
    try {
      // Get initial auth state with error handling
      const getInitialState = async () => {
        try {
          const state = await oktaAuth.authStateManager.getAuthState();
          console.log('🔍 Initial auth state:', state);
          oktaDebugger.logAuthState(state);
          setAuthState(state);
        } catch (err) {
          console.error('❌ Error getting initial auth state:', err);
          oktaDebugger.logError(err, 'getInitialState');
          setError(err);
          // Set a default auth state to prevent infinite loading
          setAuthState({ isAuthenticated: false, isPending: false, error: err });
        }
      };

      getInitialState();

      // Listen for auth state changes
      const handler = (authState) => {
        console.log('🔄 Auth state changed:', authState);
        oktaDebugger.logAuthState(authState);
        setAuthState(authState);
        setError(null); // Clear any previous errors
      };

      oktaAuth.authStateManager.subscribe(handler);

      return () => {
        try {
          oktaAuth.authStateManager.unsubscribe(handler);
        } catch (err) {
          console.error('❌ Error unsubscribing:', err);
        }
      };
    } catch (err) {
      console.error('❌ Error in SecurityWrapper setup:', err);
      oktaDebugger.logError(err, 'SecurityWrapper setup');
      setError(err);
      setAuthState({ isAuthenticated: false, isPending: false, error: err });
    }
  }, []);

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️ Authentication Error</div>
          <p className="text-gray-600 mb-4">Unable to initialize Okta authentication</p>
          <pre className="text-xs text-gray-400 bg-gray-100 p-4 rounded max-w-md">
            {error.message || 'Unknown error'}
          </pre>
          <button 
            onClick={() => window.location.reload()} 
            className="mt-4 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  console.log('🔍 SecurityWrapper render check:', {
    authState,
    isNull: authState === null,
    isUndefined: authState === undefined,
    isPending: authState?.isPending,
    shouldRenderApp: authState !== null && authState !== undefined && authState?.isPending !== true
  });

  // Show loading only if authState is actually null/undefined
  if (authState === null || authState === undefined) {
    console.log('🔄 Showing initialization loading...');
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 mx-auto mb-4 border-4 border-blue-500 border-t-transparent rounded-full"></div>
          <p className="text-gray-600">Initializing Authentication...</p>
          <p className="text-xs text-gray-400 mt-2">Check console for debug info</p>
        </div>
      </div>
    );
  }

  // Show loading only if explicitly pending (true)
  if (authState.isPending === true) {
    console.log('🔄 Showing authentication loading...');
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 mx-auto mb-4 border-4 border-green-500 border-t-transparent rounded-full"></div>
          <p className="text-gray-600">Authenticating...</p>
          <p className="text-xs text-gray-400 mt-2">Please wait...</p>
        </div>
      </div>
    );
  }

  console.log('✅ All conditions passed - Rendering App with auth state:', authState);
  return <App />;
};

console.log('🚀 Starting React App...');

ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <HelmetProvider>
        <BrowserRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true
          }}
        >
          <Security 
            oktaAuth={oktaAuth}
            restoreOriginalUri={restoreOriginalUri}
            onAuthRequired={onAuthRequired}
          >
            <SecurityWrapper />
          </Security>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </BrowserRouter>
      </HelmetProvider>
      {process.env.NODE_ENV === 'development' && <ReactQueryDevtools />}
    </QueryClientProvider>
  </ErrorBoundary>,
)

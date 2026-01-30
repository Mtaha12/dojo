import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { showError, showSuccess } from '../../utils/toast'
import axios from 'axios'

// Helper functions for PKCE
const sha256 = async (plain) => {
  const encoder = new TextEncoder()
  const data = encoder.encode(plain)
  return window.crypto.subtle.digest('SHA-256', data)
}

const base64URLEncode = (arrayBuffer) => {
  const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)))
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

const OktaSSOSignup = ({ onFallbackSignup }) => {
  const navigate = useNavigate()
  const { ssoRedirect, isLoading } = useAuthStore()
  const [ssoLoading, setSsoLoading] = useState(false)

  const handleOktaSignIn = async () => {
    try {
      setSsoLoading(true);
  
      const clientId = '0oauwmh0xfqCdJS8S697';
      const redirectUri = `${window.location.origin}/login/callback`;
      const state = Math.random().toString(36).substring(2) + Date.now();
      const nonce = Math.random().toString(36).substring(2) + Date.now();
  
     
      const codeVerifier = Math.random().toString(36).substring(2) + Date.now();
      sessionStorage.setItem('okta_code_verifier', codeVerifier);
  
      const challengeBuffer = await sha256(codeVerifier);
      const codeChallenge = base64URLEncode(challengeBuffer);
  
 
      const oktaUrl = `https://integrator-1868611.okta.com/oauth2/default/v1/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(
        redirectUri
      )}&response_type=code&scope=openid profile email&state=${state}&nonce=${nonce}&code_challenge=${codeChallenge}&code_challenge_method=S256`;
  
     
      const popup = window.open(oktaUrl, '_blank', 'width=500,height=600');
  
    
      window.addEventListener('message', async function onMessage(e) {
        if (e.origin !== window.location.origin) return;
  
        const { code } = e.data;
        if (!code) return;
  
        try {
       
          const res = await axios.post(
            `${process.env.REACT_APP_API_URL}/callback`,
            { code },
            { withCredentials: true }
          );
  
          if (res.data.status === 'success') {
            localStorage.setItem('token', res.data.token);
            navigate('/dashboard'); 
          } else {
            showError(res.data.message);
          }
        } catch (err) {
          console.error('Backend callback error:', err);
          showError('SSO failed');
        } finally {
          setSsoLoading(false);
          window.removeEventListener('message', onMessage);
          popup.close();
        }
      });
    } catch (err) {
      console.error('SSO error:', err);
      showError('SSO failed');
      setSsoLoading(false);
    }
  };
  
  
  
  return (
    <div className="space-y-4">
      {/* Primary SSO Button */}
      <button
        onClick={handleOktaSignIn}
        disabled={ssoLoading || isLoading}
        className="w-full flex items-center justify-center py-3 px-4 border-2 border-[#00D4D4] rounded-lg shadow-sm text-sm font-medium text-white bg-[#00D4D4] hover:bg-[#00B8B8] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#00D4D4] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {ssoLoading ? (
          <div className="flex items-center">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Redirecting to SSO...
          </div>
        ) : (
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 8h-4v4h-2v-4H7V8h4V4h2v4h4v2z"/>
            </svg>
            Sign up with Corporate SSO
          </div>
        )}
      </button>

      {/* SSO Benefits for Signup */}
      <div className="bg-[#F0F9FF] border border-[#BAE6FD] rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <svg className="w-5 h-5 text-[#0284C7] mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="text-sm">
            <p className="font-medium text-[#0284C7] mb-1">Quick Enterprise Signup</p>
            <p className="text-gray-700">
              Create your account instantly using your organization's identity provider. Your corporate email will be automatically verified.
            </p>
          </div>
        </div>
      </div>

      {/* Corporate Account Benefits */}
      <div className="bg-[#F6FFED] border border-[#B7EB8F] rounded-lg p-4">
        <div className="text-sm">
          <p className="font-medium text-[#389E0D] mb-2">Enterprise Account Benefits</p>
          <ul className="space-y-1 text-gray-700">
            <li className="flex items-center">
              <svg className="w-4 h-4 text-[#389E0D] mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Single Sign-On across all platforms
            </li>
            <li className="flex items-center">
              <svg className="w-4 h-4 text-[#389E0D] mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Automatic company profile setup
            </li>
            <li className="flex items-center">
              <svg className="w-4 h-4 text-[#389E0D] mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Enterprise-grade security
            </li>
          </ul>
        </div>
      </div>

      {/* Alternative Signup Option */}
      {onFallbackSignup && (
        <>
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">Or</span>
            </div>
          </div>

          <button
            onClick={onFallbackSignup}
            className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#00D4D4] transition-colors"
          >
            Sign up with Email & Password
          </button>
        </>
      )}
    </div>
  )
}

export default OktaSSOSignup

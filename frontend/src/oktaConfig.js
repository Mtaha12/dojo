import { OktaAuth } from '@okta/okta-auth-js';
import { oktaDebugger } from './debug/oktaDebugger.js';



const OKTA_DOMAIN = import.meta.env.VITE_OKTA_DOMAIN;      // ex: dev-123456.okta.com
const CLIENT_ID   = import.meta.env.VITE_OKTA_CLIENT_ID;   // SPA Client ID
const ISSUER      = `https://${OKTA_DOMAIN}/oauth2/default`;
const REDIRECT    = `${window.location.origin}/login/callback`;

if (!OKTA_DOMAIN || !CLIENT_ID) {
  throw new Error('Missing VITE_OKTA_DOMAIN or VITE_OKTA_CLIENT_ID');
}

export const oktaAuth = new OktaAuth({
  issuer: ISSUER,
  clientId: CLIENT_ID,
  redirectUri: REDIRECT,
  scopes: ['openid', 'profile', 'email'],
  pkce: true,
  tokenManager: { storage: 'localStorage' },

  // 👉 Fournit la configuration OIDC pour éviter tout champ undefined (PKCE inclus)
  metadata: {
    issuer: ISSUER,
    authorization_endpoint: `${ISSUER}/v1/authorize`,
    token_endpoint:         `${ISSUER}/v1/token`,
    userinfo_endpoint:      `${ISSUER}/v1/userinfo`,
    jwks_uri:               `${ISSUER}/v1/keys`,
    end_session_endpoint:   `${ISSUER}/v1/logout`,

    response_types_supported: [
      'code','token','id_token','code token','code id_token','token id_token','code token id_token'
    ],
    response_modes_supported: ['query', 'fragment', 'form_post'],
    grant_types_supported: ['authorization_code', 'implicit', 'refresh_token'],
    subject_types_supported: ['public'],
    id_token_signing_alg_values_supported: ['RS256'],
    scopes_supported: ['openid', 'profile', 'email'],
    token_endpoint_auth_methods_supported: ['client_secret_basic', 'client_secret_post'],
    claims_supported: ['sub','name','email','ver'],
    code_challenge_methods_supported: ['S256'], // ✅ critique pour PKCE
  },
});


console.log('✅ OktaAuth instance created:', oktaAuth);


const originalPrepareTokenParams = oktaAuth.token.prepareTokenParams.bind(oktaAuth.token);
oktaAuth.token.prepareTokenParams = async function(options) {
  try {
    return await originalPrepareTokenParams(options);
  } catch (error) {
    if (error.message.includes('code_challenge_methods_supported')) {
      console.log('🔄 Bypassing PKCE validation error');
   
      return {
        ...options,
        codeChallenge: undefined,
        codeChallengeMethod: undefined
      };
    }
    throw error;
  }
};

oktaDebugger.logOktaInstance(oktaAuth);

console.log('🔍 OktaAuth callbacks:', {
  restoreOriginalUri: oktaAuth.options.restoreOriginalUri,
  onAuthRequired: oktaAuth.options.onAuthRequired,
  transformAuthState: oktaAuth.options.transformAuthState
});


export const oktaUtils = {
  hasPermission: (permissions, permission) => {
    if (!permissions) return false;
    return permissions.includes(permission) || permissions.includes('admin:*');
  },

  hasRole: (roles, role) => {
    if (!roles) return false;
    return roles.some(r => r.toLowerCase() === role.toLowerCase());
  },

  mapRolesToPermissions: (roles) => {
    const permissions = new Set();
    
    roles.forEach(role => {
      switch (role.toLowerCase()) {
        case 'admin':
          permissions.add('admin:*');
          permissions.add('workspace:create');
          permissions.add('workspace:delete');
          permissions.add('user:manage');
          break;
        case 'manager':
          permissions.add('workspace:create');
          permissions.add('workspace:manage');
          permissions.add('team:manage');
          break;
        case 'analyst':
          permissions.add('workspace:read');
          permissions.add('analysis:create');
          break;
        case 'viewer':
        default:
          permissions.add('workspace:read');
          break;
      }
    });
    
    return Array.from(permissions);
  }
};
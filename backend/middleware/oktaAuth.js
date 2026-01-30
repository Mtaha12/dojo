const OktaJwtVerifier = require('@okta/jwt-verifier');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const WorkspaceMember = require('../models/WorkspaceMember');
const logger = require('../utils/logger');

// Initialize Okta JWT Verifier
const oktaJwtVerifier = new OktaJwtVerifier({
  issuer: `https://${process.env.OKTA_DOMAIN}/oauth2/default`,
  clientId: process.env.OKTA_CLIENT_ID,
  assertClaims: {
    aud: 'api://default',
    cid: process.env.OKTA_CLIENT_ID
  }
});

// Okta authentication middleware
const oktaAuth = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'fail',
        message: 'Access token required'
      });
    }

    const accessToken = authHeader.substring(7);

    // Verify Okta JWT token
    const jwt = await oktaJwtVerifier.verifyAccessToken(accessToken, 'api://default');
    
    // Extract user information from JWT
    const oktaUserId = jwt.claims.sub;
    const email = jwt.claims.email || jwt.claims.preferred_username;
    const firstName = jwt.claims.given_name || jwt.claims.name?.split(' ')[0];
    const lastName = jwt.claims.family_name || jwt.claims.name?.split(' ').slice(1).join(' ');
    const groups = jwt.claims.groups || [];

    // Find or create user in our database
    let user = await User.findOne({ 
      $or: [
        { oktaUserId: oktaUserId },
        { email: email }
      ]
    });

    if (!user) {
      // Create new user from Okta profile
      user = new User({
        email,
        firstName,
        lastName,
        oktaUserId,
        emailVerified: true, // Okta handles email verification
        phoneVerified: true, // Assume verified through Okta
        isCorporateEmail: true,
        isActive: true,
        authProvider: 'okta',
        oktaGroups: groups,
        profilingStatus: {
          isComplete: false,
          currentStep: 1,
          completedSteps: [],
          aiSuggestions: { compliance: [], securityTools: [], roleSuggestions: [], industryInsights: {} }
        }
      });

      await user.save();
      logger.info(`New Okta user created: ${email}`);
    } else {
      // Update existing user with latest Okta data
      user.oktaUserId = oktaUserId;
      user.oktaGroups = groups;
      user.authProvider = 'okta';
      user.isActive = true;
      user.lastLoginAt = new Date();
      await user.save({ validateBeforeSave: false });
    }

    // Add user to request object
    req.user = user;
    req.oktaJwt = jwt;
    req.oktaGroups = groups;

    next();
  } catch (error) {
    logger.error('Okta authentication error:', error);
    
    if (error.name === 'JwtParseError' || error.name === 'JwtVerificationError') {
      return res.status(401).json({
        status: 'fail',
        message: 'Invalid access token'
      });
    }

    return res.status(500).json({
      status: 'error',
      message: 'Authentication service error'
    });
  }
};

// Optional Okta authentication (for endpoints that benefit from user context but don't require it)
const optionalOktaAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(); // Continue without authentication
    }

    const accessToken = authHeader.substring(7);
    const jwt = await oktaJwtVerifier.verifyAccessToken(accessToken, 'api://default');
    
    const oktaUserId = jwt.claims.sub;
    const email = jwt.claims.email || jwt.claims.preferred_username;
    
    const user = await User.findOne({ 
      $or: [
        { oktaUserId: oktaUserId },
        { email: email }
      ]
    });

    if (user) {
      req.user = user;
      req.oktaJwt = jwt;
      req.oktaGroups = jwt.claims.groups || [];
    }

    next();
  } catch (error) {
    // Continue without authentication on error
    next();
  }
};

// Role-based access control using Okta groups
const requireOktaRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.oktaGroups) {
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied: No roles found'
      });
    }

    const hasRole = allowedRoles.some(role => 
      req.oktaGroups.some(group => 
        group.toLowerCase().includes(role.toLowerCase())
      )
    );

    if (!hasRole) {
      return res.status(403).json({
        status: 'fail',
        message: `Access denied: Requires one of the following roles: ${allowedRoles.join(', ')}`
      });
    }

    next();
  };
};

// Permission-based access control
const requireOktaPermission = (permission) => {
  return (req, res, next) => {
    if (!req.oktaGroups) {
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied: No permissions found'
      });
    }

    // Map Okta groups to permissions
    const permissions = mapGroupsToPermissions(req.oktaGroups);
    
    if (!permissions.includes(permission) && !permissions.includes('admin:*')) {
      return res.status(403).json({
        status: 'fail',
        message: `Access denied: Missing required permission: ${permission}`
      });
    }

    next();
  };
};

// Map Okta groups to application permissions
const mapGroupsToPermissions = (groups) => {
  const permissions = new Set();
  
  groups.forEach(group => {
    const groupName = group.toLowerCase();
    
    if (groupName.includes('admin')) {
      permissions.add('admin:*');
      permissions.add('workspace:create');
      permissions.add('workspace:delete');
      permissions.add('workspace:manage');
      permissions.add('user:manage');
      permissions.add('billing:manage');
    } else if (groupName.includes('manager')) {
      permissions.add('workspace:create');
      permissions.add('workspace:manage');
      permissions.add('team:manage');
      permissions.add('reports:full');
    } else if (groupName.includes('analyst')) {
      permissions.add('workspace:read');
      permissions.add('analysis:create');
      permissions.add('reports:view');
    } else if (groupName.includes('viewer')) {
      permissions.add('workspace:read');
      permissions.add('reports:view');
    }
  });
  
  return Array.from(permissions);
};

module.exports = {
  oktaAuth,
  optionalOktaAuth,
  requireOktaRole,
  requireOktaPermission,
  mapGroupsToPermissions
};

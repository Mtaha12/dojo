const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const WorkspaceMember = require('../models/WorkspaceMember');
const { oktaAuth, mapGroupsToPermissions } = require('../middleware/oktaAuth');
const logger = require('../utils/logger');
const axios = require('axios');
const router = express.Router();
const emailValidationService = require('../services/emailValidationService');
const emailVerificationService = require('../services/emailVerificationService');
const companyDetectionService = require('../services/companyDetectionService');
// @desc    Okta SSO callback - sync user data with backend
// @route   POST /api/auth/okta/callback
// @access  Public (but requires valid Okta token)
router.post('/callback', async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({
        status: 'fail',
        message: 'Missing code'
      });
    }

   
    const tokenResponse = await axios.post(
      'https://integrator-1868611.okta.com/oauth2/default/v1/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: process.env.OKTA_CLIENT_ID,
        client_secret: process.env.OKTA_CLIENT_SECRET,
        code,
        redirect_uri: `${process.env.FRONTEND_URL}/login/callback`
      }).toString(),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const { access_token } = tokenResponse.data;

    
    const userInfoResponse = await axios.get(
      'https://integrator-1868611.okta.com/oauth2/default/v1/userinfo',
      { headers: { Authorization: `Bearer ${access_token}` } }
    );

    const oktaUser = userInfoResponse.data;

    let user = await User.findOne({ oktaUserId: oktaUser.sub });
    let isNewUser = false;

    if (!user) {
   
      user = await User.create({
        email: oktaUser.email,
        oktaUserId: oktaUser.sub,
        firstName: oktaUser.given_name || '',
        lastName: oktaUser.family_name || '',
        emailVerified: oktaUser.email_verified || false,
        authProvider: 'okta'
      });
      isNewUser = true;
      logger.info(`New Okta user registered: ${user.email}`);
    } else {
      logger.info(`Okta user login: ${user.email}`);
    }

    const [userProfile, workspaces] = await Promise.all([
      UserProfile.findOne({ userId: user._id }),
      WorkspaceMember.findUserMemberships(user._id)
    ]);

   
    const permissions = mapGroupsToPermissions([]); 

   
    const internalToken = jwt.sign(
      { id: user._id, oktaUserId: user.oktaUserId, permissions },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    const refreshToken = jwt.sign(
      { id: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d' }
    );

    const cookieOptions = {
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 jours
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    };

    res.cookie('jwt', internalToken, cookieOptions);
    res.cookie('refreshToken', refreshToken, {
      ...cookieOptions,
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 jours
    });

    res.status(200).json({
      status: 'success',
      message: isNewUser ? 'Okta signup successful' : 'Okta login successful',
      token: internalToken,
      refreshToken,
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          emailVerified: user.emailVerified,
          permissions,
          authProvider: 'okta'
        },
        profile: userProfile,
        workspaces,
        requiresProfileCompletion:
          !userProfile ||
          !userProfile.professionalIdentity ||
          !userProfile.industryCompliance ||
          !userProfile.securityContext
      }
    });

  } catch (error) {
    logger.error('Okta callback error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Okta authentication failed',
      error: error.message
    });
  }
});


// @desc    Get Okta user profile
// @route   GET /api/auth/okta/profile
// @access  Private (Okta authenticated)
router.get('/profile', oktaAuth, async (req, res) => {
  try {
    const { user, oktaGroups } = req;
    
    const [userProfile, workspaces] = await Promise.all([
      UserProfile.findOne({ userId: user._id }),
      WorkspaceMember.findUserMemberships(user._id)
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          emailVerified: user.emailVerified,
          profilingStatus: user.profilingStatus,
          oktaGroups,
          permissions: mapGroupsToPermissions(oktaGroups),
          authProvider: 'okta'
        },
        profile: userProfile,
        workspaces
      }
    });
  } catch (error) {
    logger.error('Get Okta profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get user profile'
    });
  }
});

// @desc    Okta logout
// @route   POST /api/auth/okta/logout
// @access  Private (Okta authenticated)
router.post('/logout', oktaAuth, async (req, res) => {
  try {
    // Clear cookies
    res.cookie('jwt', 'loggedout', {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true
    });
    res.cookie('refreshToken', 'loggedout', {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true
    });

    logger.info(`Okta user logged out: ${req.user.email}`);

    res.status(200).json({
      status: 'success',
      message: 'Logged out successfully'
    });
  } catch (error) {
    logger.error('Okta logout error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Logout failed'
    });
  }
});

// @desc    Validate Okta token and sync user
// @route   POST /api/auth/okta/validate
// @access  Public (but requires valid Okta token)
router.post('/validate', oktaAuth, async (req, res) => {
  try {
    const { user, oktaGroups } = req;
    
    res.status(200).json({
      status: 'success',
      message: 'Token is valid',
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          oktaGroups,
          permissions: mapGroupsToPermissions(oktaGroups),
          authProvider: 'okta'
        }
      }
    });
  } catch (error) {
    logger.error('Okta token validation error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Token validation failed'
    });
  }
});

module.exports = router;

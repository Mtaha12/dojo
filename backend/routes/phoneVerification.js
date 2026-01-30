const express = require('express');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { promisify } = require('util');
const User = require('../models/User');
const { protect, optionalAuth } = require('../middleware/auth');
const { sendPhoneVerificationSMS } = require('../services/twilioSendMessageVerficationService');
const logger = require('../utils/logger');
const router = express.Router();

// Custom auth middleware for phone verification - more lenient
const phoneVerificationAuth = async (req, res, next) => {
  try {
    // 1) Check if token exists
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies.jwt) {
      token = req.cookies.jwt;
    }

    if (!token || token === 'null' || token === 'undefined' || token === 'loggedout') {
      console.log('❌ No valid token provided for phone verification auth:', token);
      return res.status(401).json({
        status: 'fail',
        message: 'Authentication required. Please verify your email first.',
        redirectTo: 'verify-email'
      });
    }

    console.log('🔍 Token found, verifying...', token.substring(0, 20) + '...');

    // 2) Verify token
    const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
    
    // Support both 'id' and 'userId' fields for backward compatibility
    const userId = decoded.id || decoded.userId;
    console.log('✅ Token verified for user ID:', userId);

    // 3) Check if user still exists with detailed logging
    console.log('🔍 Looking up user with ID:', userId);
    const currentUser = await User.findById(userId);
    
    if (!currentUser) {
      console.log('❌ User not found in database for ID:', userId);
      console.log('🔍 Attempting to find user by ObjectId string...');
      
      // Try to find user with different query methods
      const userByObjectId = await User.findOne({ _id: userId });
      const userCount = await User.countDocuments({ _id: userId });
      
      console.log('🔍 User count for ID:', userCount);
      console.log('🔍 User by ObjectId query:', userByObjectId ? 'Found' : 'Not found');
      
      return res.status(401).json({
        status: 'fail',
        message: 'User session expired. Please sign in again.',
        redirectTo: 'signin',
        debug: process.env.NODE_ENV === 'development' ? {
          decodedId: userId,
          userCount: userCount
        } : undefined
      });
    }

    console.log('✅ User found for phone verification:', currentUser.email);

    // 4) Grant access (don't check email verification for phone verification routes)
    req.user = currentUser;
    next();
  } catch (error) {
    console.log('❌ Phone verification auth error:', error.name, error.message);
    console.error('❌ Phone verification auth error stack:', error.stack);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        status: 'fail',
        message: 'Invalid authentication token. Please sign in again.',
        redirectTo: 'signin'
      });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: 'fail',
        message: 'Authentication session expired. Please sign in again.',
        redirectTo: 'signin'
      });
    } else if (error.name === 'CastError') {
      return res.status(401).json({
        status: 'fail',
        message: 'Invalid user session. Please sign in again.',
        redirectTo: 'signin'
      });
    }
    
    return res.status(500).json({
      status: 'error',
      message: 'Authentication error. Please try signing in again.',
      redirectTo: 'signin',
      ...(process.env.NODE_ENV === 'development' && { 
        error: error.message,
        errorType: error.name
      })
    });
  }
};

// Store verification codes in memory (in production, use Redis)
const verificationCodes = new Map();

// Generate random 6-digit verification code
const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// @desc    Send phone verification SMS
// @route   POST /api/phone/send-verification
// @access  Private
router.post('/send-verification', phoneVerificationAuth, async (req, res) => {
  try {
    console.log('📱 Phone verification request from user:', req.user.email);
    
    const { phoneNumber } = req.body;
    
    if (!phoneNumber) {
      return res.status(400).json({
        status: 'fail',
        message: 'Phone number is required'
      });
    }
    
    console.log('📱 Sending SMS to:', phoneNumber, 'for user:', req.user._id);

    // Generate verification code
    const verificationCode = generateVerificationCode();
    const userId = req.user._id.toString();

    // Store verification code with expiration (10 minutes)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    verificationCodes.set(userId, {
      code: verificationCode,
      phoneNumber: phoneNumber,
      expiresAt: expiresAt,
      attempts: 0
    });

    try {
      // Send SMS using Twilio messaging service
      const smsResponse = await sendPhoneVerificationSMS(
        phoneNumber, 
        verificationCode, 
        req.user.firstName || 'User'
      );

      logger.info(`Phone verification SMS sent to ${phoneNumber} for user ${req.user.email}`);
      
      res.status(200).json({
        status: 'success',
        message: 'Verification code sent successfully',
        data: {
          phoneNumber: phoneNumber,
          expiresIn: 600, // 10 minutes in seconds
          smsDetails: {
            sid: smsResponse.sid,
            status: smsResponse.status,
            testMode: smsResponse.test_mode || false
          }
        }
      });

    } catch (smsError) {
      logger.error('SMS sending failed:', smsError);
      
      // Remove the stored code if SMS fails
      verificationCodes.delete(userId);
      
      res.status(500).json({
        status: 'error',
        message: 'Failed to send verification SMS. Please check your phone number and try again.',
        error: process.env.NODE_ENV === 'development' ? smsError.message : undefined
      });
    }

  } catch (error) {
    logger.error('Send phone verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to initiate phone verification'
    });
  }
});

// @desc    Verify phone code
// @route   POST /api/phone/verify-code
// @access  Private
router.post('/verify-code', phoneVerificationAuth, async (req, res) => {
  try {
    const { code, phoneNumber } = req.body;
    const userId = req.user._id.toString();

    if (!code || !phoneNumber) {
      return res.status(400).json({
        status: 'fail',
        message: 'Verification code and phone number are required'
      });
    }

    // Get stored verification data
    const storedData = verificationCodes.get(userId);
    
    if (!storedData) {
      return res.status(400).json({
        status: 'fail',
        message: 'No verification code found. Please request a new code.'
      });
    }

    // Check if code is expired
    if (new Date() > storedData.expiresAt) {
      verificationCodes.delete(userId);
      return res.status(400).json({
        status: 'fail',
        message: 'Verification code has expired. Please request a new code.'
      });
    }

    // Check if phone number matches
    if (storedData.phoneNumber !== phoneNumber) {
      return res.status(400).json({
        status: 'fail',
        message: 'Phone number does not match the one used for verification.'
      });
    }

    // Increment attempts
    storedData.attempts += 1;

    // Check max attempts (5 attempts)
    if (storedData.attempts > 5) {
      verificationCodes.delete(userId);
      return res.status(429).json({
        status: 'fail',
        message: 'Too many failed attempts. Please request a new verification code.'
      });
    }

    // Verify the code
    if (storedData.code !== code) {
      // Update attempts in storage
      verificationCodes.set(userId, storedData);
      
      return res.status(400).json({
        status: 'fail',
        message: `Invalid verification code. ${5 - storedData.attempts} attempts remaining.`
      });
    }

    // Code is correct - update user's phone verification status
    await User.findByIdAndUpdate(req.user._id, {
      phoneNumber: phoneNumber,
      phoneVerified: true,
      phoneVerifiedAt: new Date()
    });

    // Remove verification code from storage
    verificationCodes.delete(userId);

    logger.info(`Phone verified successfully for user ${req.user.email}`);

    res.status(200).json({
      status: 'success',
      message: 'Phone number verified successfully',
      data: {
        phoneNumber: phoneNumber,
        phoneVerified: true,
        phoneVerifiedAt: new Date()
      }
    });

  } catch (error) {
    logger.error('Phone verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Phone verification failed'
    });
  }
});

// @desc    Resend verification code
// @route   POST /api/phone/resend-code
// @access  Private
router.post('/resend-code', phoneVerificationAuth, async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    const userId = req.user._id.toString();

    if (!phoneNumber) {
      return res.status(400).json({
        status: 'fail',
        message: 'Phone number is required'
      });
    }

    // Check if there's an existing verification process
    const existingData = verificationCodes.get(userId);
    if (existingData && new Date() < existingData.expiresAt) {
      // If less than 1 minute since last send, prevent spam
      const timeSinceLastSend = existingData.expiresAt.getTime() - (10 * 60 * 1000) + Date.now();
      if (timeSinceLastSend < 60000) { // 1 minute
        return res.status(429).json({
          status: 'fail',
          message: 'Please wait before requesting a new code.',
          retryAfter: Math.ceil((60000 - timeSinceLastSend) / 1000)
        });
      }
    }

    // Generate new verification code
    const verificationCode = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    
    verificationCodes.set(userId, {
      code: verificationCode,
      phoneNumber: phoneNumber,
      expiresAt: expiresAt,
      attempts: 0
    });

    try {
      // Send SMS
      const smsResponse = await sendPhoneVerificationSMS(
        phoneNumber, 
        verificationCode, 
        req.user.firstName || 'User'
      );

      logger.info(`Phone verification SMS resent to ${phoneNumber} for user ${req.user.email}`);

      res.status(200).json({
        status: 'success',
        message: 'New verification code sent successfully',
        data: {
          phoneNumber: phoneNumber,
          expiresIn: 600,
          smsDetails: {
            sid: smsResponse.sid,
            status: smsResponse.status,
            testMode: smsResponse.test_mode || false
          }
        }
      });

    } catch (smsError) {
      logger.error('SMS resend failed:', smsError);
      verificationCodes.delete(userId);
      
      res.status(500).json({
        status: 'error',
        message: 'Failed to resend verification SMS. Please try again.',
        error: process.env.NODE_ENV === 'development' ? smsError.message : undefined
      });
    }

  } catch (error) {
    logger.error('Resend phone verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to resend verification code'
    });
  }
});

// @desc    Get phone verification status
// @route   GET /api/phone/status
// @access  Private
router.get('/status', phoneVerificationAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const userId = req.user._id.toString();
    const pendingVerification = verificationCodes.has(userId);

    res.status(200).json({
      status: 'success',
      data: {
        phoneNumber: user.phoneNumber,
        phoneVerified: user.phoneVerified || false,
        phoneVerifiedAt: user.phoneVerifiedAt,
        pendingVerification: pendingVerification,
        expiresAt: pendingVerification ? verificationCodes.get(userId).expiresAt : null
      }
    });

  } catch (error) {
    logger.error('Get phone status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get phone verification status'
    });
  }
});

module.exports = router;

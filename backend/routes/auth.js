const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const Workspace = require('../models/Workspace');
const WorkspaceMember = require('../models/WorkspaceMember');
const WorkspaceInvitation = require('../models/WorkspaceInvitation');
const Company = require('../models/Company');
const { createSendToken, protect, refreshToken } = require('../middleware/auth');
const { sendEmail } = require('../utils/email');
const logger = require('../utils/logger');
 const {sendPhoneVerificationSMS, sendOTPSMS}=require("../services/twilioSendMessageVerficationService")
// Import new services
const emailValidationService = require('../services/emailValidationService');
const emailVerificationService = require('../services/emailVerificationService');
const companyDetectionService = require('../services/companyDetectionService');

const router = express.Router();

// Rate limiting for auth endpoints (relaxed for development)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // increased from 5 to 50 for development
  message: {
    error: 'Too many authentication attempts, please try again later.'
  }
});

const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // increased from 3 to 10 for development
  message: {
    error: 'Too many password reset attempts, please try again later.'
  }
});

// Validation rules
const registerValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
    .custom(async (email) => {
      // Check if it's a corporate email
      if (!User.validateCorporateEmail(email)) {
        throw new Error('Please use a corporate or institutional email address. Personal emails are not allowed.');
      }
      
      // Check if user already exists with detailed logging
      const normalizedEmail = email.toLowerCase().trim();
      console.log(`🔍 Checking if user exists: ${normalizedEmail}`);
      
      const existingUser = await User.findByEmail(normalizedEmail);
      if (existingUser) {
        console.log(`❌ User already exists:`, {
          id: existingUser._id,
          email: existingUser.email,
          emailVerified: existingUser.emailVerified,
          phoneVerified: existingUser.phoneVerified,
          createdAt: existingUser.createdAt
        });
        throw new Error('User with this email already exists');
      }
      
      console.log(`✅ Email available: ${normalizedEmail}`);
      return true;
    }),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  body('firstName')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('First name is required and must be less than 100 characters'),
  body('lastName')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Last name is required and must be less than 100 characters'),
  body('phoneNumber')
    .trim()
    .matches(/^\+\d{6,15}$/)
    .withMessage('Please enter a valid phone number with country code (e.g., +1234567890)')
    .custom(async (phoneNumber) => {
      // Check if phone number already exists
      const normalizedPhone = phoneNumber.trim();
      console.log(`🔍 Checking if phone number exists: ${normalizedPhone}`);
      
      const existingUserByPhone = await User.findOne({ phoneNumber: normalizedPhone });
      if (existingUserByPhone) {
        console.log(`❌ Phone number already exists:`, {
          id: existingUserByPhone._id,
          email: existingUserByPhone.email,
          phoneNumber: existingUserByPhone.phoneNumber
        });
        throw new Error('Phone number is already registered with another account');
      }
      
      console.log(`✅ Phone number available: ${normalizedPhone}`);
      return true;
    })
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required')
];

// @desc    Validate corporate email
// @route   POST /api/auth/validate-email
// @access  Public
router.post('/validate-email', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        status: 'fail',
        message: 'Email is required'
      });
    }

    // Use FAST domain-only validation (no DB lookup)
    const validationResult = emailValidationService.validateEmailDomain(email);

    if (!validationResult.isValid) {
      return res.status(400).json({
        status: 'fail',
        message: validationResult.reason,
        data: {
          domain: validationResult.domain,
          category: validationResult.category,
          step: validationResult.step
        }
      });
    }

    // FAST validation - no company detection needed here
    res.status(200).json({
      status: 'success',
      message: 'Corporate email is valid',
      data: {
        email: email,
        domain: validationResult.domain,
        isCorporate: true,
        corporateIndicators: validationResult.corporateIndicators,
        confidence: validationResult.confidence
      }
    });

  } catch (error) {
    logger.error('Email validation error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Email validation failed'
    });
  }
});

// @desc    Register new user with corporate email validation
// @route   POST /api/auth/register
// @access  Public
router.post('/register', authLimiter, registerValidation, async (req, res) => {
  try {
    console.log(`🔥 REGISTRATION ATTEMPT:`, {
      email: req.body.email,
      headers: req.headers.authorization ? 'Has auth header' : 'No auth header',
      requestId: Date.now()
    });

    // Check validation results
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errs = errors.array();
      // Prefer specific status/message for already-exists case
      const existsErr = errs.find(e => (e.msg || '').toLowerCase().includes('already exists'));
      const statusCode = existsErr ? 409 : 400;
      const message = existsErr ? existsErr.msg : 'Validation failed';

      console.log(`❌ Registration validation failed for email: ${req.body.email}`, {
        errors: errs,
        existsError: existsErr ? true : false
      });

      return res.status(statusCode).json({
        status: 'fail',
        message,
        errors: errs
      });
    }

    const { email, password, firstName, lastName, phoneNumber } = req.body;
    
    // Double-check user existence before creation (additional safety check)
    const normalizedEmail = email.toLowerCase().trim();
    const doubleCheckUser = await User.findByEmail(normalizedEmail);
    if (doubleCheckUser) {
      console.log(`❌ Double-check failed - User exists:`, {
        id: doubleCheckUser._id,
        email: doubleCheckUser.email,
        emailVerified: doubleCheckUser.emailVerified
      });
      return res.status(409).json({
        status: 'fail',
        message: 'User with this email already exists'
      });
    }

    // Validate and extract email domain
    const emailDomain = email.split('@')[1];
    if (!emailDomain) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid email format - missing domain'
      });
    }

    console.log(`🔧 Creating user with data:`, {
      email,
      firstName,
      lastName,
      phoneNumber,
      emailDomain
    });
    
    // AI company detection with timeout and fallback
    let companyData = null;
    try {
      // Set 5 second timeout for company detection to prevent hanging
      const companyDetectionPromise = companyDetectionService.detectCompanyFromEmail(email);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Company detection timeout')), 5000)
      );
      
      const companyDetection = await Promise.race([companyDetectionPromise, timeoutPromise]);
      if (companyDetection && companyDetection.success && companyDetection.company) {
        companyData = {
          name: companyDetection.company.name || emailDomain.split('.')[0].toUpperCase(),
          domain: companyDetection.company.domain || emailDomain,
          industry: companyDetection.company.industry || 'Technology',
          size: companyDetection.company.size || 'Medium (51-200 employees)',
          description: companyDetection.company.description || `Organization from ${emailDomain}`,
          website: companyDetection.company.website || `https://${emailDomain}`,
          logo: companyDetection.company.logo || null,
          confidence: companyDetection.company.confidence || 0.5
        };
        console.log(`✅ Company detection successful:`, companyData);
      } else {
        console.log(`⚠️ Company detection failed, using fallback`);
      }
    } catch (error) {
      console.error(`❌ Company detection error:`, error.message);
    }

    // Fallback company data if AI detection fails
    if (!companyData) {
      companyData = {
        name: emailDomain.split('.')[0].charAt(0).toUpperCase() + emailDomain.split('.')[0].slice(1),
        domain: emailDomain,
        industry: 'Technology',
        size: 'Medium (51-200 employees)',
        description: `Professional organization from ${emailDomain}`,
        website: `https://${emailDomain}`,
        logo: null,
        confidence: 0.3
      };
      console.log(`📋 Using fallback company data:`, companyData);
    }

    // Create user with complete data - ensure all required fields are present
    const userData = {
      email: email.toLowerCase().trim(),
      password: password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phoneNumber: phoneNumber.trim(),
      emailDomain: emailDomain.toLowerCase(),
      isCorporateEmail: true,
      company: companyData,
      authProvider: 'local',
      isActive: true,
      emailVerified: false,
      phoneVerified: false,
      profileCompleted: false,
      profilingStatus: 'pending'
    };

    console.log(`🚀 Creating user with complete data...`);
    const user = await User.create(userData);

    console.log(`✅ User created successfully with ID: ${user._id}`);

    // Send email verification code
    let verificationResult = { success: false };
    try {
      verificationResult = await emailVerificationService.sendVerificationCode(user._id, email);
      console.log(`📧 Email verification result:`, verificationResult.success ? '✅ Sent' : '❌ Failed');
    } catch (verificationError) {
      console.error(`❌ Email verification error:`, verificationError.message);
    }
    
    // Initialize AI suggestions for profiling
    let aiSuggestions = { compliance: [], securityTools: [], roleSuggestions: [], industryInsights: {} };
    try {
      if (companyData) {
        aiSuggestions = await companyDetectionService.generateAISuggestions(companyData, '');
        console.log(`🤖 AI suggestions generated successfully`);
      }
    } catch (aiError) {
      console.error(`❌ AI suggestions error:`, aiError.message);
    }

    // Update user with profiling status (using legacyProfilingStatus for compatibility)
    user.legacyProfilingStatus = {
      isComplete: false,
      currentStep: 1,
      completedSteps: [],
      aiSuggestions: aiSuggestions
    };
    await user.save({ validateBeforeSave: false });
    
    console.log(`🎯 User registration completed successfully for: ${user.email}`);

    // Log successful registration
    logger.info(`New user registered: ${user.email}`);

    // Return complete user data
    res.status(201).json({
      status: 'success',
      message: 'User registered successfully. Please check your email for verification code.',
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          emailDomain: user.emailDomain,
          emailVerified: user.emailVerified,
          phoneVerified: user.phoneVerified,
          company: user.company,
          profilingStatus: user.profilingStatus,
          legacyProfilingStatus: user.legacyProfilingStatus
        },
        verificationSent: verificationResult.success,
        companyData: companyData,
        aiSuggestions: aiSuggestions
      }
    });

  } catch (error) {
    // Handle duplicate email unique index error
    if (error && (error.code === 11000 || error.code === '11000')) {
      return res.status(409).json({
        status: 'fail',
        message: 'User with this email already exists'
      });
    }

    logger.error('Registration error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Registration failed. Please try again.'
    });
  }
});

// @desc    Resend verification code
// @route   POST /api/auth/resend-verification
// @access  Public
router.post('/resend-verification', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        status: 'fail',
        message: 'Email is required'
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    // Check if already verified
    if (user.emailVerified) {
      return res.status(400).json({
        status: 'fail',
        message: 'Email is already verified'
      });
    }

    // Check rate limiting - prevent resend within 1 minute
    const lastResendTime = user.verificationCodeSentAt;
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60 * 1000);

    if (lastResendTime && lastResendTime > oneMinuteAgo) {
      const remainingTime = Math.ceil((60 - (now - lastResendTime) / 1000));
      return res.status(429).json({
        status: 'fail',
        message: `Please wait ${remainingTime} seconds before requesting another code`,
        remainingTime
      });
    }

    // Resend verification code
    const verificationResult = await emailVerificationService.sendVerificationCode(
      user._id, 
      user.email
    );

    if (!verificationResult.success) {
      return res.status(500).json({
        status: 'error',
        message: 'Failed to send verification code. Please try again.'
      });
    }

    // Update resend timestamp
    user.verificationCodeSentAt = new Date();
    await user.save({ validateBeforeSave: false });

    logger.info(`Verification code resent to: ${email}`);

    res.status(200).json({
      status: 'success',
      message: 'Verification code sent successfully',
      data: {
        email: user.email,
        codeExpiresIn: '10 minutes'
      }
    });

  } catch (error) {
    logger.error('Resend verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to resend verification code. Please try again.'
    });
  }
});

// @desc    Verify email with code
// @route   POST /api/auth/verify-email
// @access  Public
router.post('/verify-email', authLimiter, async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({
        status: 'fail',
        message: 'Email and verification code are required'
      });
    }

    // Find user by email
    const user = await User.findOne({ emailVerificationCode: code });
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    // Check if already verified
    if (user.emailVerified) {
      return res.status(400).json({
        status: 'fail',
        message: 'Email is already verified'
      });
    }

    // Verify the code
    const verificationResult = await emailVerificationService.verifyCode(user._id, code);

    if (!verificationResult.success) {
      return res.status(400).json({
        status: 'fail',
        message: verificationResult.message || 'Invalid or expired verification code'
      });
    }



    // Update user as verified
    user.emailVerified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    user.verificationAttempts = 0;
    await user.save({ validateBeforeSave: false });

    logger.info(`Email verified for user: ${email}`);

    // Issue JWT token after successful email verification for seamless flow
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE || '7d'
    });
    const refreshToken = jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d'
    });
    
    const cookieOptions = {
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    };

    res.cookie('jwt', token, cookieOptions);
    res.cookie('refreshToken', refreshToken, {
      ...cookieOptions,
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });

    console.log(`✅ JWT token issued for user ${user._id} after email verification`);

    res.status(200).json({
      status: 'success',
      message: 'Email verified successfully',
      token,
      refreshToken,
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          emailVerified: user.emailVerified,
          phoneVerified: user.phoneVerified,
          profilingStatus: user.profilingStatus,
          company: user.company
        },
        requiresPhoneVerification: !user.phoneVerified,
        nextStep: user.phoneVerified ? 'profiling' : 'phone-verification'
      }
    });

  } catch (error) {
    logger.error('Email verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Email verification failed. Please try again.'
    });
  }
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', authLimiter, loginValidation, async (req, res) => {
  try {
    // 1. Validation de la requête
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'fail',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // 2. Récupération utilisateur
    const user = await User.findByEmail(email).select('+password +loginAttempts +lockUntil');
    if (!user) {
      return res.status(401).json({ status: 'fail', message: 'Invalid email or password' });
    }

    if (user.isLocked) {
      return res.status(423).json({
        status: 'fail',
        message: 'Account temporarily locked. Try again later.'
      });
    }

    // 3. Vérification mot de passe
    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      await user.incLoginAttempts();
      return res.status(401).json({ status: 'fail', message: 'Invalid email or password' });
    }

    await user.resetLoginAttempts();

    // 4. Vérification email
    if (!user.emailVerified) {
      // Envoi du mail en arrière-plan (sans bloquer la réponse)
      emailVerificationService
        .sendVerificationCode(user._id, user.email, user.firstName)
        .then(() => {
          user.verificationCodeSentAt = new Date();
          return user.save({ validateBeforeSave: false });
        })
        .catch(err => logger.error('Error sending verification email:', err));

      return res.status(403).json({
        status: 'fail',
        message: 'Please verify your email address',
        redirectTo: 'verify-email',
        data: {
          user: {
            id: user._id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            phoneNumber: user.phoneNumber,
            emailVerified: user.emailVerified,
            phoneVerified: user.phoneVerified
          },
          requiresEmailVerification: true
        }
      });
    }

    // 5. Vérification téléphone
    if (!user.phoneVerified) {
      const { signToken } = require('../middleware/auth');
      const phoneVerificationToken = signToken(user._id);

      // Envoi du SMS en arrière-plan
      (async () => {
        try {
          const code = generateDigitCode();
          user.PhoneNumberVerificationCode = code;
          user.verificationCodeExpires = Date.now() + 10 * 60 * 1000;
          await user.save();
          await sendPhoneVerificationSMS(user.phoneNumber, code, user.firstName);
          logger.info(`📱 SMS sent to ${user.phoneNumber}`);
        } catch (err) {
          logger.error('Error sending phone verification SMS:', err);
        }
      })();

      return res.status(403).json({
        status: 'fail',
        message: 'Please verify your phone number',
        redirectTo: 'verify-phone',
        token: phoneVerificationToken,
        data: {
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          requiresPhoneVerification: true
        }
      });
    }

    // 6. Chargement profil + workspaces
    const [userProfile, workspaces] = await Promise.all([
      UserProfile.findOne({ userId: user._id }),
      WorkspaceMember.findUserMemberships(user._id)
    ]);

    // 7. Vérification complétion profil
    const profileCompleted =
      user.profileCompleted === true ||
      (userProfile && (userProfile.profileCompleted || userProfile.isCompleted)) ||
      user.profilingStatus === 'completed';

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE || '7d'
    });
    const refreshToken = jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d'
    });

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    };

    res.cookie('jwt', token, { ...cookieOptions, expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) });
    res.cookie('refreshToken', refreshToken, {
      ...cookieOptions,
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });

    if (!profileCompleted) {
      return res.status(200).json({
        status: 'success',
        message: 'Login successful - profile incomplete',
        token,
        refreshToken,
        redirectTo: 'profiling',
        data: {
          user: {
            id: user._id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            phoneNumber: user.phoneNumber,
            emailVerified: user.emailVerified,
            phoneVerified: user.phoneVerified,
            profilingStatus: user.profilingStatus,
            company: user.company
          },
          profile: userProfile,
          requiresProfileCompletion: true
        }
      });
    }

    // 8. Succès final
    logger.info(`✅ User logged in successfully: ${user.email}`);
    return res.status(200).json({
      status: 'success',
      message: 'Login successful',
      token,
      refreshToken,
      redirectTo: 'otp-verification',
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          emailVerified: user.emailVerified,
          phoneVerified: user.phoneVerified,
          profilingStatus: user.profilingStatus,
          company: user.company
        },
        profile: userProfile,
        workspaces,
        requiresProfileCompletion: false
      }
    });
  } catch (error) {
    logger.error('Login error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Login failed. Please try again.'
    });
  }
});


// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
router.post('/logout', (req, res) => {
  res.cookie('jwt', 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });
  res.cookie('refreshToken', 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });
  
  res.status(200).json({
    status: 'success',
    message: 'Logged out successfully'
  });
});

// @desc    Verify email with code (duplicate route - removing)
// @route   POST /api/auth/verify-email
// @access  Public
// NOTE: This is a duplicate route - the main verification is above
/*
router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({
        status: 'fail',
        message: 'Email and verification code are required'
      });
    }

    // Find user by email
    const user = await User.findByEmail(email);
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    // Verify the code using the verification service
    const verificationResult = await emailVerificationService.verifyCode(user._id, code);

    if (!verificationResult.success) {
      return res.status(400).json({
        status: 'fail',
        message: verificationResult.message,
        data: {
          attemptsRemaining: verificationResult.attemptsRemaining,
          canResend: verificationResult.canResend
        }
      });
    }

    logger.info(`Email verified for user: ${user.email}`);

    // Issue JWT token after successful email verification
    const { createSendToken } = require('../middleware/auth');
    createSendToken(user, 200, res, 'Email verified successfully! You are now logged in.');

  } catch (error) {
    logger.error('Email verification error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Email verification failed'
    });
  }
});
*/

// Duplicate endpoint removed - using the public one above

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
router.post('/forgot-password', passwordResetLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findByEmail(email);

    if (!user) {
      // Don't reveal if user exists or not
      return res.status(200).json({
        status: 'success',
        message: 'If an account with that email exists, a password reset link has been sent.'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save({ validateBeforeSave: false });

    // Send reset email
    try {
      const resetURL = `${req.protocol}://${req.get('host')}/api/auth/reset-password/${resetToken}`;
      await sendEmail({
        email: user.email,
        subject: 'SamurAI Dojo - Password Reset',
        message: `Reset your password by clicking: ${resetURL} (valid for 10 minutes)`
      });

      logger.info(`Password reset requested for: ${user.email}`);
    } catch (error) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save({ validateBeforeSave: false });
      
      logger.error('Error sending password reset email:', error);
      return res.status(500).json({
        status: 'error',
        message: 'Failed to send password reset email'
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'If an account with that email exists, a password reset link has been sent.'
    });

  } catch (error) {
    logger.error('Forgot password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Password reset request failed'
    });
  }
});

// Third duplicate endpoint removed - using the first one with rate limiting

// @desc    Reset password
// @route   PATCH /api/auth/reset-password/:token
// @access  Public
router.patch('/reset-password/:token', async (req, res) => {
  try {
    const { password, confirmPassword } = req.body;

    if (!password || !confirmPassword) {
      return res.status(400).json({
        status: 'fail',
        message: 'Password and confirm password are required'
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        status: 'fail',
        message: 'Passwords do not match'
      });
    }

    // Validate password strength
    if (password.length < 8 || 
        !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/.test(password)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character'
      });
    }

    // Hash the token
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        status: 'fail',
        message: 'Token is invalid or has expired'
      });
    }

    // Update password
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.loginAttempts = undefined;
    user.lockUntil = undefined;
    await user.save();

    logger.info(`Password reset successful for: ${user.email}`);

    // Log user in automatically
    createSendToken(user, 200, res, 'Password reset successful');

  } catch (error) {
    logger.error('Reset password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Password reset failed'
    });
  }
});

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const [userProfile, workspaces] = await Promise.all([
      UserProfile.findOne({ userId: req.user._id }),
      WorkspaceMember.findUserMemberships(req.user._id)
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        user: req.user,
        profile: userProfile,
        workspaces: workspaces
      }
    });
  } catch (error) {
    logger.error('Get current user error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get user data'
    });
  }
});

// @desc    Update current user password
// @route   PATCH /api/auth/update-password
// @access  Private
router.patch('/update-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        status: 'fail',
        message: 'Current password, new password, and confirm password are required'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        status: 'fail',
        message: 'New passwords do not match'
      });
    }

    // Get user with password
    const user = await User.findById(req.user._id).select('+password');

    // Check current password
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({
        status: 'fail',
        message: 'Current password is incorrect'
      });
    }

    // Validate new password
    if (newPassword.length < 8 || 
        !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/.test(newPassword)) {
      return res.status(400).json({
        status: 'fail',
        message: 'New password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character'
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    logger.info(`Password updated for user: ${user.email}`);

    createSendToken(user, 200, res, 'Password updated successfully');

  } catch (error) {
    logger.error('Update password error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Password update failed'
    });
  }
});

function generateDigitCode() {

  const code = Math.floor(100000 + Math.random() * 900000);
  return code.toString();
}


router.post("/send-sms", protect, async (req, res) => {
  try {
    const { phoneNumber, username, customMessage } = req.body;

    if (!phoneNumber || !username) {
      return res.status(400).json({
        success: false,
        message: "Missing parameters: 'phoneNumber' and 'username' are required."
      });
    }


    // Use authenticated user instead of looking up by phone
    const user = req.user;
    
    const code = generateDigitCode();

    console.log('🔍 SMS Generation Debug:');
    console.log('📧 User email:', user.email);
    console.log('📱 Generated code:', code, 'Type:', typeof code);
    console.log('📞 Phone number:', phoneNumber);
    console.log('👤 Username:', username);

    user.PhoneNumberVerificationCode = code;
    user.verificationCodeExpires = Date.now() + 10 * 60 * 1000; 
    
    try {
      await user.save();
      console.log('✅ User saved successfully');
    } catch (saveError) {
      console.error('❌ Error saving user:', saveError);
      throw saveError;
    }

    // Re-fetch user to confirm save
    const savedUser = await User.findById(user._id);
    console.log('💾 Code stored in DB:', savedUser.PhoneNumberVerificationCode, 'Type:', typeof savedUser.PhoneNumberVerificationCode);
    console.log('⏰ Expiry stored in DB:', savedUser.verificationCodeExpires);

    // Send SMS to actual phone number
    await sendPhoneVerificationSMS(phoneNumber, code, username);
    
    console.log(`📱 SMS sent to ${phoneNumber} (${username}) with code: ${code}`);

    return res.status(200).json({
      success: true,
      message: "Verification code sent successfully!",
      data: {
        smsDetails: {
          phoneNumber: phoneNumber,
          codeSent: true,
          expiresIn: 600 // 10 minutes
        }
      }
    });

  } catch (error) {
    console.error("API /send-sms error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to send the SMS",
      error: error.message
    });
  }
});
router.post("/resend-verification-sms", protect, async (req, res) => {
  try {
    const { phoneNumber, username, customMessage } = req.body;

    if (!phoneNumber || !username) {
      return res.status(400).json({
        success: false,
        message: "Missing parameters: 'phoneNumber' and 'username' are required."
      });
    }

    // Use authenticated user instead of looking up by phone
    const user = req.user;

    const code = generateDigitCode();
    user.PhoneNumberVerificationCode = code;
    user.verificationCodeExpires = Date.now() + 10 * 60 * 1000;
    await user.save();

    // Send SMS to actual phone number
    await sendPhoneVerificationSMS(phoneNumber, code, username);
    
    console.log(`📱 SMS resent to ${phoneNumber} (${username})`);

    return res.status(200).json({
      success: true,
      message: "Verification code resent successfully!"
    });

  } catch (error) {
    console.error("API /resend-verification-sms error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to resend the SMS",
      error: error.message
    });
  }
});

router.post("/verify-sms", protect, async (req, res) => {
  try {
    const {code } = req.body;

    if ( !code) {
      return res.status(400).json({
        success: false,
        message: "Missing parameters: 'phoneNumber' and 'code' are required."
      });
    }

    const user = req.user;
    
    console.log('🔍 SMS Verification Debug:');
    console.log('📧 User email:', user.email);
    console.log('📱 Input code:', code, 'Type:', typeof code);
    console.log('💾 Stored code:', user.PhoneNumberVerificationCode, 'Type:', typeof user.PhoneNumberVerificationCode);
    console.log('⏰ Code expiry:', user.verificationCodeExpires, 'Current time:', Date.now());
    console.log('🔄 Comparison result:', user.PhoneNumberVerificationCode === code);
    
    // Re-fetch user with verification code to ensure we have latest data
    const freshUser = await User.findById(user._id).select('+PhoneNumberVerificationCode');
    console.log('🔄 Fresh user data - Code:', freshUser.PhoneNumberVerificationCode, 'Type:', typeof freshUser.PhoneNumberVerificationCode);
    console.log('🔄 Fresh user data - Expiry:', freshUser.verificationCodeExpires);
    
    // Check if the code matches (convert both to strings for comparison)
    if (String(freshUser.PhoneNumberVerificationCode) !== String(code)) {
      console.log('❌ Code mismatch - Expected:', freshUser.PhoneNumberVerificationCode, 'Received:', code);
      return res.status(404).json({
        success: false,
        message: "Invalid verification code."
      });
    }

    // Check if code has expired
    if (Date.now() > user.verificationCodeExpires) {
      return res.status(400).json({
        success: false,
        message: "Verification code has expired."
      });
    }

    user.phoneVerified = true;
    user.PhoneNumberVerificationCode = undefined; 
    user.verificationCodeExpires = undefined;
    
    await user.save();

    logger.info(`Phone verification successful for: ${user.email}`);

    // Generate new JWT token after phone verification
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE_TIME || '90d'
    });

    const refreshToken = jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRE_TIME || '30d'
    });

    const cookieOptions = {
      expires: new Date(
        Date.now() + (process.env.JWT_COOKIE_EXPIRES_IN || 90) * 24 * 60 * 60 * 1000
      ),
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production'
    };

    res.cookie('jwt', token, cookieOptions);
    res.cookie('refreshToken', refreshToken, cookieOptions);

    return res.status(200).json({
      success: true,
      message: 'Phone number verified successfully!',
      token,
      refreshToken,
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          emailVerified: user.emailVerified,
          phoneVerified: user.phoneVerified
        },
        requiresProfileCompletion: true,
        redirectTo: '/profiling'
      }
    });

  } catch (error) {
    console.error("API /verify-sms error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to verify the phone number",
      error: error.message
    });
  }
});

// Complete user profile endpoint
router.post('/user/complete-profile', protect, async (req, res) => {
  try {
    const {
      jobTitle,
      companyName,
      industry,
      location,
      selectedAreasOfFocus,
      selectedStandards,
      securityContext,
      profileCompleted
    } = req.body;

    // Update user with complete profile
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          'profile.jobTitle': jobTitle,
          'profile.companyName': companyName,
          'profile.industry': industry,
          'profile.location': location,
          'profile.selectedAreasOfFocus': selectedAreasOfFocus,
          'profile.selectedStandards': selectedStandards,
          'profile.securityContext': securityContext,
          'profile.profileCompleted': profileCompleted,
          'profile.completedAt': new Date(),
          profilingStatus: 'completed',
          profileCompleted: true
        }
      },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      status: 'success',
      message: 'Profile completed successfully',
      data: {
        user: updatedUser
      }
    });

  } catch (error) {
    console.error('Error completing profile:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to complete profile'
    });
  }
});

// Send login SMS verification code
router.post('/send-login-sms', async (req, res) => {
  try {
    const { phoneNumber, email } = req.body;
    console.log("hello from ",phoneNumber,email);
console.log("code and email",phoneNumber,email);
    if (!phoneNumber || !email) {
      return res.status(400).json({
        success: false,
        message: 'Phone number and email are required'
      });
    }

    const user = await User.findOne({ phoneNumber: phoneNumber });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Generate verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    console.log("verification code generated:", verificationCode);
    
    const updatedUser = await User.findOneAndUpdate(
      { _id: user._id },
      {
        $set: {
          PhoneNumberVerificationCode: verificationCode,
          phoneVerificationExpires: expiresAt
        }
      },
      { new: true }
    );
    
    if (!updatedUser) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update user with verification code'
      });
    }
    
    console.log("✅ SMS OTP saved to DB :", verificationCode, "for user:", user.email);
    
    // Envoi SMS
    await sendOTPSMS(phoneNumber, verificationCode, user.firstName || 'User');

    console.log('📱 Login SMS sent to:', phoneNumber);

    return res.json({
      success: true,
      message: 'SMS verification code sent successfully'
    });
  } catch (error) {
    console.error('❌ Send login SMS error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send SMS verification code'
    });
  }
});


// Send login email verification code
router.post('/send-login-email', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if already verified
   

    // Check rate limiting - prevent resend within 1 minute
    const lastResendTime = user.verificationCodeSentAt;
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60 * 1000);

    if (lastResendTime && lastResendTime > oneMinuteAgo) {
      const remainingTime = Math.ceil((60 - (now - lastResendTime) / 1000));
      return res.status(429).json({
        success: false,
        message: `Please wait ${remainingTime} seconds before requesting another code`,
        remainingTime
      });
    }

    // Generate OTP code for login
    const verificationCode = crypto.randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Update user with OTP code
    const updatedUser = await User.findByIdAndUpdate(
      { _id: user._id },
      {
        $set: {
          emailVerificationCode: verificationCode,
          emailVerificationExpires: expiresAt,
          verificationCodeSentAt: new Date()
        }
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update user with verification code'
      });
    }

    // Send OTP email using new template
    await emailVerificationService.sendOTPLoginEmail(
      user.email, 
      verificationCode, 
      user.firstName || 'User'
    );

    logger.info(`Verification code resent to: ${email}`);

    return res.status(200).json({
      success: true,
      message: 'Verification code sent successfully',
      data: {
        email: user.email,
        codeExpiresIn: '10 minutes'
      }
    });

  } catch (error) {
    logger.error('Resend verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to resend verification code. Please try again.'
    });
  }
});


// Verify login SMS code
router.post('/verify-login-sms', authLimiter, async (req, res) => {
  try {
    const { code, email, phoneNumber } = req.body;

    if (!code || !email) {
      return res.status(400).json({
        success: false,
        message: 'Verification code and email are required'
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Re-fetch user to get the stored verification code
    const freshUser = await User.findById(user._id).select('+phoneVerificationCode +phoneVerificationExpires');
    
    console.log('🔍 OTP SMS Verification Debug:');
    console.log('📧 User email:', user.email);
    console.log('📱 Input code:', code, 'Type:', typeof code);
    console.log('💾 Stored code:', freshUser.phoneVerificationCode, 'Type:', typeof freshUser.phoneVerificationCode);
    console.log('🔄 Direct comparison:', freshUser.phoneVerificationCode === code);
    console.log('🔄 String comparison:', String(freshUser.phoneVerificationCode) === String(code));
    
    if (String(freshUser.phoneVerificationCode) !== String(code)) {
      console.log('❌ OTP Code mismatch - Expected:', freshUser.phoneVerificationCode, 'Received:', code);
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code'
      });
    }

    if (freshUser.phoneVerificationExpires < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired'
      });
    }

    // Clear verification code using updateOne to avoid full model validation
    await User.updateOne(
      { _id: user._id },
      {
        $unset: {
          phoneVerificationCode: 1,
          phoneVerificationExpires: 1
        },
        $set: {
          phoneVerified: true
        }
      }
    );

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id,
        email: user.email,
        verified: true
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    console.log('✅ SMS login verification successful:', { email: email.replace(/(.{2}).*@/, '$1****@') });

    res.json({
      success: true,
      message: 'Login verification successful',
      token,
      redirectTo: '/dashboard',
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          verified: true
        }
      }
    });

  } catch (error) {
    console.error('❌ Verify login SMS error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify SMS code'
    });
  }
});

// Verify login email code
router.post('/verify-login-email', authLimiter, async (req, res) => {
  try {
    const { code, email } = req.body;
console.log("code et email ",code,email);
    if (!code || !email) {
      return res.status(400).json({
        success: false,
        message: 'Verification code and email are required'
      });
    }

    // Find user by email
    const user = await User.findOne({ emailVerificationCode: code });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

  
    if (user.emailVerificationExpires < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired'
      });
    }

    // Clear verification code using updateOne to avoid full model validation
    await User.updateOne(
      { _id: user._id },
      {
        $unset: {
          emailVerificationCode: 1,
          emailVerificationExpires: 1
        },
        $set: {
          emailVerified: true
        }
      }
    );

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user._id,
        email: user.email,
        verified: true
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    console.log('✅ Email login verification successful:', { email: email.replace(/(.{2}).*@/, '$1****@') });

    res.json({
      success: true,
      message: 'Login verification successful',
      token,
      redirectTo: '/dashboard',
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          verified: true,
          legacyProfilingStatus: user.legacyProfilingStatus
        }
      }
    });

  } catch (error) {
    console.error('❌ Verify login email error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify email code'
    });
  }
});

router.post('/verify-otp-email', authLimiter, async (req, res) => {
  try {
    const { code, email } = req.body;
    console.log("code et email ", code, email);
    
    if (!code || !email) {
      return res.status(400).json({
        success: false,
        message: 'Verification code and email are required'
      });
    }

    // Find user by email AND verification code
    const user = await User.findOne({ 
      email: email.toLowerCase(),
      emailVerificationCode: code 
    });
    
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code'
      });
    }

    // Check if code is expired
    if (user.emailVerificationExpires && user.emailVerificationExpires < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired'
      });
    }

    // Clear verification code using updateOne to avoid validation issues
    await User.updateOne(
      { _id: user._id },
      {
        $unset: {
          emailVerificationCode: 1,
          emailVerificationExpires: 1
        },
        $set: {
          emailVerified: true
        }
      }
    );

    // Generate JWT tokens
    const token = jwt.sign(
      { 
        userId: user._id,
        email: user.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const refreshToken = jwt.sign(
      { 
        userId: user._id,
        email: user.email,
        type: 'refresh'
      },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    console.log('✅ Email login verification successful:', { email: email.replace(/(.{2}).*@/, '$1****@') });

    // Fetch user profile and workspaces
    const UserProfile = require('../models/UserProfile');
    const WorkspaceMember = require('../models/WorkspaceMember');
    
    const [userProfile, workspaces] = await Promise.all([
      UserProfile.findOne({ userId: user._id }),
      WorkspaceMember.findUserMemberships(user._id)
    ]);

    // Check if profile is complete
    const isProfileComplete = user.legacyProfilingStatus?.isComplete || 
                              user.profilingStatus === 'completed' || 
                              user.profileCompleted === true;
    const redirectTo = isProfileComplete ? '/dashboard' : '/profiling/professional-identity';

    res.json({
      success: true,
      message: 'Login verification successful',
      token,
      refreshToken,
      redirectTo,
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          emailVerified: user.emailVerified,
          phoneVerified: user.phoneVerified,
          verified: true,
          legacyProfilingStatus: user.legacyProfilingStatus,
          profilingStatus: user.profilingStatus,
          company: user.company
        },
        profile: userProfile,
        workspaces: workspaces || [],
        requiresProfileCompletion: !isProfileComplete
      }
    });

  } catch (error) {
    console.error('❌ Verify Email OTP error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to verify email code',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});
router.post('/verify-otp-sms', authLimiter, async (req, res) => {
  try {
    const { code, email, phoneNumber } = req.body;
    console.log("SMS verification - code:", code, "email:", email, "phone:", phoneNumber);

    if (!code || !email) {
      return res.status(400).json({
        success: false,
        message: 'Verification code and email are required'
      });
    }

    // Find user by email AND verification code
    const user = await User.findOne({ 
      email: email.toLowerCase(),
      PhoneNumberVerificationCode: String(code)
    });
    
    if (!user) {
      console.log('❌ No user found with email:', email, 'and code:', code);
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code'
      });
    }

    // Check if code is expired
    if (user.phoneVerificationExpires && user.phoneVerificationExpires < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification code has expired'
      });
    }

    // Clear verification code using updateOne to avoid validation issues
    await User.updateOne(
      { _id: user._id },
      {
        $unset: {
          PhoneNumberVerificationCode: 1,
          phoneVerificationExpires: 1
        },
        $set: {
          phoneVerified: true
        }
      }
    );

    // Generate JWT tokens
    const token = jwt.sign(
      { 
        userId: user._id,
        email: user.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const refreshToken = jwt.sign(
      { 
        userId: user._id,
        email: user.email,
        type: 'refresh'
      },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    console.log('✅ SMS login verification successful:', { email: email.replace(/(.{2}).*@/, '$1****@') });

    // Fetch user profile and workspaces
    const UserProfile = require('../models/UserProfile');
    const WorkspaceMember = require('../models/WorkspaceMember');
    
    const [userProfile, workspaces] = await Promise.all([
      UserProfile.findOne({ userId: user._id }),
      WorkspaceMember.findUserMemberships(user._id)
    ]);

    // Check if profile is complete
    const isProfileComplete = user.legacyProfilingStatus?.isComplete || 
                              user.profilingStatus === 'completed' || 
                              user.profileCompleted === true;
    const redirectTo = isProfileComplete ? '/dashboard' : '/profiling/professional-identity';

    res.json({
      success: true,
      message: 'Login verification successful',
      token,
      refreshToken,
      redirectTo,
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber,
          emailVerified: user.emailVerified,
          phoneVerified: user.phoneVerified,
          verified: true,
          legacyProfilingStatus: user.legacyProfilingStatus,
          profilingStatus: user.profilingStatus,
          company: user.company
        },
        profile: userProfile,
        workspaces: workspaces || [],
        requiresProfileCompletion: !isProfileComplete
      }
    });

  } catch (error) {
    console.error('❌ Verify SMS OTP error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to verify SMS code',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});


/**
 * @route   POST /api/auth/register-with-invite
 * @desc    Register new user with invitation token
 * @access  Public
 */
router.post('/register-with-invite', authLimiter, async (req, res) => {
  try {
    const { inviteToken, password, firstName, lastName, phoneNumber } = req.body;

    // Validate required fields
    if (!inviteToken) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invitation token is required'
      });
    }

    if (!password || !firstName || !lastName) {
      return res.status(400).json({
        status: 'fail',
        message: 'Password, first name, and last name are required'
      });
    }

    // Validate password strength
    if (password.length < 8) {
      return res.status(400).json({
        status: 'fail',
        message: 'Password must be at least 8 characters long'
      });
    }

    // Find invitation by token
    const invitation = await WorkspaceInvitation.findByToken(inviteToken);

    if (!invitation) {
      return res.status(404).json({
        status: 'fail',
        message: 'Invalid or expired invitation'
      });
    }

    // Check if user with this email already exists
    const existingUser = await User.findByEmail(invitation.email);
    if (existingUser) {
      return res.status(409).json({
        status: 'fail',
        message: 'User with this email already exists. Please login instead.',
        redirect: '/login'
      });
    }

    // Extract email domain
    const emailDomain = invitation.email.split('@')[1];

    logger.info(`📧 Creating user from invitation: ${invitation.email}`);

    // Create new user
    const user = await User.create({
      email: invitation.email,
      password,
      firstName,
      lastName,
      phoneNumber: phoneNumber || null,
      emailDomain,
      emailVerified: false, // Will be verified later
      phoneVerified: false,
      accountStatus: 'active',
      onboardingCompleted: false
    });

    logger.info(`✅ User created: ${user.email}`);

    // Create user profile
    const userProfile = await UserProfile.create({
      userId: user._id,
      firstName,
      lastName,
      email: invitation.email,
      phone: phoneNumber || null
    });

    // Add user to workspace
    const workspaceMember = new WorkspaceMember({
      workspaceId: invitation.workspaceId,
      userId: user._id,
      role: invitation.role,
      invitedBy: invitation.invitedBy,
      status: 'active',
      joinedAt: new Date()
    });
    await workspaceMember.save();

    // Mark invitation as accepted
    await invitation.accept(user._id);

    // Update workspace member count
    const workspace = await Workspace.findById(invitation.workspaceId);
    if (workspace) {
      await workspace.updateMemberCount();
    }

    logger.info(`✅ User ${user.email} added to workspace ${workspace?.name || invitation.workspaceId}`);

    // Generate JWT token
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });

    res.status(201).json({
      status: 'success',
      message: 'Account created successfully! You have been added to the workspace.',
      data: {
        user: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          emailDomain: user.emailDomain,
          emailVerified: user.emailVerified,
          phoneVerified: user.phoneVerified
        },
        workspace: {
          id: workspace?._id,
          name: workspace?.name,
          role: invitation.role
        },
        token,
        profile: userProfile
      }
    });

  } catch (error) {
    logger.error('Register with invite error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create account',
      error: error.message
    });
  }
});

module.exports = router;

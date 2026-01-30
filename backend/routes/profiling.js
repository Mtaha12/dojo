const express = require('express');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const companyDetectionService = require('../services/companyDetectionService');
const aiSuggestionService = require('../services/aiSuggestionService');
const logger = require('../utils/logger');

const router = express.Router();

// Rate limiting for profiling endpoints
const profilingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Allow more requests for profiling
  message: {
    error: 'Too many profiling requests, please try again later.'
  }
});

// Validation middleware for profiling steps
const professionalIdentityValidation = [
  body('role').optional().isString().isLength({ min: 1, max: 100 }).trim(),
  body('customRole').optional().isString().isLength({ min: 1, max: 100 }).trim(),
  body('companyName').optional().isString().isLength({ min: 1, max: 200 }).trim(),
  body('organizationSize').optional().isIn(['1-10', '11-50', '51-200', '201-1000', '1000+']),
  body('department').optional().isString().isLength({ min: 1, max: 100 }).trim(),
  body('seniority').optional().isIn(['Junior', 'Mid-level', 'Senior', 'Lead', 'Manager', 'Director', 'VP', 'C-level']),
  body('experience').optional().isInt({ min: 0, max: 50 }),
  body('responsibilities').optional().isArray().custom((arr) => {
    return arr.every(item => typeof item === 'string' && item.length <= 100);
  }),
  body('skills').optional().isArray().custom((arr) => {
    return arr.every(item => typeof item === 'string' && item.length <= 50);
  })
];

const industryLocationValidation = [
  body('industry').optional().isString().isLength({ min: 1, max: 100 }).trim(),
  body('region').optional().isString().isLength({ min: 1, max: 100 }).trim(),
  body('country').optional().isString().isLength({ min: 1, max: 100 }).trim(),
  body('complianceRequirements').optional().isArray().custom((arr) => {
    return arr.every(item => typeof item === 'string' && item.length <= 100);
  }),
  body('regulatoryFrameworks').optional().isArray().custom((arr) => {
    return arr.every(item => typeof item === 'string' && item.length <= 100);
  })
];

const securityContextValidation = [
  body('maturityLevel').optional().isIn(['Basic', 'Developing', 'Defined', 'Managed', 'Optimizing']),
  body('primarySecurityFocus').optional().isString().isLength({ min: 1, max: 100 }).trim(),
  body('biggestSecurityChallenge').optional().isString().isLength({ min: 1, max: 200 }).trim(),
  body('currentSecurityTools').optional().isArray().custom((arr) => {
    return arr.every(item => typeof item === 'string' && item.length <= 100);
  }),
  body('securityBudget').optional().isIn(['< $10k', '$10k - $50k', '$50k - $100k', '$100k - $500k', '$500k+']),
  body('riskTolerance').optional().isIn(['Low', 'Medium', 'High'])
];

// @desc    Get current profiling status and AI suggestions
// @route   GET /api/profiling/status
// @access  Private
router.get('/status', protect, profilingLimiter, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('profilingStatus company email firstName lastName emailVerified phoneVerified professionalProfile industryProfile securityProfile');
    
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    // Generate fresh AI suggestions if company data exists
    let aiSuggestions = user.profilingStatus.aiSuggestions;
    if (user.company && user.company.name) {
      try {
        aiSuggestions = await companyDetectionService.generateAISuggestions(user.company);
      } catch (error) {
        logger.warn('Failed to generate fresh AI suggestions:', error);
      }
    }

    // Include user data if profile is complete
    const responseData = {
      profilingStatus: {
        ...user.profilingStatus,
        aiSuggestions
      },
      company: user.company
    };

    // Add user data if profiling is complete
    if (user.profilingStatus.isComplete) {
      responseData.user = {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        profileCompleted: user.profilingStatus.isComplete
      };
      
      responseData.profile = {
        professionalProfile: user.professionalProfile,
        industryProfile: user.industryProfile,
        securityProfile: user.securityProfile
      };
    }

    res.status(200).json({
      status: 'success',
      data: responseData
    });

  } catch (error) {
    logger.error('Get profiling status error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve profiling status'
    });
  }
});

// @desc    Test authentication endpoint
// @route   GET /api/profiling/test-auth
// @access  Private
router.get('/test-auth', protect, async (req, res) => {
  res.json({
    status: 'success',
    message: 'Authentication working',
    user: {
      id: req.user._id,
      email: req.user.email,
      firstName: req.user.firstName
    }
  });
});

// @desc    Get AI-powered Areas of Focus suggestions  
// @route   POST /api/profiling/areas-of-focus
// @access  Private
router.post('/areas-of-focus', protect, profilingLimiter, async (req, res) => {
  try {
    const { userProfile, companyData } = req.body;
    
    // Use authenticated user's data dynamically
    const authenticatedUser = req.user;
    const userEmail = authenticatedUser.email;
    const userDomain = userEmail.split('@')[1];
    
    console.log(`🎯 Areas of Focus for authenticated user: ${userEmail} (domain: ${userDomain})`);
    
    // Override profile data with authenticated user info
    const dynamicUserProfile = {
      ...userProfile,
      email: userEmail,
      jobTitle: userProfile?.jobTitle || authenticatedUser.professionalProfile?.role || 'Security Professional'
    };
    
    // Override company data with authenticated user's company or detect from email
    let dynamicCompanyData = companyData;
    if (authenticatedUser.company) {
      dynamicCompanyData = {
        ...companyData,
        ...authenticatedUser.company,
        domain: userDomain
      };
      console.log(`✅ Using authenticated user's company data:`, dynamicCompanyData);
    } else {
      // Detect company from user's email
      console.log(`🔍 Detecting company from email: ${userEmail}`);
      const companyDetection = await companyDetectionService.detectCompanyFromEmail(userEmail);
      if (companyDetection.success) {
        dynamicCompanyData = {
          ...companyData,
          ...companyDetection.company,
          domain: userDomain
        };
        console.log(`✅ Detected company data:`, dynamicCompanyData);
      }
    }
    
    // Get AI-powered Areas of Focus suggestions with dynamic data
    const result = await aiSuggestionService.generateAreasOfFocus(dynamicUserProfile, dynamicCompanyData);

    if (!result.success) {
      return res.status(200).json({
        status: 'success',
        message: 'Using fallback suggestions',
        data: {
          ...result.data,
          authenticatedUser: {
            email: userEmail,
            domain: userDomain
          },
          usedCompanyData: dynamicCompanyData
        }
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        ...result.data,
        authenticatedUser: {
          email: userEmail,
          domain: userDomain
        },
        usedCompanyData: dynamicCompanyData
      }
    });

  } catch (error) {
    console.error('Areas of focus generation error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate areas of focus suggestions',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Get AI-powered comprehensive profiling suggestions
// @route   POST /api/profiling/job-suggestions
// @access  Private
router.post('/job-suggestions', protect, profilingLimiter, async (req, res) => {
  try {
    // Extract domain from authenticated user's email (dynamic)
    const userEmail = req.user.email;
    const domain = userEmail.split('@')[1];
    
    console.log(`🤖 Job suggestions for authenticated user: ${userEmail} (domain: ${domain})`);
    
    if (!domain) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid user email - missing domain'
      });
    }

    // Get user's company data if available
    const user = await User.findById(req.user.id).select('company');
    const userIndustry = user?.company?.industry;
    
    // Get comprehensive AI-powered suggestions using the authenticated user's domain
    const result = await aiSuggestionService.generateComprehensiveProfileSuggestions(domain, { industry: userIndustry });
    
    console.log(`✅ Generated suggestions for domain: ${domain}, industry: ${userIndustry || 'auto-detect'}`);

    if (!result.success) {
      return res.status(500).json({
        status: 'error',
        message: 'Failed to generate profiling suggestions',
        data: {
          companyName: domain.split('.')[0].charAt(0).toUpperCase() + domain.split('.')[0].slice(1),
          industry: 'Technology',
          region: 'North America',
          country: 'United States',
          organizationSize: '51-200',
          jobTitles: [
            'Chief Information Security Officer (CISO)',
            'Healthcare Security Analyst',
            'IT Security Manager',
            'Network Security Engineer'
          ],
          confidence: 'low',
          domain,
          authenticatedUser: {
            email: userEmail,
            domain: domain
          }
        }
      });
    }

    res.status(200).json({
      status: 'success',
      data: {
        ...result.data,
        domain,
        authenticatedUser: {
          email: userEmail,
          domain: domain
        }
      }
    });

  } catch (error) {
    logger.error('Comprehensive profiling suggestions error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate profiling suggestions',
      data: {
        companyName: domain.split('.')[0].charAt(0).toUpperCase() + domain.split('.')[0].slice(1),
        industry: 'Technology',
        region: 'North America',
        country: 'United States',
        organizationSize: '51-200',
        jobTitles: [
          'Chief Information Security Officer (CISO)',
          'Healthcare Security Analyst',
          'IT Security Manager',
          'Network Security Engineer'
        ],
        confidence: 'low',
        domain,
        authenticatedUser: {
          email: userEmail,
          domain: domain
        }
      }
    });
  }
});

// @desc    Update professional identity (Step 1)
// @route   PUT /api/profiling/professional-identity
// @access  Private
router.put('/professional-identity', protect, profilingLimiter, professionalIdentityValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'fail',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    const {
      role,
      customRole,
      companyName,
      organizationSize,
      department,
      seniority,
      experience,
      responsibilities,
      skills
    } = req.body;

    // Update professional profile
    user.professionalProfile = {
      ...user.professionalProfile,
      role,
      customRole,
      department,
      seniority,
      experience,
      responsibilities: responsibilities || user.professionalProfile.responsibilities,
      skills: skills || user.professionalProfile.skills
    };

    // Update company info if provided
    if (companyName || organizationSize) {
      user.company = {
        ...user.company,
        name: companyName || user.company?.name,
        size: organizationSize || user.company?.size
      };
    }

    // Update profiling status
    const completedSteps = new Set(user.profilingStatus.completedSteps);
    completedSteps.add(1);
    
    user.profilingStatus = {
      ...user.profilingStatus,
      currentStep: Math.max(user.profilingStatus.currentStep, 2),
      completedSteps: Array.from(completedSteps)
    };

    await user.save();

    logger.info(`Professional identity updated for user: ${user.email}`);

    res.status(200).json({
      status: 'success',
      message: 'Professional identity updated successfully',
      data: {
        professionalProfile: user.professionalProfile,
        company: user.company,
        profilingStatus: user.profilingStatus
      }
    });

  } catch (error) {
    logger.error('Professional identity update error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update professional identity'
    });
  }
});

// @desc    Update industry and location (Step 2)
// @route   PUT /api/profiling/industry-location
// @access  Private
router.put('/industry-location', protect, profilingLimiter, industryLocationValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'fail',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    const {
      industry,
      region,
      country,
      complianceRequirements,
      regulatoryFrameworks
    } = req.body;

    // Update industry profile
    user.industryProfile = {
      ...user.industryProfile,
      industry,
      region,
      country,
      complianceRequirements: complianceRequirements || user.industryProfile.complianceRequirements,
      regulatoryFrameworks: regulatoryFrameworks || user.industryProfile.regulatoryFrameworks
    };

    // Update company industry if provided
    if (industry) {
      user.company = {
        ...user.company,
        industry
      };
    }

    // Update profiling status
    const completedSteps = new Set(user.profilingStatus.completedSteps);
    completedSteps.add(2);
    
    user.profilingStatus = {
      ...user.profilingStatus,
      currentStep: Math.max(user.profilingStatus.currentStep, 3),
      completedSteps: Array.from(completedSteps)
    };

    // Generate updated AI suggestions based on industry
    if (user.company && industry) {
      try {
        const updatedSuggestions = await companyDetectionService.generateAISuggestions({
          ...user.company,
          industry
        });
        user.profilingStatus.aiSuggestions = updatedSuggestions;
      } catch (error) {
        logger.warn('Failed to update AI suggestions:', error);
      }
    }

    await user.save();

    logger.info(`Industry and location updated for user: ${user.email}`);

    res.status(200).json({
      status: 'success',
      message: 'Industry and location updated successfully',
      data: {
        industryProfile: user.industryProfile,
        company: user.company,
        profilingStatus: user.profilingStatus
      }
    });

  } catch (error) {
    logger.error('Industry location update error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update industry and location'
    });
  }
});

// @desc    Update security context (Step 3)
// @route   PUT /api/profiling/security-context
// @access  Private
router.put('/security-context', protect, profilingLimiter, securityContextValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        status: 'fail',
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    const {
      maturityLevel,
      primarySecurityFocus,
      biggestSecurityChallenge,
      currentSecurityTools,
      securityBudget,
      riskTolerance
    } = req.body;

    // Update security profile
    user.securityProfile = {
      ...user.securityProfile,
      maturityLevel,
      primarySecurityFocus,
      biggestSecurityChallenge,
      currentSecurityTools: currentSecurityTools || user.securityProfile.currentSecurityTools,
      securityBudget,
      riskTolerance
    };

    // Update profiling status - mark as complete
    const completedSteps = new Set(user.profilingStatus.completedSteps);
    completedSteps.add(3);
    
    user.profilingStatus = {
      ...user.profilingStatus,
      isComplete: true,
      currentStep: 3,
      completedSteps: Array.from(completedSteps),
      completedAt: new Date()
    };

    await user.save();

    logger.info(`Security context updated and profiling completed for user: ${user.email}`);

    // Return complete user data for auth store update
    const userData = {
      id: user._id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      profileCompleted: user.profilingStatus.isComplete,
      profilingStatus: user.profilingStatus,
      professionalProfile: user.professionalProfile,
      industryProfile: user.industryProfile,
      securityProfile: user.securityProfile
    };

    res.status(200).json({
      status: 'success',
      message: 'Security context updated and profiling completed successfully',
      data: {
        user: userData,
        profile: {
          professionalProfile: user.professionalProfile,
          industryProfile: user.industryProfile,
          securityProfile: user.securityProfile
        },
        profilingStatus: user.profilingStatus
      }
    });

  } catch (error) {
    logger.error('Security context update error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update security context'
    });
  }
});

// @desc    Get AI suggestions for specific step
// @route   GET /api/profiling/ai-suggestions/:step
// @access  Private
router.get('/ai-suggestions/:step', protect, profilingLimiter, async (req, res) => {
  try {
    const { step } = req.params;
    const stepNum = parseInt(step);

    if (![1, 2, 3].includes(stepNum)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Invalid step number. Must be 1, 2, or 3.'
      });
    }

    const user = await User.findById(req.user.id).select('company profilingStatus professionalProfile industryProfile');
    
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    let suggestions = {};

    // Generate step-specific AI suggestions
    if (user.company) {
      const fullSuggestions = await companyDetectionService.generateAISuggestions(user.company);
      
      switch (stepNum) {
        case 1:
          suggestions = {
            roleSuggestions: fullSuggestions.roleSuggestions || [],
            departmentSuggestions: fullSuggestions.departmentSuggestions || [],
            skillSuggestions: fullSuggestions.skillSuggestions || []
          };
          break;
        case 2:
          suggestions = {
            compliance: fullSuggestions.compliance || [],
            industryInsights: fullSuggestions.industryInsights || {}
          };
          break;
        case 3:
          suggestions = {
            securityTools: fullSuggestions.securityTools || [],
            securityChallenges: fullSuggestions.securityChallenges || [],
            maturityRecommendations: fullSuggestions.maturityRecommendations || []
          };
          break;
      }
    }

    res.status(200).json({
      status: 'success',
      data: {
        step: stepNum,
        suggestions,
        company: user.company
      }
    });

  } catch (error) {
    logger.error('AI suggestions error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to get AI suggestions'
    });
  }
});

// @desc    Reset profiling data
// @route   DELETE /api/profiling/reset
// @access  Private
router.delete('/reset', protect, profilingLimiter, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found'
      });
    }

    // Reset profiling data
    user.professionalProfile = {};
    user.industryProfile = {};
    user.securityProfile = {};
    user.profilingStatus = {
      isComplete: false,
      currentStep: 1,
      completedSteps: [],
      aiSuggestions: user.profilingStatus.aiSuggestions // Keep AI suggestions
    };

    await user.save();

    logger.info(`Profiling data reset for user: ${user.email}`);

    res.status(200).json({
      status: 'success',
      message: 'Profiling data reset successfully',
      data: {
        profilingStatus: user.profilingStatus
      }
    });

  } catch (error) {
    logger.error('Profiling reset error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to reset profiling data'
    });
  }
});

// AI-powered standards recommendations endpoint
router.post('/standards-recommendations', protect, async (req, res) => {
  try {
    const { userProfile, companyData, selectedAreas } = req.body;
    
    console.log('Generating standards recommendations for:', {
      user: req.user.email,
      company: companyData?.companyName,
      industry: companyData?.industry,
      selectedAreas: selectedAreas?.length || 0
    });

    // Get proper company detection from authenticated user's email (DYNAMIC)
    const companyDetectionService = require('../services/companyDetectionService');
    const authenticatedUserEmail = req.user.email;
    const authenticatedUserDomain = authenticatedUserEmail.split('@')[1];
    
    console.log('🎯 Standards for AUTHENTICATED USER:', authenticatedUserEmail, '(domain:', authenticatedUserDomain, ')');
    
    let detectedCompany = null;
    
    if (authenticatedUserEmail) {
      console.log('🔍 Detecting company for AUTHENTICATED email:', authenticatedUserEmail);
      const detection = await companyDetectionService.detectCompanyFromEmail(authenticatedUserEmail);
      console.log('✅ Company detection result for', authenticatedUserEmail, ':', detection);
      if (detection.success) {
        detectedCompany = detection.company;
        console.log('✅ Detected company data for', authenticatedUserEmail, ':', detectedCompany);
      }
    }

    // Use AUTHENTICATED USER's detected company data or fallback to provided data
    const effectiveCompanyData = detectedCompany || companyData || {};
    
    // Override with authenticated user's existing company data if available
    if (req.user.company) {
      Object.assign(effectiveCompanyData, req.user.company);
      console.log('✅ Merged with user company data:', effectiveCompanyData);
    }
    const industry = effectiveCompanyData.industry || companyData?.industry || 'Technology';
    const isEducation = industry.toLowerCase().includes('education');
    const isTunisia = effectiveCompanyData.country === 'Tunisia' || effectiveCompanyData.region === 'North Africa';

    // Generate industry and location-specific standards
    const recommendedStandards = [];
    const additionalStandards = [];

    if (isEducation) {
      recommendedStandards.push(
        {
          id: 'iso27001',
          name: 'ISO 27001',
          description: 'Information security management systems standard',
          category: 'security',
          recommended: true,
          priority: 'high'
        },
        {
          id: 'ferpa',
          name: 'FERPA Guidelines',
          description: 'Educational records privacy and security',
          category: 'privacy',
          recommended: true,
          priority: 'high'
        },
        {
          id: 'nist',
          name: 'NIST Cybersecurity Framework',
          description: 'Comprehensive cybersecurity framework',
          category: 'security',
          recommended: true,
          priority: 'medium'
        }
      );
    } else {
      // Default recommendations for other industries
      recommendedStandards.push(
        {
          id: 'nist',
          name: 'NIST Critical Infrastructure Framework',
          description: 'Cybersecurity framework for critical infrastructure',
          category: 'security',
          recommended: true,
          priority: 'high'
        },
        {
          id: 'iso27001',
          name: 'ISO 27001',
          description: 'Information security management systems',
          category: 'security',
          recommended: true,
          priority: 'high'
        }
      );
    }

    // Add regional standards for Tunisia/North Africa
    if (isTunisia) {
      additionalStandards.push(
        { id: 'tunisia_dpa', name: 'Tunisia Data Protection Act', category: 'privacy', applicable: true },
        { id: 'ansi', name: 'ANSI Cybersecurity Standards', category: 'security', applicable: true },
        { id: 'afrique_cyber', name: 'African Union Cybersecurity Standards', category: 'regional', applicable: true }
      );
    }

    // Add other applicable standards
    additionalStandards.push(
      { id: 'gdpr', name: 'GDPR (EU)', category: 'privacy', applicable: !isTunisia },
      { id: 'abit', name: 'ABIT Standards', category: 'technical', applicable: false },
      { id: 'acpr', name: 'ACPR Guidelines', category: 'regulatory', applicable: false },
      { id: 'apsc', name: 'APSC Guidelines', category: 'government', applicable: false },
      { id: 'anssi', name: 'ANSSI Framework', category: 'security', applicable: false },
      { id: 'bsg', name: 'BSG', category: 'banking', applicable: false },
      { id: 'ecb', name: 'ECB Guidelines', category: 'banking', applicable: false },
      { id: 'bis', name: 'BIS Standards', category: 'banking', applicable: false }
    );

    const standardsData = {
      recommendedStandards,
      additionalStandards,
      profileSummary: {
        company: effectiveCompanyData.shortName || effectiveCompanyData.name || companyData?.companyName || authenticatedUserDomain,
        role: userProfile?.jobTitle || req.user.professionalProfile?.role || 'Security Professional',
        industry: industry,
        location: `${effectiveCompanyData.region || companyData?.region || 'International'} • ${effectiveCompanyData.country || companyData?.country || 'Global'}`,
        authenticatedUser: {
          email: authenticatedUserEmail,
          domain: authenticatedUserDomain
        },
        protectionFocus: selectedAreas?.length ? `${selectedAreas.length} areas selected` : '0 areas selected',
        utilityFocus: '0 areas selected',
        standards: `${recommendedStandards.length} frameworks recommended`
      }
    };

    console.log('✅ Returning standards for authenticated user:', authenticatedUserEmail);
    
    res.json({
      status: 'success',
      data: {
        ...standardsData,
        authenticatedUser: {
          email: authenticatedUserEmail,
          domain: authenticatedUserDomain
        },
        detectedCompany: detectedCompany
      }
    });

  } catch (error) {
    console.error('Standards recommendations error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate standards recommendations',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;

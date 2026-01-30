const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const Workspace = require('../models/Workspace');
// WorkspaceMember will be loaded lazily to avoid circular dependency

// @desc    Check if user exists by email
// @route   GET /api/users/check-email
// @access  Private
router.get('/check-email', protect, async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({
        status: 'error',
        message: 'Email is required'
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    res.status(200).json({
      status: 'success',
      exists: !!user,
      message: user ? 'User exists' : 'User not found'
    });
  } catch (error) {
    console.error('Check email error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error checking email',
      exists: false
    });
  }
});

// @desc    Get current user profile
// @route   GET /api/user/profile
// @access  Private
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('profile');
    res.status(200).json({
      status: 'success',
      data: {
        user: user
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error fetching user profile'
    });
  }
});

// @desc    Update user profile
// @route   PUT /api/user/profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate('profile');

    res.status(200).json({
      status: 'success',
      data: {
        user: user
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error updating user profile'
    });
  }
});

// @desc    Upload profile picture
// @route   POST /api/user/profile-picture
// @access  Private
router.post('/profile-picture', protect, async (req, res) => {
  try {
    const { profilePicture } = req.body;

    if (!profilePicture) {
      return res.status(400).json({
        status: 'error',
        message: 'Profile picture data is required'
      });
    }

    // Update user with new profile picture
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { profilePicture } },
      { new: true, runValidators: true }
    ).populate('profile');

    console.log('✅ Profile picture updated for user:', user.email);

    res.status(200).json({
      status: 'success',
      message: 'Profile picture updated successfully',
      data: {
        user: user
      }
    });
  } catch (error) {
    console.error('Profile picture upload error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error uploading profile picture',
      error: error.message
    });
  }
});

// @desc    Complete user profile
// @route   POST /api/user/complete-profile
// @access  Private
router.post('/complete-profile', protect, async (req, res) => {
  try {
    console.log('🔧 Complete profile request body:', req.body);
    
    const {
      firstName,
      lastName,
      email,
      jobTitle,
      companyName,
      region,
      industry,
      country,
      organizationSize,
      selectedAreasOfFocus,
      areasOfFocus,
      selectedStandards,
      securityContext,
      profileCompleted,
      profilingStatus,
      profilePicture,
      // Legacy fields for compatibility
      company,
      companySize,
      securityRole,
      experience,
      certifications,
      interests
    } = req.body;

    console.log('📊 Organization size value:', organizationSize, typeof organizationSize);

    // Update or create user profile
    let profile = await UserProfile.findOne({ userId: req.user._id });
    
    const profileData = {
      firstName,
      lastName,
      email,
      jobTitle,
      companyName,
      region,
      industry,
      country,
      organizationSize,
      selectedAreasOfFocus: selectedAreasOfFocus || [],
      areasOfFocus: areasOfFocus || {},
      selectedStandards: selectedStandards || [],
      securityContext: securityContext || {},
      profileCompleted: true,
      profilingStatus: 'completed',
      isCompleted: true,
      completedAt: new Date(),
      profileCompleteness: 100
    };
    
    if (profile) {
      // Update existing profile
      profile = await UserProfile.findOneAndUpdate(
        { userId: req.user._id },
        { $set: profileData },
        { new: true, runValidators: true }
      );
    } else {
      // Create new profile
      profile = await UserProfile.create({
        userId: req.user._id,
        ...profileData
      });
    }

    // Extract and map profile data to user document fields
    const userUpdateData = {
      profile: profile._id,
      profileCompleted: true,
      profileCompletedAt: new Date(),
      profilingStatus: 'completed'
    };

    // Update profile picture if provided
    if (profilePicture) {
      userUpdateData.profilePicture = profilePicture;
    }

    // Map professional profile data
    if (jobTitle || organizationSize || req.body.seniority || req.body.responsibilities || req.body.skills) {
      userUpdateData.professionalProfile = {
        role: jobTitle,
        seniority: req.body.seniority || null,
        responsibilities: req.body.responsibilities || [],
        skills: req.body.skills || []
      };
    }

    // Map industry profile data  
    if (industry || region || country || req.body.complianceRequirements || req.body.regulatoryFrameworks) {
      userUpdateData.industryProfile = {
        industry: industry,
        region: region,
        country: country,
        complianceRequirements: req.body.complianceRequirements || [],
        regulatoryFrameworks: req.body.regulatoryFrameworks || []
      };
    }

    // Map security profile data
    if (securityContext || req.body.currentSecurityTools) {
      userUpdateData.securityProfile = {
        maturityLevel: securityContext?.securityMaturityLevel || null,
        primarySecurityFocus: securityContext?.primarySecurityFocus || null,
        biggestSecurityChallenge: securityContext?.biggestSecurityChallenge || null,
        currentSecurityTools: req.body.currentSecurityTools || []
      };
    }

    // Update company information
    if (companyName || organizationSize || industry) {
      userUpdateData.company = {
        ...req.user.company,
        name: companyName || req.user.company?.name,
        size: organizationSize || req.user.company?.size,
        industry: industry || req.user.company?.industry
      };
    }

    console.log('🔄 Updating user document with profile data:', userUpdateData);
    
    // Update user document with comprehensive profile data
    await User.findByIdAndUpdate(req.user._id, userUpdateData);

    // Fetch updated user with profile
    const updatedUser = await User.findById(req.user._id).populate('profile');

    // Lazy load WorkspaceMember to avoid circular dependency
    const WorkspaceMember = require('../models/WorkspaceMember');
    const WorkspaceInvitation = require('../models/WorkspaceInvitation');

    // Check if user has pending workspace invitations
    console.log('📨 Checking for pending workspace invitations...');
    const pendingInvitations = await WorkspaceInvitation.find({
      email: req.user.email.toLowerCase(),
      status: 'pending'
    });

    let defaultWorkspace = null;
    let joinedWorkspaces = [];

    if (pendingInvitations && pendingInvitations.length > 0) {
      console.log(`✉️ Found ${pendingInvitations.length} pending invitation(s)`);
      
      // Process each invitation
      for (const invitation of pendingInvitations) {
        try {
          // Check if workspace still exists
          const workspace = await Workspace.findById(invitation.workspaceId);
          if (!workspace) {
            console.log(`⚠️ Workspace ${invitation.workspaceId} no longer exists`);
            invitation.status = 'expired';
            await invitation.save();
            continue;
          }

          // Check if user is already a member
          const existingMember = await WorkspaceMember.findOne({
            workspaceId: invitation.workspaceId,
            userId: req.user._id
          });

          if (existingMember) {
            console.log(`ℹ️ User already member of workspace ${workspace.name}`);
            invitation.status = 'accepted';
            await invitation.save();
            continue;
          }

          // Add user as member to the invited workspace with default permissions
          const memberRole = invitation.role || 'member';
          const defaultPermissions = {
            admin: {
              canManageMembers: true,
              canManageSettings: true,
              canDelete: false,
              canCreateProjects: true,
              canEditContent: true
            },
            manager: {
              canManageMembers: true,
              canManageSettings: false,
              canDelete: false,
              canCreateProjects: true,
              canEditContent: true
            },
            member: {
              canManageMembers: false,
              canManageSettings: false,
              canDelete: false,
              canCreateProjects: true,
              canEditContent: true
            },
            viewer: {
              canManageMembers: false,
              canManageSettings: false,
              canDelete: false,
              canCreateProjects: false,
              canEditContent: false
            }
          };

          await WorkspaceMember.create({
            workspaceId: invitation.workspaceId,
            userId: req.user._id,
            role: memberRole,
            permissions: defaultPermissions[memberRole],
            invitedBy: invitation.invitedBy
          });

          // Update workspace member count
          await workspace.updateMemberCount();

          // Mark invitation as accepted
          invitation.status = 'accepted';
          invitation.acceptedAt = new Date();
          await invitation.save();

          joinedWorkspaces.push(workspace);
          
          // Use first invited workspace as default
          if (!defaultWorkspace) {
            defaultWorkspace = workspace;
          }

          console.log(`✅ Added user to workspace: ${workspace.name}`);
        } catch (inviteError) {
          console.error(`❌ Error processing invitation ${invitation._id}:`, inviteError);
        }
      }
    }

    // Create default workspace only if user has no invitations
    if (!defaultWorkspace) {
      console.log('🏢 No invitations found. Creating default workspace for user...');
      defaultWorkspace = await Workspace.findOne({
        createdBy: req.user._id,
        isDefault: true
      });

      if (!defaultWorkspace) {
      // Extract domain from user email
      const domain = req.user.email.split('@')[1];

      // Map focus areas
      const focusAreas = {
        security: selectedAreasOfFocus?.filter(area => 
          ['Financial Protection', 'Network Security', 'Identity & Access Management',
           'Data Protection', 'Cloud Security', 'Vulnerability Management',
           'Incident Response', 'Compliance Management', 'Threat Intelligence',
           'Security Awareness', 'Application Security', 'Zero Trust Architecture'].includes(area)
        ) || [],
        business: selectedAreasOfFocus?.filter(area =>
          ['Business Intelligence', 'Collaboration Tools', 'Project Management',
           'Customer Relationship Management'].includes(area)
        ) || []
      };

      // Map compliance standards from frontend format to backend enum format
      const complianceStandardsMap = {
        'hipaa': 'HIPAA',
        'pci-dss': 'PCI DSS',
        'pcidss': 'PCI DSS',
        'sox': 'SOX',
        'gdpr': 'GDPR',
        'ccpa': 'CCPA',
        'iso27001': 'ISO 27001',
        'iso-27001': 'ISO 27001',
        'iso 27001': 'ISO 27001',
        'nist': 'NIST Cybersecurity Framework',
        'nist-csf': 'NIST Cybersecurity Framework',
        'fedramp': 'FedRAMP',
        'fisma': 'FISMA',
        'cis': 'CIS Controls',
        'cis-controls': 'CIS Controls',
        'cobit': 'COBIT',
        'itil': 'ITIL',
        'cmmc': 'CMMC',
        'nerc-cip': 'NERC CIP',
        'ffiec': 'FFIEC',
        'glba': 'GLBA',
        'ferpa': 'FERPA',
        'coso': 'COSO'
      };

      // Map the selected standards to the correct enum values
      const mappedStandards = (selectedStandards || [])
        .map(standard => {
          const normalized = standard.toLowerCase().trim();
          return complianceStandardsMap[normalized] || standard;
        })
        .filter(standard => 
          ['HIPAA', 'PCI DSS', 'SOX', 'GDPR', 'CCPA', 'ISO 27001', 
           'NIST Cybersecurity Framework', 'FedRAMP', 'FISMA', 'CIS Controls', 
           'COBIT', 'ITIL', 'CMMC', 'NERC CIP', 'FFIEC', 'GLBA', 'FERPA', 'COSO'].includes(standard)
        );

      console.log('📋 Original standards:', selectedStandards);
      console.log('📋 Mapped standards:', mappedStandards);

      // Use "Default Workspace" as the name
      const workspaceName = 'Default Workspace';

      console.log('🏢 Workspace name:', workspaceName);

      // Create default workspace with full configuration
      defaultWorkspace = await Workspace.create({
        name: workspaceName,
        description: 'Default workspace for your organization',
        domain,
        industry,
        country,
        focusAreas,
        complianceStandards: mappedStandards,
        configuration: {
          resourceManagement: {
            storageLimit: 50,
            computeResources: 'Medium (4 vCPU, 8GB RAM)',
            maxLabDuration: 4,
            concurrentLabs: 3
          },
          security: {
            requireMFA: false,
            allowGuestAccess: false,
            sessionTimeout: 8,
            ipWhitelist: ''
          },
          integrations: {
            requireMFA: false
          }
        },
        createdBy: req.user._id,
        isDefault: true,
        type: 'personal'
      });

      // Add user as admin member
      await WorkspaceMember.create({
        workspaceId: defaultWorkspace._id,
        userId: req.user._id,
        role: 'admin',
        permissions: {
          canManageMembers: true,
          canManageSettings: true,
          canDelete: false, // Cannot delete default workspace
          canCreateProjects: true,
          canEditContent: true
        }
      });

      await defaultWorkspace.updateMemberCount();
      console.log('✅ Default workspace created successfully:', defaultWorkspace._id);
      }
    }

    // Generate authentication tokens (like sign-in)
    const jwt = require('jsonwebtoken');
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRE || '7d'
    });
    const refreshToken = jwt.sign({ id: req.user._id }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d'
    });

    // Set cookies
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

    // Fetch user workspaces (WorkspaceMember already loaded earlier)
    const workspaces = await WorkspaceMember.findUserMemberships(req.user._id);

    // Log final workspace setup
    console.log('📊 Workspace setup complete:', {
      defaultWorkspace: defaultWorkspace?.name,
      totalWorkspaces: workspaces?.length || 0,
      joinedFromInvitations: joinedWorkspaces.length,
      createdNew: defaultWorkspace && defaultWorkspace.createdBy.equals(req.user._id)
    });

    // Return complete authentication data (matching sign-in response)
    res.status(200).json({
      status: 'success',
      message: 'Profile completed successfully',
      token,
      refreshToken,
      redirectTo: 'dashboard',
      data: {
        user: {
          id: updatedUser._id,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          phoneNumber: updatedUser.phoneNumber,
          emailVerified: updatedUser.emailVerified,
          phoneVerified: updatedUser.phoneVerified,
          profileCompleted: updatedUser.profileCompleted,
          profilingStatus: updatedUser.profilingStatus,
          company: updatedUser.company,
          professionalProfile: updatedUser.professionalProfile,
          industryProfile: updatedUser.industryProfile,
          securityProfile: updatedUser.securityProfile
        },
        profile: profile,
        workspaces: workspaces,
        workspace: defaultWorkspace,
        requiresProfileCompletion: false
      }
    });

  } catch (error) {
    console.error('Complete profile error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error completing profile',
      error: error.message
    });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Workspace = require('../models/Workspace');
const WorkspaceMember = require('../models/WorkspaceMember');
const WorkspaceInvitation = require('../models/WorkspaceInvitation');
const User = require('../models/User');
const { sendExistingUserInviteEmail, sendNewUserInviteEmail } = require('../utils/email');
const logger = require('../utils/logger');

// @desc    Get user workspaces
// @route   GET /api/workspaces
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    // Find workspaces where user is creator or member
    const memberWorkspaces = await WorkspaceMember.find({
      userId: req.user._id,
      isActive: true
    }).populate('workspaceId');

    const workspaceIds = memberWorkspaces.map(member => member.workspaceId._id);
    
    const workspaces = await Workspace.find({
      $or: [
        { createdBy: req.user._id },
        { _id: { $in: workspaceIds } }
      ],
      isActive: true
    })
    .populate('createdBy', 'firstName lastName email')
    .sort({ isDefault: -1, createdAt: -1 });

    res.status(200).json({
      status: 'success',
      count: workspaces.length,
      data: workspaces
    });
  } catch (error) {
    console.error('Get workspaces error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch workspaces',
      error: error.message
    });
  }
});

// @desc    Get workspace by ID
// @route   GET /api/workspaces/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id)
      .populate('createdBy', 'firstName lastName email');

    if (!workspace) {
      return res.status(404).json({
        status: 'error',
        message: 'Workspace not found'
      });
    }

    // Check if user has access
    const isMember = await WorkspaceMember.findOne({
      workspaceId: workspace._id,
      userId: req.user._id,
      isActive: true
    });

    if (!workspace.createdBy.equals(req.user._id) && !isMember) {
      return res.status(403).json({
        status: 'error',
        message: 'Access denied'
      });
    }

    res.status(200).json({
      status: 'success',
      data: workspace
    });
  } catch (error) {
    console.error('Get workspace error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch workspace',
      error: error.message
    });
  }
});

// @desc    Create workspace
// @route   POST /api/workspaces
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const {
      name,
      description,
      industry,
      country,
      focusAreas,
      complianceStandards,
      configuration,
      teamMembers,
      isDefault
    } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        status: 'error',
        message: 'Workspace name is required'
      });
    }

    // Extract domain from user email
    const domain = req.user.email.split('@')[1];

    // Create workspace
    const workspace = await Workspace.create({
      name,
      description,
      domain,
      industry,
      country,
      focusAreas,
      complianceStandards,
      configuration,
      createdBy: req.user._id,
      isDefault: isDefault || false
    });

    logger.info(`✅ Workspace created: ${workspace.name} by ${req.user.email}`);

    // Add creator as admin member
    const creatorMember = new WorkspaceMember({
      workspaceId: workspace._id,
      userId: req.user._id,
      role: 'admin',
      isActive: true,
      status: 'active',
      joinedAt: new Date()
    });
    
    // Let the pre-save middleware set the permissions based on role
    await creatorMember.save();

    // Track invitation results
    const invitationResults = {
      inviting: [], // existing users who will be notified
      pending: [],  // new users who need to register
      failed: []
    };

    // Handle team members if provided
    if (teamMembers && Array.isArray(teamMembers)) {
      for (const member of teamMembers) {
        if (member.email && member.role) {
          try {
            // Check if user exists
            const invitedUser = await User.findOne({ email: member.email.toLowerCase() });
            
            if (invitedUser) {
              // User exists - add directly to workspace
              const newMember = new WorkspaceMember({
                workspaceId: workspace._id,
                userId: invitedUser._id,
                role: member.role,
                isActive: true,
                status: 'active',
                joinedAt: new Date(),
                invitedBy: req.user._id
              });
              
              // Let the pre-save middleware set the permissions based on role
              await newMember.save();

              // Create inviting invitation record for existing user
              const invitation = await WorkspaceInvitation.create({
                workspaceId: workspace._id,
                email: member.email.toLowerCase(),
                userId: invitedUser._id,
                invitedBy: req.user._id,
                role: member.role,
                status: 'inviting',
                inviteType: 'existing_user'
              });

              // Send notification email
              try {
                await sendExistingUserInviteEmail(
                  member.email.toLowerCase(),
                  workspace,
                  req.user,
                  null // no personal message
                );
                await invitation.markEmailSent();
                logger.info(`📧 Sent workspace notification to ${member.email}`);
              } catch (emailError) {
                logger.error(`Failed to send email to ${member.email}:`, emailError);
              }

              invitationResults.inviting = invitationResults.inviting || [];
              invitationResults.inviting.push(member.email);
              logger.info(`📧 Inviting existing user ${member.email} as ${member.role}`);

            } else {
              // User doesn't exist - create invitation
              const invitation = new WorkspaceInvitation({
                workspaceId: workspace._id,
                email: member.email.toLowerCase(),
                invitedBy: req.user._id,
                role: member.role,
                status: 'pending',
                inviteType: 'new_user'
              });

              // Generate invitation token
              invitation.generateInviteToken();
              await invitation.save();

              // Send invitation email
              try {
                await sendNewUserInviteEmail(
                  member.email.toLowerCase(),
                  workspace,
                  req.user,
                  invitation.inviteToken,
                  null // no personal message
                );
                await invitation.markEmailSent();
                logger.info(`📧 Sent invitation email to ${member.email}`);
              } catch (emailError) {
                logger.error(`Failed to send invitation to ${member.email}:`, emailError);
              }

              invitationResults.pending.push(member.email);
              logger.info(`⏳ Created pending invitation for ${member.email}`);
            }
          } catch (error) {
            logger.error(`Error processing member ${member.email}:`, error);
            invitationResults.failed.push(member.email);
          }
        }
      }
    }

    await workspace.updateMemberCount();

    res.status(201).json({
      status: 'success',
      message: 'Workspace created successfully',
      data: {
        workspace,
        invitations: {
          inviting: invitationResults.inviting,
          pending: invitationResults.pending,
          failed: invitationResults.failed,
          summary: {
            total: teamMembers?.length || 0,
            inviting: invitationResults.inviting.length,
            pending: invitationResults.pending.length,
            failed: invitationResults.failed.length
          }
        }
      }
    });
  } catch (error) {
    console.error('Create workspace error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create workspace',
      error: error.message
    });
  }
});

// @desc    Update workspace
// @route   PUT /api/workspaces/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id);

    if (!workspace) {
      return res.status(404).json({
        status: 'error',
        message: 'Workspace not found'
      });
    }

    // Check if user has permission to update
    const member = await WorkspaceMember.findOne({
      workspaceId: workspace._id,
      userId: req.user._id,
      isActive: true
    });

    if (!workspace.createdBy.equals(req.user._id) && 
        (!member || !member.permissions.canManageSettings)) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to update this workspace'
      });
    }

    // Track invitation results for new workspace members
    const invitationResults = {
      inviting: [], // existing users who will be notified
      pending: [],  // new users who need to register
      failed: []
    };

    // Update allowed fields
    const allowedUpdates = [
      'name', 'description', 'industry', 'country', 
      'focusAreas', 'complianceStandards', 'configuration', 'settings'
    ];

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        workspace[field] = req.body[field];
      }
    });

    await workspace.save();

    // Handle team member updates if provided
    if (req.body.teamMembers && Array.isArray(req.body.teamMembers)) {
      // Remove all non-creator members and their invitations
      await WorkspaceMember.deleteMany({
        workspaceId: workspace._id,
        userId: { $ne: req.user._id }
      });

      // Cancel existing invitations for this workspace (except accepted ones)
      await WorkspaceInvitation.updateMany(
        { 
          workspaceId: workspace._id,
          invitedBy: { $ne: req.user._id },
          status: { $in: ['pending', 'inviting', 'validated'] }
        },
        { status: 'cancelled' }
      );

      // Process each team member
      for (const member of req.body.teamMembers) {
        if (member.email && member.role) {
          try {
            // Skip if it's the creator
            if (member.email.toLowerCase() === req.user.email.toLowerCase()) {
              continue;
            }

            // Check if user exists
            const invitedUser = await User.findOne({ email: member.email.toLowerCase() });
            
            if (invitedUser) {
              // User exists - add directly to workspace
              const newMember = new WorkspaceMember({
                workspaceId: workspace._id,
                userId: invitedUser._id,
                role: member.role,
                isActive: true,
                status: 'active',
                joinedAt: new Date(),
                invitedBy: req.user._id
              });
              
              // Let the pre-save middleware set the permissions based on role
              await newMember.save();

              // Create inviting invitation record for existing user
              const invitation = await WorkspaceInvitation.create({
                workspaceId: workspace._id,
                email: member.email.toLowerCase(),
                userId: invitedUser._id,
                invitedBy: req.user._id,
                role: member.role,
                status: 'inviting',
                inviteType: 'existing_user'
              });

              // Send notification email
              try {
                await sendExistingUserInviteEmail(
                  member.email.toLowerCase(),
                  workspace,
                  req.user,
                  null // no personal message
                );
                await invitation.markEmailSent();
                logger.info(`📧 Sent workspace update notification to ${member.email}`);
              } catch (emailError) {
                logger.error(`Failed to send email to ${member.email}:`, emailError);
              }

              invitationResults.inviting.push(member.email);
              logger.info(`📧 Inviting existing user ${member.email} as ${member.role}`);

            } else {
              // User doesn't exist - create invitation
              const invitation = new WorkspaceInvitation({
                workspaceId: workspace._id,
                email: member.email.toLowerCase(),
                invitedBy: req.user._id,
                role: member.role,
                status: 'pending',
                inviteType: 'new_user'
              });

              // Generate invitation token
              invitation.generateInviteToken();
              await invitation.save();

              // Send invitation email
              try {
                await sendNewUserInviteEmail(
                  member.email.toLowerCase(),
                  workspace,
                  req.user,
                  invitation.inviteToken,
                  null // no personal message
                );
                await invitation.markEmailSent();
                logger.info(`📧 Sent invitation email to ${member.email}`);
              } catch (emailError) {
                logger.error(`Failed to send invitation to ${member.email}:`, emailError);
              }

              invitationResults.pending.push(member.email);
              logger.info(`⏳ Created pending invitation for ${member.email}`);
            }
          } catch (error) {
            logger.error(`Error processing member ${member.email}:`, error);
            invitationResults.failed.push(member.email);
          }
        }
      }

      await workspace.updateMemberCount();
    }

    res.status(200).json({
      status: 'success',
      message: 'Workspace updated successfully',
      data: {
        workspace,
        invitations: {
          inviting: invitationResults.inviting,
          pending: invitationResults.pending,
          failed: invitationResults.failed,
          summary: {
            total: req.body.teamMembers?.length || 0,
            inviting: invitationResults.inviting.length,
            pending: invitationResults.pending.length,
            failed: invitationResults.failed.length
          }
        }
      }
    });
  } catch (error) {
    console.error('Update workspace error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update workspace',
      error: error.message
    });
  }
});

// @desc    Delete workspace
// @route   DELETE /api/workspaces/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id);

    if (!workspace) {
      return res.status(404).json({
        status: 'error',
        message: 'Workspace not found'
      });
    }

    // Check if workspace is default
    if (workspace.isDefault) {
      return res.status(403).json({
        status: 'error',
        message: 'Cannot delete default workspace. You can only edit it.'
      });
    }

    // Check if user is creator
    if (!workspace.createdBy.equals(req.user._id)) {
      return res.status(403).json({
        status: 'error',
        message: 'Only the workspace creator can delete it'
      });
    }

    // Soft delete: mark as inactive
    workspace.isActive = false;
    workspace.isArchived = true;
    workspace.archivedAt = new Date();
    await workspace.save();

    // Deactivate all members
    await WorkspaceMember.updateMany(
      { workspaceId: workspace._id },
      { isActive: false }
    );

    res.status(200).json({
      status: 'success',
      message: 'Workspace deleted successfully'
    });
  } catch (error) {
    console.error('Delete workspace error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete workspace',
      error: error.message
    });
  }
});

// @desc    Get workspace members and invitations
// @route   GET /api/workspaces/:id/members
// @access  Private
router.get('/:id/members', protect, async (req, res) => {
  try {
    const { id: workspaceId } = req.params;

    // Check if user has access to workspace (either as member or creator)
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({
        status: 'error',
        message: 'Workspace not found'
      });
    }

    const userMember = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      isActive: true
    });

    // Allow access if user is workspace creator OR an active member
    const hasAccess = workspace.createdBy.equals(req.user._id) || userMember;
    
    if (!hasAccess) {
      logger.error(`Access denied for user ${req.user.email} to workspace ${workspace.name}. CreatedBy: ${workspace.createdBy}, UserId: ${req.user._id}, Member found: ${!!userMember}`);
      return res.status(403).json({
        status: 'error',
        message: 'You do not have access to this workspace'
      });
    }

    // Get all active members
    const members = await WorkspaceMember.find({
      workspaceId,
      isActive: true
    })
      .populate('userId', 'firstName lastName email avatar emailVerified')
      .sort({ createdAt: 1 });

    // Get all pending invitations
    const invitations = await WorkspaceInvitation.find({
      workspaceId,
      status: { $in: ['pending', 'inviting', 'validated'] }
    })
      .populate('invitedBy', 'firstName lastName email')
      .populate('userId', 'firstName lastName email avatar')
      .sort({ createdAt: -1 });

    // Format response
    const activeMembers = members.map(member => ({
      id: member._id,
      userId: member.userId?._id,
      email: member.userId?.email,
      firstName: member.userId?.firstName,
      lastName: member.userId?.lastName,
      avatar: member.userId?.avatar,
      role: member.role,
      status: 'active',
      joinedAt: member.joinedAt || member.createdAt,
      permissions: member.permissions
    }));

    const pendingInvitations = invitations.map(invitation => ({
      id: invitation._id,
      userId: invitation.userId,
      email: invitation.email,
      firstName: invitation.userId?.firstName,
      lastName: invitation.userId?.lastName,
      avatar: invitation.userId?.avatar,
      role: invitation.role,
      status: invitation.status,
      invitedBy: {
        firstName: invitation.invitedBy?.firstName,
        lastName: invitation.invitedBy?.lastName
      },
      invitedAt: invitation.createdAt,
      expiresAt: invitation.expiresAt
    }));

    res.json({
      status: 'success',
      data: {
        members: activeMembers,
        invitations: pendingInvitations,
        summary: {
          totalMembers: activeMembers.length,
          totalInvitations: pendingInvitations.length,
          admins: activeMembers.filter(m => m.role === 'admin').length,
          managers: activeMembers.filter(m => m.role === 'manager').length,
          regularMembers: activeMembers.filter(m => m.role === 'member').length
        }
      }
    });

  } catch (error) {
    logger.error('Get workspace members error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch workspace members',
      error: error.message
    });
  }
});

// @desc    Remove member from workspace
// @route   DELETE /api/workspaces/:id/members/:memberId
// @access  Private (Admin only)
router.delete('/:id/members/:memberId', protect, async (req, res) => {
  try {
    const { id: workspaceId, memberId } = req.params;

    // Check if user has admin access
    const userMember = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      isActive: true
    });

    if (!userMember || !userMember.permissions.canManageMembers) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to remove members'
      });
    }

    // Get workspace to check creator
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({
        status: 'error',
        message: 'Workspace not found'
      });
    }

    // Find member to remove
    const memberToRemove = await WorkspaceMember.findOne({
      _id: memberId,
      workspaceId,
      isActive: true
    }).populate('userId', 'firstName lastName email');

    if (!memberToRemove) {
      return res.status(404).json({
        status: 'error',
        message: 'Member not found'
      });
    }

    // Cannot remove workspace creator
    if (workspace.createdBy.equals(memberToRemove.userId._id)) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot remove workspace creator'
      });
    }

    // Remove member
    memberToRemove.isActive = false;
    memberToRemove.removedAt = new Date();
    memberToRemove.removedBy = req.user._id;
    await memberToRemove.save();

    // Cancel any pending invitations for this user
    await WorkspaceInvitation.updateMany(
      {
        workspaceId,
        userId: memberToRemove.userId._id,
        status: { $in: ['pending', 'inviting', 'validated'] }
      },
      { status: 'cancelled' }
    );

    // Update workspace member count
    await workspace.updateMemberCount();

    logger.info(`👋 Removed ${memberToRemove.userId.email} from workspace ${workspace.name}`);

    res.json({
      status: 'success',
      message: `${memberToRemove.userId.firstName} ${memberToRemove.userId.lastName} removed from workspace`
    });

  } catch (error) {
    logger.error('Remove workspace member error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to remove member',
      error: error.message
    });
  }
});

// @desc    Change member role in workspace
// @route   PUT /api/workspaces/:id/members/:memberId/role
// @access  Private (Admin only)
router.put('/:id/members/:memberId/role', protect, async (req, res) => {
  try {
    const { id: workspaceId, memberId } = req.params;
    const { role } = req.body;

    // Validate role
    const validRoles = ['admin', 'manager', 'member', 'viewer'];
    if (!role || !validRoles.includes(role)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid role. Must be one of: admin, manager, member, viewer'
      });
    }

    // Check if user has admin access
    const userMember = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      isActive: true
    });

    if (!userMember || !userMember.permissions.canManageMembers) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to change member roles'
      });
    }

    // Get workspace to check creator
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({
        status: 'error',
        message: 'Workspace not found'
      });
    }

    // Find member to update
    const memberToUpdate = await WorkspaceMember.findOne({
      _id: memberId,
      workspaceId,
      isActive: true
    }).populate('userId', 'firstName lastName email');

    if (!memberToUpdate) {
      return res.status(404).json({
        status: 'error',
        message: 'Member not found'
      });
    }

    // Cannot change creator's role
    if (workspace.createdBy.equals(memberToUpdate.userId._id)) {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot change workspace creator role'
      });
    }

    // Update role and permissions
    const oldRole = memberToUpdate.role;
    memberToUpdate.role = role;
    memberToUpdate.permissions = {
      canManageMembers: role === 'admin',
      canManageSettings: role === 'admin',
      canDelete: role === 'admin',
      canCreateProjects: ['admin', 'manager'].includes(role),
      canEditContent: ['admin', 'manager'].includes(role)
    };
    
    await memberToUpdate.save();

    logger.info(`🔄 Changed ${memberToUpdate.userId.email} role from ${oldRole} to ${role} in workspace ${workspace.name}`);

    res.json({
      status: 'success',
      message: `${memberToUpdate.userId.firstName} ${memberToUpdate.userId.lastName} role changed from ${oldRole} to ${role}`,
      data: {
        memberId: memberToUpdate._id,
        userId: memberToUpdate.userId._id,
        role: memberToUpdate.role,
        permissions: memberToUpdate.permissions
      }
    });

  } catch (error) {
    logger.error('Change member role error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to change member role',
      error: error.message
    });
  }
});

// @desc    Cancel workspace invitation
// @route   DELETE /api/workspaces/:id/invitations/:invitationId
// @access  Private (Admin only)
router.delete('/:id/invitations/:invitationId', protect, async (req, res) => {
  try {
    const { id: workspaceId, invitationId } = req.params;

    // Check if user has admin access
    const userMember = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      isActive: true
    });

    if (!userMember || !userMember.permissions.canManageMembers) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to cancel invitations'
      });
    }

    // Find invitation
    const invitation = await WorkspaceInvitation.findOne({
      _id: invitationId,
      workspaceId
    });

    if (!invitation) {
      return res.status(404).json({
        status: 'error',
        message: 'Invitation not found'
      });
    }

    // Cancel invitation
    invitation.status = 'cancelled';
    await invitation.save();

    logger.info(`❌ Cancelled invitation for ${invitation.email}`);

    res.json({
      status: 'success',
      message: `Invitation for ${invitation.email} has been cancelled`
    });

  } catch (error) {
    logger.error('Cancel invitation error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to cancel invitation',
      error: error.message
    });
  }
});

module.exports = router;

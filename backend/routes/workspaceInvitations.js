const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const WorkspaceInvitation = require('../models/WorkspaceInvitation');
const WorkspaceMember = require('../models/WorkspaceMember');
const Workspace = require('../models/Workspace');
const User = require('../models/User');
const { sendExistingUserInviteEmail, sendNewUserInviteEmail } = require('../utils/email');
const logger = require('../utils/logger');

/**
 * @route   POST /api/workspace-invitations/:workspaceId/invite
 * @desc    Invite team members to workspace (existing and new users)
 * @access  Private
 */
router.post('/:workspaceId/invite', protect, async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { emails, role = 'member', personalMessage } = req.body;

    // Validate inputs
    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one email address'
      });
    }

    // Get workspace
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace not found'
      });
    }

    // Check if user has permission to invite
    const userMembership = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      isActive: true
    });

    if (!userMembership || !userMembership.hasPermission('inviteMembers')) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to invite members to this workspace'
      });
    }

    const results = [];
    const errors = [];

    for (const email of emails) {
      const emailLower = email.toLowerCase().trim();

      try {
        // Check if already a member
        const existingUser = await User.findOne({ email: emailLower });
        if (existingUser) {
          const existingMember = await WorkspaceMember.findOne({
            workspaceId,
            userId: existingUser._id
          });

          if (existingMember && existingMember.isActive) {
            errors.push({
              email: emailLower,
              error: 'User is already a member of this workspace'
            });
            continue;
          }
        }

        // Check if already invited
        const existingInvite = await WorkspaceInvitation.checkExistingInvitation(workspaceId, emailLower);
        if (existingInvite) {
          if (existingInvite.status === 'pending' || existingInvite.status === 'validated') {
            errors.push({
              email: emailLower,
              error: 'User already has a pending invitation'
            });
            continue;
          }
        }

        // Determine if existing user or new user
        const inviteType = existingUser ? 'existing_user' : 'new_user';

        // Create invitation
        const invitation = new WorkspaceInvitation({
          workspaceId,
          email: emailLower,
          invitedBy: req.user._id,
          role,
          inviteType,
          personalMessage,
          userId: existingUser ? existingUser._id : null,
          status: existingUser ? 'validated' : 'pending'
        });

        // Generate token for new users
        if (inviteType === 'new_user') {
          invitation.generateInviteToken();
        }

        await invitation.save();

        // Send appropriate email
        try {
          if (inviteType === 'existing_user') {
            // Add user directly to workspace and send notification
            const newMember = new WorkspaceMember({
              workspaceId,
              userId: existingUser._id,
              role,
              invitedBy: req.user._id,
              status: 'active',
              joinedAt: new Date()
            });
            await newMember.save();

            // Update workspace member count
            await workspace.updateMemberCount();

            // Send email notification
            await sendExistingUserInviteEmail(
              emailLower,
              workspace,
              req.user,
              personalMessage
            );

            // Mark invitation as accepted
            invitation.status = 'accepted';
            invitation.acceptedAt = new Date();
            await invitation.save();

            logger.info(`✅ Existing user ${emailLower} added to workspace ${workspace.name}`);
          } else {
            // Send invitation email to new user
            await sendNewUserInviteEmail(
              emailLower,
              workspace,
              req.user,
              invitation.inviteToken,
              personalMessage
            );

            logger.info(`📧 Invitation sent to new user ${emailLower} for workspace ${workspace.name}`);
          }

          await invitation.markEmailSent();

          results.push({
            email: emailLower,
            status: inviteType === 'existing_user' ? 'validated' : 'pending',
            inviteType,
            invitationId: invitation._id
          });

        } catch (emailError) {
          logger.error(`Email sending failed for ${emailLower}:`, emailError);
          errors.push({
            email: emailLower,
            error: 'Failed to send invitation email'
          });
        }

      } catch (error) {
        logger.error(`Error inviting ${emailLower}:`, error);
        errors.push({
          email: emailLower,
          error: error.message || 'Failed to send invitation'
        });
      }
    }

    res.json({
      success: true,
      message: `Processed ${emails.length} invitation(s)`,
      data: {
        successful: results,
        failed: errors,
        summary: {
          total: emails.length,
          successful: results.length,
          failed: errors.length
        }
      }
    });

  } catch (error) {
    logger.error('Workspace invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process invitations',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/workspace-invitations/:workspaceId
 * @desc    Get all invitations for a workspace
 * @access  Private
 */
router.get('/:workspaceId', protect, async (req, res) => {
  try {
    const { workspaceId } = req.params;

    // Check if user is a member
    const userMembership = await WorkspaceMember.findOne({
      workspaceId,
      userId: req.user._id,
      isActive: true
    });

    if (!userMembership) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this workspace'
      });
    }

    const invitations = await WorkspaceInvitation.find({ workspaceId })
      .populate('inviter', 'firstName lastName email avatar')
      .populate('user', 'firstName lastName email avatar')
      .sort({ createdAt: -1 });

    // Group by status
    const grouped = {
      pending: [],
      validated: [],
      accepted: [],
      declined: [],
      expired: []
    };

    invitations.forEach(inv => {
      if (grouped[inv.status]) {
        grouped[inv.status].push(inv);
      }
    });

    res.json({
      success: true,
      data: {
        invitations,
        grouped,
        summary: {
          total: invitations.length,
          pending: grouped.pending.length,
          validated: grouped.validated.length,
          accepted: grouped.accepted.length,
          declined: grouped.declined.length,
          expired: grouped.expired.length
        }
      }
    });

  } catch (error) {
    logger.error('Get invitations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve invitations',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/workspace-invitations/:invitationId/resend
 * @desc    Resend invitation email
 * @access  Private
 */
router.post('/:invitationId/resend', protect, async (req, res) => {
  try {
    const { invitationId } = req.params;

    const invitation = await WorkspaceInvitation.findById(invitationId)
      .populate('workspace')
      .populate('inviter', 'firstName lastName email');

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invitation not found'
      });
    }

    // Check permission
    const userMembership = await WorkspaceMember.findOne({
      workspaceId: invitation.workspaceId,
      userId: req.user._id,
      isActive: true
    });

    if (!userMembership || !userMembership.hasPermission('inviteMembers')) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to resend invitations'
      });
    }

    // Resend invitation
    await invitation.resend();

    // Send email
    if (invitation.inviteType === 'new_user') {
      await sendNewUserInviteEmail(
        invitation.email,
        invitation.workspace,
        invitation.inviter,
        invitation.inviteToken,
        invitation.personalMessage
      );
    }

    await invitation.markEmailSent();

    logger.info(`📧 Resent invitation to ${invitation.email}`);

    res.json({
      success: true,
      message: 'Invitation resent successfully',
      data: invitation
    });

  } catch (error) {
    logger.error('Resend invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend invitation',
      error: error.message
    });
  }
});

/**
 * @route   DELETE /api/workspace-invitations/:invitationId
 * @desc    Cancel/delete invitation
 * @access  Private
 */
router.delete('/:invitationId', protect, async (req, res) => {
  try {
    const { invitationId } = req.params;

    const invitation = await WorkspaceInvitation.findById(invitationId);

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invitation not found'
      });
    }

    // Check permission
    const userMembership = await WorkspaceMember.findOne({
      workspaceId: invitation.workspaceId,
      userId: req.user._id,
      isActive: true
    });

    if (!userMembership || !userMembership.hasPermission('inviteMembers')) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to cancel invitations'
      });
    }

    invitation.status = 'cancelled';
    await invitation.save();

    logger.info(`🗑️ Cancelled invitation for ${invitation.email}`);

    res.json({
      success: true,
      message: 'Invitation cancelled successfully'
    });

  } catch (error) {
    logger.error('Cancel invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel invitation',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/workspace-invitations/verify/:token
 * @desc    Verify invitation token (public)
 * @access  Public
 */
router.get('/verify/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const invitation = await WorkspaceInvitation.findByToken(token);

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or expired invitation'
      });
    }

    res.json({
      success: true,
      data: {
        email: invitation.email,
        workspace: {
          _id: invitation.workspace._id,
          name: invitation.workspace.name,
          description: invitation.workspace.description,
          type: invitation.workspace.type
        },
        inviter: {
          firstName: invitation.inviter.firstName,
          lastName: invitation.inviter.lastName
        },
        role: invitation.role,
        personalMessage: invitation.personalMessage,
        expiresAt: invitation.expiresAt
      }
    });

  } catch (error) {
    logger.error('Verify invitation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify invitation',
      error: error.message
    });
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const Workspace = require('../../models/Workspace');
const WorkspaceMember = require('../../models/WorkspaceMember');
const WorkspaceInvitation = require('../../models/WorkspaceInvitation');
const User = require('../../models/User');
const { adminAuthMiddleware, requirePermission } = require('../../middleware/adminAuth');

// @desc    Get all workspaces for admin
// @route   GET /api/admin/workspaces
// @access  Private (Admin with workspaces:read permission)
router.get('/', adminAuthMiddleware, requirePermission('workspaces:read'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = '',
      creator = '',
      company = '',
      type = '',
      status = ''
    } = req.query;

    const query = {};
    
    // Search filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { domain: { $regex: search, $options: 'i' } }
      ];
    }

    // Type filter
    if (type && type !== 'all') {
      query.type = type;
    }

    // Status filter
    if (status && status !== 'all') {
      if (status === 'active') {
        query.isActive = true;
        query.isArchived = false;
      } else if (status === 'archived') {
        query.isArchived = true;
      } else if (status === 'inactive') {
        query.isActive = false;
      }
    }

    // Build aggregation pipeline
    const pipeline = [
      { $match: query },
      {
        $lookup: {
          from: 'users',
          localField: 'createdBy',
          foreignField: '_id',
          as: 'creator'
        }
      },
      {
        $lookup: {
          from: 'workspacemembers',
          let: { workspaceId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$workspaceId', '$$workspaceId'] },
                    { $eq: ['$isActive', true] }
                  ]
                }
              }
            }
          ],
          as: 'members'
        }
      },
      {
        $lookup: {
          from: 'workspaceinvitations',
          let: { workspaceId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$workspaceId', '$$workspaceId'] },
                    { $in: ['$status', ['pending', 'validated', 'inviting']] }
                  ]
                }
              }
            }
          ],
          as: 'invitations'
        }
      },
      {
        $addFields: {
          creator: { $arrayElemAt: ['$creator', 0] },
          memberCount: { $size: '$members' },
          invitationCount: { $size: '$invitations' }
        }
      }
    ];

    // Add creator filter if specified
    if (creator) {
      pipeline.push({
        $match: {
          $or: [
            { 'creator.firstName': { $regex: creator, $options: 'i' } },
            { 'creator.lastName': { $regex: creator, $options: 'i' } },
            { 'creator.email': { $regex: creator, $options: 'i' } }
          ]
        }
      });
    }

    // Add company filter if specified
    if (company) {
      pipeline.push({
        $match: {
          $or: [
            { 'creator.company.name': { $regex: company, $options: 'i' } },
            { domain: { $regex: company, $options: 'i' } }
          ]
        }
      });
    }

    // Project final fields
    pipeline.push({
      $project: {
        name: 1,
        description: 1,
        domain: 1,
        type: 1,
        industry: 1,
        country: 1,
        isActive: 1,
        isArchived: 1,
        isDefault: 1,
        memberCount: 1,
        invitationCount: 1,
        'stats.lastActivity': 1,
        'settings.visibility': 1,
        'settings.maxMembers': 1,
        'subscription.plan': 1,
        creator: {
          _id: 1,
          firstName: 1,
          lastName: 1,
          email: 1,
          'company.name': 1
        },
        createdAt: 1,
        updatedAt: 1
      }
    });

    // Add sorting
    pipeline.push({ $sort: { createdAt: -1 } });

    // Execute aggregation
    const workspaces = await Workspace.aggregate(pipeline);

    // Paginate results
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = parseInt(page) * parseInt(limit);
    const total = workspaces.length;
    const paginatedWorkspaces = workspaces.slice(startIndex, endIndex);

    // Calculate pagination info
    const pagination = {
      current: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      total,
      hasNext: endIndex < total,
      hasPrev: startIndex > 0
    };

    res.status(200).json({
      success: true,
      count: paginatedWorkspaces.length,
      pagination,
      data: paginatedWorkspaces
    });

  } catch (error) {
    console.error('Get admin workspaces error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch workspaces',
      error: error.message
    });
  }
});

// @desc    Get workspace statistics for admin dashboard
// @route   GET /api/admin/workspaces/stats
// @access  Private (Admin with workspaces:read permission)
router.get('/stats', adminAuthMiddleware, requirePermission('workspaces:read'), async (req, res) => {
  try {
    const [
      totalWorkspaces,
      activeWorkspaces,
      archivedWorkspaces,
      totalMembers,
      pendingInvitations,
      recentWorkspaces
    ] = await Promise.all([
      Workspace.countDocuments(),
      Workspace.countDocuments({ isActive: true, isArchived: false }),
      Workspace.countDocuments({ isArchived: true }),
      WorkspaceMember.countDocuments({ isActive: true }),
      WorkspaceInvitation.countDocuments({ 
        status: { $in: ['pending', 'validated', 'inviting'] } 
      }),
      Workspace.countDocuments({ 
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } 
      })
    ]);

    // Get workspace type distribution
    const typeDistribution = await Workspace.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } }
    ]);

    // Get subscription plan distribution
    const planDistribution = await Workspace.aggregate([
      { $group: { _id: '$subscription.plan', count: { $sum: 1 } } }
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalWorkspaces,
        activeWorkspaces,
        archivedWorkspaces,
        totalMembers,
        pendingInvitations,
        recentWorkspaces,
        typeDistribution: typeDistribution.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        planDistribution: planDistribution.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      }
    });

  } catch (error) {
    console.error('Get workspace stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch workspace statistics',
      error: error.message
    });
  }
});

// @desc    Get workspace details by ID
// @route   GET /api/admin/workspaces/:id
// @access  Private (Admin with workspaces:read permission)
router.get('/:id', adminAuthMiddleware, requirePermission('workspaces:read'), async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id)
      .populate('createdBy', 'firstName lastName email avatar company');

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace not found'
      });
    }

    // Get workspace members
    const members = await WorkspaceMember.find({
      workspaceId: workspace._id,
      isActive: true
    })
    .populate('userId', 'firstName lastName email avatar')
    .sort({ createdAt: 1 });

    // Get pending invitations
    const invitations = await WorkspaceInvitation.find({
      workspaceId: workspace._id,
      status: { $in: ['pending', 'validated', 'inviting'] }
    })
    .populate('invitedBy', 'firstName lastName email')
    .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        workspace,
        members: members.map(member => ({
          id: member._id,
          user: member.userId,
          role: member.role,
          joinedAt: member.joinedAt || member.createdAt,
          permissions: member.permissions,
          status: member.status
        })),
        invitations: invitations.map(invitation => ({
          id: invitation._id,
          email: invitation.email,
          role: invitation.role,
          status: invitation.status,
          invitedBy: invitation.invitedBy,
          createdAt: invitation.createdAt,
          expiresAt: invitation.expiresAt
        })),
        stats: {
          memberCount: members.length,
          invitationCount: invitations.length
        }
      }
    });

  } catch (error) {
    console.error('Get workspace details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch workspace details',
      error: error.message
    });
  }
});

// @desc    Update workspace
// @route   PUT /api/admin/workspaces/:id
// @access  Private (Admin with workspaces:write permission)
router.put('/:id', adminAuthMiddleware, requirePermission('workspaces:write'), async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id);

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace not found'
      });
    }

    const allowedUpdates = [
      'name', 'description', 'industry', 'country', 
      'focusAreas', 'complianceStandards', 'configuration', 
      'settings', 'isActive', 'isArchived'
    ];

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        workspace[field] = req.body[field];
      }
    });

    await workspace.save();

    res.status(200).json({
      success: true,
      message: 'Workspace updated successfully',
      data: workspace
    });

  } catch (error) {
    console.error('Update workspace error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update workspace',
      error: error.message
    });
  }
});

// @desc    Delete workspace (soft delete)
// @route   DELETE /api/admin/workspaces/:id
// @access  Private (Admin with workspaces:delete permission)
router.delete('/:id', adminAuthMiddleware, requirePermission('workspaces:delete'), async (req, res) => {
  try {
    const workspace = await Workspace.findById(req.params.id);

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace not found'
      });
    }

    // Check if workspace is default
    if (workspace.isDefault) {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete default workspace'
      });
    }

    // Soft delete: mark as inactive and archived
    workspace.isActive = false;
    workspace.isArchived = true;
    workspace.archivedAt = new Date();
    await workspace.save();

    // Deactivate all members
    await WorkspaceMember.updateMany(
      { workspaceId: workspace._id },
      { isActive: false, status: 'inactive' }
    );

    // Cancel pending invitations
    await WorkspaceInvitation.updateMany(
      { 
        workspaceId: workspace._id,
        status: { $in: ['pending', 'validated', 'inviting'] }
      },
      { status: 'cancelled' }
    );

    res.status(200).json({
      success: true,
      message: 'Workspace deleted successfully'
    });

  } catch (error) {
    console.error('Delete workspace error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete workspace',
      error: error.message
    });
  }
});

// @desc    Get workspace members
// @route   GET /api/admin/workspaces/:id/members
// @access  Private (Admin with workspaces:read permission)
router.get('/:id/members', adminAuthMiddleware, requirePermission('workspaces:read'), async (req, res) => {
  try {
    const { id: workspaceId } = req.params;

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace not found'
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

    res.status(200).json({
      success: true,
      data: {
        workspace: {
          _id: workspace._id,
          name: workspace.name
        },
        members: members.map(member => ({
          id: member._id,
          user: member.userId,
          role: member.role,
          status: 'active',
          joinedAt: member.joinedAt || member.createdAt,
          permissions: member.permissions
        })),
        invitations: invitations.map(invitation => ({
          id: invitation._id,
          userId: invitation.userId,
          email: invitation.email,
          role: invitation.role,
          status: invitation.status,
          invitedBy: invitation.invitedBy,
          invitedAt: invitation.createdAt,
          expiresAt: invitation.expiresAt
        })),
        summary: {
          totalMembers: members.length,
          totalInvitations: invitations.length,
          admins: members.filter(m => m.role === 'admin').length,
          managers: members.filter(m => m.role === 'manager').length,
          regularMembers: members.filter(m => m.role === 'member').length
        }
      }
    });

  } catch (error) {
    console.error('Get workspace members error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch workspace members',
      error: error.message
    });
  }
});

// @desc    Remove member from workspace
// @route   DELETE /api/admin/workspaces/:id/members/:memberId
// @access  Private (Admin with workspaces:write permission)
router.delete('/:id/members/:memberId', adminAuthMiddleware, requirePermission('workspaces:write'), async (req, res) => {
  try {
    const { id: workspaceId, memberId } = req.params;

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: 'Workspace not found'
      });
    }

    const member = await WorkspaceMember.findOne({
      _id: memberId,
      workspaceId,
      isActive: true
    }).populate('userId', 'firstName lastName email');

    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'Member not found'
      });
    }

    // Cannot remove workspace creator
    if (workspace.createdBy.equals(member.userId._id)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot remove workspace creator'
      });
    }

    // Remove member
    member.isActive = false;
    member.status = 'inactive';
    await member.save();

    // Update workspace member count
    await workspace.updateMemberCount();

    res.status(200).json({
      success: true,
      message: `${member.userId.firstName} ${member.userId.lastName} removed from workspace`
    });

  } catch (error) {
    console.error('Remove workspace member error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove member',
      error: error.message
    });
  }
});

module.exports = router;

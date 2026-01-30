const express = require('express');
const User = require('../../models/User');
const { adminAuthMiddleware, requirePermission } = require('../../middleware/adminAuth');

const router = express.Router();

// Apply admin auth middleware to all routes
router.use(adminAuthMiddleware);

// GET /api/admin/users - Get all users with pagination and filtering
router.get('/', requirePermission('users:read'), async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      role = '',
      status = '',
      domain = '',
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build filter query
    const filter = {};
    
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (role) {
      filter.role = role;
    }
    
    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }
    
    if (domain) {
      filter.emailDomain = domain;
    }

    // Build sort query
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [users, totalUsers] = await Promise.all([
      User.find(filter)
        .select('-password -emailVerificationToken -passwordResetToken -mfaSecret')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      User.countDocuments(filter)
    ]);

    // Calculate pagination info
    const totalPages = Math.ceil(totalUsers / parseInt(limit));

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalUsers,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// GET /api/admin/users/stats - Get user statistics
router.get('/stats', requirePermission('users:read'), async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      pendingVerification,
      suspendedUsers,
      recentSignups
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ emailVerified: false }),
      User.countDocuments({ isActive: false }),
      User.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        pendingVerification,
        suspendedUsers,
        recentSignups
      }
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user statistics'
    });
  }
});

// GET /api/admin/users/:id - Get user by ID
router.get('/:id', requirePermission('users:read'), async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id)
      .select('-password -emailVerificationToken -passwordResetToken -mfaSecret')
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user'
    });
  }
});

// PUT /api/admin/users/:id - Update user
router.put('/:id', requirePermission('users:write'), async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Remove sensitive fields from updates
    delete updates.password;
    delete updates.emailVerificationToken;
    delete updates.passwordResetToken;
    delete updates.mfaSecret;

    // Validate role change authorization
    if (updates.role && req.user.role !== 'superadmin') {
      if (updates.role === 'superadmin' || (updates.role === 'admin' && req.user.role !== 'admin')) {
        return res.status(403).json({
          success: false,
          message: 'Insufficient privileges to assign this role'
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).select('-password -emailVerificationToken -passwordResetToken -mfaSecret');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User updated successfully',
      data: user
    });

  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user'
    });
  }
});

// DELETE /api/admin/users/:id - Delete user (soft delete)
router.delete('/:id', requirePermission('users:delete'), async (req, res) => {
  try {
    const { id } = req.params;

    // Prevent deleting own account
    if (id === req.user.userId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    // Soft delete by deactivating the user
    const user = await User.findByIdAndUpdate(
      id,
      { 
        isActive: false,
        deactivatedAt: new Date(),
        deactivatedBy: req.user.userId
      },
      { new: true }
    ).select('-password -emailVerificationToken -passwordResetToken -mfaSecret');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User deactivated successfully',
      data: user
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user'
    });
  }
});

// POST /api/admin/users/:id/suspend - Suspend user
router.post('/:id/suspend', requirePermission('users:write'), async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, duration } = req.body;

    // Prevent suspending own account
    if (id === req.user.userId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot suspend your own account'
      });
    }

    const suspendUntil = duration ? new Date(Date.now() + duration * 24 * 60 * 60 * 1000) : null;

    const user = await User.findByIdAndUpdate(
      id,
      {
        isActive: false,
        suspendedAt: new Date(),
        suspendedBy: req.user.userId,
        suspensionReason: reason,
        suspendedUntil: suspendUntil
      },
      { new: true }
    ).select('-password -emailVerificationToken -passwordResetToken -mfaSecret');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User suspended successfully',
      data: user
    });

  } catch (error) {
    console.error('Suspend user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to suspend user'
    });
  }
});

// POST /api/admin/users/:id/unsuspend - Unsuspend user
router.post('/:id/unsuspend', requirePermission('users:write'), async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      {
        isActive: true,
        $unset: {
          suspendedAt: 1,
          suspendedBy: 1,
          suspensionReason: 1,
          suspendedUntil: 1
        }
      },
      { new: true }
    ).select('-password -emailVerificationToken -passwordResetToken -mfaSecret');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User unsuspended successfully',
      data: user
    });

  } catch (error) {
    console.error('Unsuspend user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to unsuspend user'
    });
  }
});

module.exports = router;

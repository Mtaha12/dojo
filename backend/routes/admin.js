const express = require('express');
const { adminAuthMiddleware } = require('../middleware/adminAuth');
const adminAuth = require('./admin/adminAuth');
const adminUsers = require('./admin/adminUsers');

const router = express.Router();

// Admin authentication routes
router.use('/auth', adminAuth);

// Admin resource management routes
router.use('/users', adminUsers);

// Admin dashboard stats endpoint
router.get('/dashboard/stats', adminAuthMiddleware, async (req, res) => {
  try {
    const stats = {
      users: {
        total: 1249,
        active: 1187,
        pending: 42,
        suspended: 20
      },
      workspaces: {
        total: 89,
        active: 76
      },
      products: {
        total: 156,
        active: 142,
        categories: 18,
        integrations: 89
      },
      vms: {
        running: 23,
        monthlyCost: 2847,
        cpuUsage: 67,
        storageUsed: 1.2
      },
      systemStatus: {
        api: 'operational',
        database: 'operational',
        monitoring: 'degraded'
      }
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    });
  }
});

module.exports = router;

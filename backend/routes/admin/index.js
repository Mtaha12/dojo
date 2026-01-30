const express = require('express');
const { adminAuthMiddleware } = require('../../middleware/adminAuth');
const adminAuth = require('./adminAuth');
const adminUsers = require('./adminUsers');
const adminWorkspaces = require('./adminWorkspaces');
// const adminProducts = require('./adminProducts');
// const adminVMs = require('./adminVMs');

const router = express.Router();

// Admin authentication routes
router.use('/auth', adminAuth);

// Admin resource management routes
router.use('/users', adminUsers);
router.use('/workspaces', adminWorkspaces);
// router.use('/products', adminProducts);
// router.use('/vms', adminVMs);

// Admin dashboard stats endpoint
router.get('/dashboard/stats', adminAuthMiddleware, async (req, res) => {
  try {
    // This would be implemented with actual data aggregation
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
        storageUsed: 1.2 // TB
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

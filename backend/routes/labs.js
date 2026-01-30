const express = require('express');
const router = express.Router();
const Lab = require('../models/Lab');
const { auth } = require('../middleware/auth');

// Get all labs for authenticated user
router.get('/', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    const labs = await Lab.getByUser(req.user.id, status)
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Lab.countDocuments({
      $or: [
        { createdBy: req.user.id },
        { 'collaborators.userId': req.user.id }
      ],
      ...(status && { status })
    });
    
    res.json({
      status: 'success',
      data: {
        labs,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Error fetching labs:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch labs',
      error: error.message
    });
  }
});

// Get active labs
router.get('/active', auth, async (req, res) => {
  try {
    const activeLabs = await Lab.find({
      createdBy: req.user.id,
      status: { $in: ['running', 'deploying'] }
    })
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 });
    
    res.json({
      status: 'success',
      data: { labs: activeLabs }
    });
  } catch (error) {
    console.error('Error fetching active labs:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch active labs',
      error: error.message
    });
  }
});

// Get saved lab templates
router.get('/saved', auth, async (req, res) => {
  try {
    const savedLabs = await Lab.find({
      createdBy: req.user.id,
      status: 'completed'
    })
    .select('name description products scenarios createdAt results.completionPercentage')
    .sort({ createdAt: -1 });
    
    res.json({
      status: 'success',
      data: { labs: savedLabs }
    });
  } catch (error) {
    console.error('Error fetching saved labs:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch saved labs',
      error: error.message
    });
  }
});

// Get lab history
router.get('/history', auth, async (req, res) => {
  try {
    const labHistory = await Lab.find({
      createdBy: req.user.id,
      status: { $in: ['completed', 'destroyed', 'failed'] }
    })
    .select('name status session.startedAt session.endedAt results.completionPercentage')
    .sort({ 'session.endedAt': -1 });
    
    const history = labHistory.map(lab => ({
      id: lab._id,
      name: lab.name,
      status: lab.status,
      completedAt: lab.session.endedAt,
      duration: lab.totalDuration,
      completionPercentage: lab.results?.completionPercentage || 0
    }));
    
    res.json({
      status: 'success',
      data: { history }
    });
  } catch (error) {
    console.error('Error fetching lab history:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch lab history',
      error: error.message
    });
  }
});

// Create new lab
router.post('/create', auth, async (req, res) => {
  try {
    const {
      name,
      description,
      products,
      scenarios,
      topology,
      resourceRequirements
    } = req.body;
    
    console.log('🚀 Creating new lab:', { name, productsCount: products?.length, scenariosCount: scenarios?.length });
    
    // Validate required fields
    if (!name || !products || products.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Lab name and at least one product are required'
      });
    }
    
    // Create lab configuration
    const labData = {
      name: name.trim(),
      description: description?.trim() || '',
      createdBy: req.user.id,
      products: products.map(product => ({
        productId: String(product.id || product._id || product.productId),  // Convert to string to handle Neo4j numeric IDs
        name: product.name,
        vendor: product.vendor,
        category: product.category,
        displayName: product.displayName || product.name,
        version: product.version,
        configuration: product.configuration || {}
      })),
      scenarios: scenarios?.map((scenario, index) => ({
        scenarioId: scenario.id || `scenario_${index}`,
        name: scenario.name || scenario,
        category: scenario.category || 'Network',
        description: scenario.description || '',
        testableWith: scenario.testableWith || [],
        executionOrder: index + 1,
        isCustom: scenario.isCustom || false,
        customConfig: scenario.customConfig || {}
      })) || [],
      topology: {
        networkSegments: topology?.networkSegments || [
          { name: 'Management Network', subnet: '172.16.1.0/24', type: 'management' },
          { name: 'Attack Network', subnet: '192.168.1.0/24', type: 'attack' },
          { name: 'Target Network', subnet: '10.0.1.0/24', type: 'target' }
        ],
        systems: topology?.systems || [
          { name: 'Ubuntu Server', type: 'ubuntu_server', role: 'main_server', specifications: { cpu: 2, memory: 4, storage: 40 } },
          { name: 'Windows Target', type: 'windows_target', role: 'target_system', specifications: { cpu: 2, memory: 4, storage: 40 } },
          { name: 'Linux Target', type: 'linux_target', role: 'target_system', specifications: { cpu: 2, memory: 4, storage: 40 } }
        ],
        connections: topology?.connections || [],
        modifications: topology?.modifications || ''
      },
      resourceRequirements: {
        virtualMachines: resourceRequirements?.virtualMachines || 4,
        totalCpu: resourceRequirements?.totalCpu || 8,
        totalMemory: resourceRequirements?.totalMemory || 16,
        totalStorage: resourceRequirements?.totalStorage || 120,
        estimatedDuration: {
          min: resourceRequirements?.estimatedDuration?.min || 120,
          max: resourceRequirements?.estimatedDuration?.max || 240
        }
      },
      status: 'draft',  // Start as draft so it can be deployed
      deploymentStatus: {
        currentStep: 'pending',
        steps: [
          { name: 'Infrastructure Provisioning', status: 'pending' },
          { name: 'Security Tools Installation', status: 'pending' },
          { name: 'Network Configuration', status: 'pending' },
          { name: 'Final Validation & Testing', status: 'pending' }
        ]
      },
      cost: {
        estimated: 0.0,
        actual: 0.0,
        currency: 'USD'
      }
    };
    
    const lab = new Lab(labData);
    await lab.save();
    
    // Add audit log
    await lab.addAuditLog('lab_created', req.user.id, { 
      productsCount: products.length,
      scenariosCount: scenarios?.length || 0 
    });
    
    console.log('✅ Lab created successfully:', lab._id);
    
    res.status(201).json({
      status: 'success',
      data: { lab },
      message: 'Lab configuration saved successfully'
    });
    
  } catch (error) {
    console.error('❌ Error creating lab:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create lab',
      error: error.message
    });
  }
});

// Deploy lab
router.post('/:labId/deploy', auth, async (req, res) => {
  try {
    const { labId } = req.params;
    
    const lab = await Lab.findOne({
      _id: labId,
      createdBy: req.user.id
    });
    
    if (!lab) {
      return res.status(404).json({
        status: 'error',
        message: 'Lab not found or access denied'
      });
    }
    
    if (lab.status !== 'draft') {
      return res.status(400).json({
        status: 'error',
        message: 'Lab can only be deployed from draft status'
      });
    }
    
    // Update lab status to deploying
    lab.status = 'deploying';
    lab.deploymentStatus.currentStep = 'Infrastructure Provisioning';
    lab.deploymentStatus.steps[0].status = 'running';
    lab.deploymentStatus.steps[0].startedAt = new Date();
    
    await lab.save();
    
    // Add audit log
    await lab.addAuditLog('deployment_started', req.user.id);
    
    console.log('🚀 Lab deployment started:', labId);
    
    // Simulate deployment process (in real implementation, this would trigger infrastructure provisioning)
    simulateLabDeployment(lab._id);
    
    res.json({
      status: 'success',
      data: { lab },
      message: 'Lab deployment started successfully'
    });
    
  } catch (error) {
    console.error('❌ Error deploying lab:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to deploy lab',
      error: error.message
    });
  }
});

// Get specific lab details
router.get('/:labId', auth, async (req, res) => {
  try {
    const { labId } = req.params;
    
    const lab = await Lab.findOne({
      _id: labId,
      $or: [
        { createdBy: req.user.id },
        { 'collaborators.userId': req.user.id }
      ]
    })
    .populate('createdBy', 'name email')
    .populate('collaborators.userId', 'name email');
    
    if (!lab) {
      return res.status(404).json({
        status: 'error',
        message: 'Lab not found or access denied'
      });
    }
    
    res.json({
      status: 'success',
      data: { lab }
    });
    
  } catch (error) {
    console.error('Error fetching lab details:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch lab details',
      error: error.message
    });
  }
});

// Update lab
router.put('/:labId', auth, async (req, res) => {
  try {
    const { labId } = req.params;
    const updates = req.body;
    
    const lab = await Lab.findOne({
      _id: labId,
      createdBy: req.user.id
    });
    
    if (!lab) {
      return res.status(404).json({
        status: 'error',
        message: 'Lab not found or access denied'
      });
    }
    
    if (lab.status !== 'draft') {
      return res.status(400).json({
        status: 'error',
        message: 'Can only update labs in draft status'
      });
    }
    
    // Update allowed fields
    const allowedUpdates = ['name', 'description', 'products', 'scenarios', 'topology'];
    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined) {
        lab[field] = updates[field];
      }
    });
    
    await lab.save();
    
    // Add audit log
    await lab.addAuditLog('lab_updated', req.user.id, { updatedFields: Object.keys(updates) });
    
    res.json({
      status: 'success',
      data: { lab },
      message: 'Lab updated successfully'
    });
    
  } catch (error) {
    console.error('Error updating lab:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update lab',
      error: error.message
    });
  }
});

// Delete lab
router.delete('/:labId', auth, async (req, res) => {
  try {
    const { labId } = req.params;
    
    const lab = await Lab.findOne({
      _id: labId,
      createdBy: req.user.id
    });
    
    if (!lab) {
      return res.status(404).json({
        status: 'error',
        message: 'Lab not found or access denied'
      });
    }
    
    if (lab.status === 'running') {
      return res.status(400).json({
        status: 'error',
        message: 'Cannot delete running lab. Please stop it first.'
      });
    }
    
    await Lab.findByIdAndDelete(labId);
    
    console.log('🗑️ Lab deleted:', labId);
    
    res.json({
      status: 'success',
      message: 'Lab deleted successfully'
    });
    
  } catch (error) {
    console.error('Error deleting lab:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete lab',
      error: error.message
    });
  }
});

// Simulate lab deployment process
async function simulateLabDeployment(labId) {
  try {
    const lab = await Lab.findById(labId);
    if (!lab) return;
    
    const steps = [
      { name: 'Infrastructure Provisioning', duration: 180000 }, // 3 minutes
      { name: 'Security Tools Installation', duration: 300000 }, // 5 minutes  
      { name: 'Network Configuration', duration: 120000 }, // 2 minutes
      { name: 'Final Validation & Testing', duration: 150000 } // 2.5 minutes
    ];
    
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      
      // Wait for step duration
      await new Promise(resolve => setTimeout(resolve, step.duration));
      
      // Update step status
      await lab.updateDeploymentStep(step.name, 'completed');
      
      console.log(`✅ Lab ${labId}: ${step.name} completed`);
      
      // Start next step if exists
      if (i < steps.length - 1) {
        await lab.updateDeploymentStep(steps[i + 1].name, 'running');
      }
    }
    
    // Mark lab as running
    lab.status = 'running';
    lab.deploymentStatus.deployedAt = new Date();
    await lab.save();
    
    console.log('🎉 Lab deployment completed:', labId);
    
  } catch (error) {
    console.error('❌ Error in lab deployment simulation:', error);
    
    // Mark deployment as failed
    const lab = await Lab.findById(labId);
    if (lab) {
      lab.status = 'failed';
      await lab.save();
    }
  }
}

module.exports = router;

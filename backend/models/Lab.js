const mongoose = require('mongoose');

const labSchema = new mongoose.Schema({
  // Basic Lab Information
  name: {
    type: String,
    required: true,
    trim: true,
    maxLength: 200
  },
  description: {
    type: String,
    trim: true,
    maxLength: 1000
  },
  
  // User and Organization
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization'
  },
  
  // Lab Configuration
  products: [{
    productId: {
      type: String,  // Changed from ObjectId to String to support Neo4j numeric IDs
      required: true
    },
    name: String,
    vendor: String,
    category: String,
    displayName: String,
    version: String,
    configuration: mongoose.Schema.Types.Mixed
  }],
  
  scenarios: [{
    scenarioId: String,
    name: {
      type: String,
      required: true
    },
    category: {
      type: String,
      enum: ['AI/ML Security', 'Endpoint', 'Network', 'Web App', 'Custom'],
      required: true
    },
    description: String,
    testableWith: [String], // Array of product vendors
    executionOrder: Number,
    isCustom: {
      type: Boolean,
      default: false
    },
    customConfig: mongoose.Schema.Types.Mixed
  }],
  
  // Infrastructure and Topology
  topology: {
    networkSegments: [{
      name: String,
      subnet: String,
      type: {
        type: String,
        enum: ['management', 'attack', 'target', 'security']
      }
    }],
    systems: [{
      name: String,
      type: {
        type: String,
        enum: ['ubuntu_server', 'windows_target', 'linux_target', 'security_tool']
      },
      ipAddress: String,
      role: String,
      specifications: {
        cpu: Number,
        memory: Number, // in GB
        storage: Number // in GB
      }
    }],
    connections: [{
      from: String,
      to: String,
      type: String
    }],
    modifications: String // User requested topology modifications
  },
  
  // Resource Requirements
  resourceRequirements: {
    virtualMachines: {
      type: Number,
      default: 4
    },
    totalCpu: {
      type: Number,
      default: 8
    },
    totalMemory: {
      type: Number,
      default: 16
    },
    totalStorage: {
      type: Number,
      default: 120
    },
    estimatedDuration: {
      min: Number,
      max: Number
    }
  },
  
  // Lab Status and Lifecycle
  status: {
    type: String,
    enum: ['draft', 'deploying', 'running', 'completed', 'failed', 'destroyed'],
    default: 'draft'
  },
  
  deploymentStatus: {
    currentStep: String,
    steps: [{
      name: String,
      status: {
        type: String,
        enum: ['pending', 'running', 'completed', 'failed']
      },
      startedAt: Date,
      completedAt: Date,
      error: String
    }],
    deployedAt: Date,
    destroyedAt: Date
  },
  
  // Lab Session Information
  session: {
    startedAt: Date,
    endedAt: Date,
    duration: Number, // in minutes
    autoDestroyAt: Date,
    accessUrl: String,
    credentials: mongoose.Schema.Types.Mixed
  },
  
  // Results and Metrics
  results: {
    scenarioResults: [{
      scenarioId: String,
      status: {
        type: String,
        enum: ['pending', 'running', 'passed', 'failed', 'skipped']
      },
      executedAt: Date,
      duration: Number,
      metrics: mongoose.Schema.Types.Mixed,
      logs: [String],
      artifacts: [String]
    }],
    overallScore: Number,
    completionPercentage: Number,
    generatedReport: String
  },
  
  // Collaboration and Sharing
  collaborators: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['viewer', 'editor', 'admin'],
      default: 'viewer'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  isPublic: {
    type: Boolean,
    default: false
  },
  
  tags: [String],
  
  // Cost and Billing
  cost: {
    estimated: Number,
    actual: Number,
    currency: {
      type: String,
      default: 'USD'
    },
    breakdown: mongoose.Schema.Types.Mixed
  },
  
  // Audit Trail
  auditLog: [{
    action: String,
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    details: mongoose.Schema.Types.Mixed
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
labSchema.index({ createdBy: 1, status: 1 });
labSchema.index({ organization: 1, status: 1 });
labSchema.index({ status: 1, 'session.autoDestroyAt': 1 });
labSchema.index({ tags: 1 });
labSchema.index({ createdAt: -1 });

// Virtual for lab duration
labSchema.virtual('totalDuration').get(function() {
  if (this.session.startedAt && this.session.endedAt) {
    return Math.round((this.session.endedAt - this.session.startedAt) / (1000 * 60)); // in minutes
  }
  return null;
});

// Virtual for time remaining
labSchema.virtual('timeRemaining').get(function() {
  if (this.session.autoDestroyAt && this.status === 'running') {
    const now = new Date();
    const remaining = Math.round((this.session.autoDestroyAt - now) / (1000 * 60)); // in minutes
    return Math.max(0, remaining);
  }
  return null;
});

// Pre-save middleware to set auto-destroy time
labSchema.pre('save', function(next) {
  // Set auto-destroy time when lab starts running
  if (this.isModified('status') && this.status === 'running' && !this.session.autoDestroyAt) {
    this.session.autoDestroyAt = new Date(Date.now() + (4 * 60 * 60 * 1000)); // 4 hours from now
  }
  
  // Set session start time
  if (this.isModified('status') && this.status === 'running' && !this.session.startedAt) {
    this.session.startedAt = new Date();
  }
  
  // Set session end time
  if (this.isModified('status') && ['completed', 'destroyed', 'failed'].includes(this.status) && !this.session.endedAt) {
    this.session.endedAt = new Date();
  }
  
  next();
});

// Static method to get labs by user
labSchema.statics.getByUser = function(userId, status = null) {
  const query = { 
    $or: [
      { createdBy: userId },
      { 'collaborators.userId': userId }
    ]
  };
  
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .populate('createdBy', 'name email')
    .populate('collaborators.userId', 'name email')
    .sort({ createdAt: -1 });
};

// Static method to get running labs that need cleanup
labSchema.statics.getLabsNeedingCleanup = function() {
  return this.find({
    status: 'running',
    'session.autoDestroyAt': { $lt: new Date() }
  });
};

// Instance method to add audit log entry
labSchema.methods.addAuditLog = function(action, performedBy, details = {}) {
  this.auditLog.push({
    action,
    performedBy,
    details
  });
  return this.save();
};

// Instance method to update deployment status
labSchema.methods.updateDeploymentStep = function(stepName, status, error = null) {
  const step = this.deploymentStatus.steps.find(s => s.name === stepName);
  if (step) {
    step.status = status;
    if (status === 'running' && !step.startedAt) {
      step.startedAt = new Date();
    }
    if (['completed', 'failed'].includes(status) && !step.completedAt) {
      step.completedAt = new Date();
    }
    if (error) {
      step.error = error;
    }
  }
  this.deploymentStatus.currentStep = stepName;
  return this.save();
};

const Lab = mongoose.model('Lab', labSchema);

module.exports = Lab;

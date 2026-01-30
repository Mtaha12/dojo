const mongoose = require('mongoose');

const workspaceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Workspace name is required'],
    maxlength: [255, 'Workspace name cannot exceed 255 characters'],
    trim: true
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
    trim: true
  },
  domain: {
    type: String,
    required: [true, 'Corporate domain is required'],
    lowercase: true,
    trim: true
  },
  
  // Workspace type
  type: {
    type: String,
    enum: {
      values: ['personal', 'team', 'enterprise'],
      message: 'Workspace type must be: personal, team, or enterprise'
    },
    default: 'personal'
  },
  
  // Default workspace flag
  isDefault: {
    type: Boolean,
    default: false
  },
  
  // Profile information
  industry: {
    type: String,
    trim: true
  },
  country: {
    type: String,
    trim: true
  },
  
  // Focus Areas
  focusAreas: {
    security: [{
      type: String,
      enum: ['Financial Protection', 'Network Security', 'Identity & Access Management', 
             'Data Protection', 'Cloud Security', 'Vulnerability Management', 
             'Incident Response', 'Compliance Management', 'Threat Intelligence', 
             'Security Awareness', 'Application Security', 'Zero Trust Architecture']
    }],
    business: [{
      type: String,
      enum: ['Business Intelligence', 'Collaboration Tools', 'Project Management', 
             'Customer Relationship Management']
    }]
  },
  
  // Compliance Standards
  complianceStandards: [{
    type: String,
    enum: ['HIPAA', 'PCI DSS', 'SOX', 'GDPR', 'CCPA', 'ISO 27001', 
           'NIST Cybersecurity Framework', 'FedRAMP', 'FISMA', 'CIS Controls', 
           'COBIT', 'ITIL', 'CMMC', 'NERC CIP', 'FFIEC', 'GLBA', 'FERPA', 'COSO']
  }],
  
  // Configuration Settings
  configuration: {
    resourceManagement: {
      storageLimit: {
        type: Number,
        default: 50 // GB
      },
      computeResources: {
        type: String,
        enum: ['Small (2 vCPU, 4GB RAM)', 'Medium (4 vCPU, 8GB RAM)', 'Large (8 vCPU, 16GB RAM)'],
        default: 'Medium (4 vCPU, 8GB RAM)'
      },
      maxLabDuration: {
        type: Number,
        default: 4 // hours
      },
      concurrentLabs: {
        type: Number,
        default: 3
      }
    },
    security: {
      requireMFA: {
        type: Boolean,
        default: false
      },
      allowGuestAccess: {
        type: Boolean,
        default: false
      },
      sessionTimeout: {
        type: Number,
        default: 8 // hours
      },
      ipWhitelist: [{
        type: String
      }]
    },
    integrations: {
      requireMFA: {
        type: Boolean,
        default: false
      }
    }
  },
  
  // Workspace settings
  settings: {
    visibility: {
      type: String,
      enum: ['private', 'domain', 'public'],
      default: 'private'
    },
    allowInvites: {
      type: Boolean,
      default: true
    },
    requireApproval: {
      type: Boolean,
      default: false
    },
    maxMembers: {
      type: Number,
      default: 50
    }
  },
  
  // Creator and metadata
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Workspace features and integrations
  features: {
    aiRecommendations: {
      type: Boolean,
      default: true
    },
    complianceTracking: {
      type: Boolean,
      default: true
    },
    collaborativeSearch: {
      type: Boolean,
      default: true
    },
    advancedAnalytics: {
      type: Boolean,
      default: false
    }
  },
  
  // Workspace statistics
  stats: {
    memberCount: {
      type: Number,
      default: 1
    },
    projectCount: {
      type: Number,
      default: 0
    },
    lastActivity: {
      type: Date,
      default: Date.now
    }
  },
  
  // Workspace status
  isActive: {
    type: Boolean,
    default: true
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  archivedAt: {
    type: Date
  },
  
  // Billing and subscription (for future use)
  subscription: {
    plan: {
      type: String,
      enum: ['trial', 'basic', 'professional', 'enterprise'],
      default: 'trial'
    },
    expiresAt: {
      type: Date
    },
    features: [String]
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
workspaceSchema.index({ createdBy: 1 });
workspaceSchema.index({ domain: 1 });
workspaceSchema.index({ type: 1 });
workspaceSchema.index({ 'settings.visibility': 1 });
workspaceSchema.index({ isActive: 1 });
workspaceSchema.index({ createdAt: 1 });

// Virtual for member count from workspace_members collection
workspaceSchema.virtual('members', {
  ref: 'WorkspaceMember',
  localField: '_id',
  foreignField: 'workspaceId'
});

// Pre-save middleware to update stats
workspaceSchema.pre('save', function(next) {
  if (this.isModified('isActive') && !this.isActive) {
    this.archivedAt = new Date();
    this.isArchived = true;
  }
  next();
});

// Instance method to add member count
workspaceSchema.methods.updateMemberCount = async function() {
  const WorkspaceMember = mongoose.model('WorkspaceMember');
  const count = await WorkspaceMember.countDocuments({ 
    workspaceId: this._id,
    isActive: true 
  });
  this.stats.memberCount = count;
  return this.save();
};

// Instance method to update last activity
workspaceSchema.methods.updateActivity = function() {
  this.stats.lastActivity = new Date();
  return this.save();
};

// Static method to find workspaces by domain
workspaceSchema.statics.findByDomain = function(domain) {
  return this.find({ 
    domain: domain.toLowerCase(),
    isActive: true,
    'settings.visibility': { $in: ['domain', 'public'] }
  });
};

module.exports = mongoose.model('Workspace', workspaceSchema);

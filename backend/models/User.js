const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
  // Simplified RFC-like pattern to allow broader valid emails and TLDs
  match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i, 'Please enter a valid email']
  },
  phoneNumber: {
    type: String,
    required: [true, 'Phone number is required'],
    unique: true,
    trim: true,
    match: [/^\+\d{6,15}$/, 'Please enter a valid phone number with country code'] // +216xxxxxxx
  },

  password: {
    type: String,
    required: function() {
      return !this.oauthProvider; // Password required only if not OAuth user
    },
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // Don't include password in queries by default
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [100, 'First name cannot exceed 100 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [100, 'Last name cannot exceed 100 characters']
  },
  profilePicture: {
    type: String,
    default: null,
    trim: true
  },
  
  // OAuth + MFA Integration (Okta primary, others optional)
  oktaUserId: {
    type: String,
    unique: true,
    sparse: true // Allows multiple null values
  },
  oktaGroups: [{
    type: String,
    trim: true
  }],
  authProvider: {
    type: String,
    enum: ['local', 'okta', 'linkedin', 'github'],
    default: 'local'
  },
  oauthProvider: {
    type: String,
    enum: ['okta', 'linkedin', 'github', null],
    default: null
  },
  oauthId: {
    type: String,
    sparse: true
  },
  mfaEnabled: {
    type: Boolean,
    default: false
  },
  mfaSecret: {
    type: String,
    select: false
  },
  
  // Email validation (corporate + academic)
  emailDomain: {
    type: String,
    required: true
  },
  isCorporateEmail: {
    type: Boolean,
    default: false
  },
  
  // Role and Permissions
  role: {
    type: String,
    enum: ['user', 'admin', 'superadmin'],
    default: 'user'
  },
  permissions: [{
    type: String,
    enum: ['users:read', 'users:write', 'users:delete', 'workspaces:read', 'workspaces:write', 'workspaces:delete', 'products:read', 'products:write', 'products:delete', 'vms:read', 'vms:write', 'vms:delete', 'analytics:read', 'system:admin']
  }],
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  phoneVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String,
    select: false
  },
  verificationCodeExpires:{
    type: Date,
    select: false

  },
  emailVerificationExpires: {
    type: Date,
    select: false
  },
  
  // Password Reset
  passwordResetToken: {
    type: String,
    select: false
  },
  passwordResetExpires: {
    type: Date,
    select: false
  },
  
  // Login tracking
  lastLogin: {
    type: Date
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date
  },
  
  // Email Verification System
  emailVerificationCode: {
    type: String,
    select: false
  },
  PhoneNumberVerificationCode: {
    type: String,
    select: false
  },
  phoneVerificationCode: {
    type: String,
    select: false
  },
  phoneVerificationExpires: {
    type: Date,
    select: false
  },
  emailVerificationCodeExpires: {
    type: Date,
    select: false
  },
  emailVerificationAttempts: {
    type: Number,
    default: 0,
    select: false
  },

  // Company Information (AI-detected)
  company: {
    name: {
      type: String,
      trim: true
    },
    domain: {
      type: String,
      lowercase: true
    },
    industry: {
      type: String,
      trim: true
    },
    size: {
      type: String,
      enum: ['Small (1-50 employees)', 'Medium (51-200 employees)', 'Large (201-1000 employees)', 'Enterprise (1000+ employees)', null],
      default: null
    },
    logo: {
      type: String,
      default: null
    },
    description: {
      type: String,
      trim: true
    },
    website: {
      type: String,
      trim: true
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0
    }
  },

  // Professional Identity (Step 1)
  professionalProfile: {
    role: {
      type: String,
      trim: true
    },
    customRole: {
      type: String,
      trim: true
    },
    department: {
      type: String,
      trim: true
    },
    seniority: {
      type: String,
      enum: ['Junior', 'Mid-level', 'Senior', 'Lead', 'Manager', 'Director', 'Executive', null],
      default: null
    },
    yearsOfExperience: {
      type: Number,
      min: 0
    },
    responsibilities: [{
      type: String,
      trim: true
    }],
    skills: [{
      type: String,
      trim: true
    }]
  },

  // Industry & Location (Step 2)
  industryProfile: {
    industry: {
      type: String,
      enum: [
        'Health Care and Medical',
        'Financial Services', 
        'Technology',
        'Manufacturing',
        'Government',
        'Education',
        'Retail',
        'Energy and Utilities',
        'Transportation',
        'Telecommunications',
        'Legal Services',
        'Real Estate',
        'Media & Entertainment',
        'Non-profit',
        'Consulting',
        'Other'
      ]
    },
    region: {
      type: String,
      enum: ['North America', 'Europe', 'Asia Pacific', 'Middle East and Africa', 'Latin America']
    },
    country: {
      type: String,
      trim: true
    },
    complianceRequirements: [{
      id: String,
      label: String,
      category: String,
      mandatory: {
        type: Boolean,
        default: false
      }
    }],
    regulatoryFrameworks: [{
      type: String,
      trim: true
    }]
  },

  // Security Context (Step 3)
  securityProfile: {
    maturityLevel: {
      type: String,
      enum: [
        'Basic - Just started our security program',
        'Developing - Building security capabilities', 
        'Defined - Established security processes',
        'Managed - Advanced security operations',
        'Optimized - Industry-leading security'
      ]
    },
    primarySecurityFocus: {
      type: String,
      enum: [
        'Network Security Protocols (NGFW)',
        'Endpoint Detection & Response (EDR)',
        'Identity & Access Management (IAM)',
        'Cloud Security Posture Management',
        'Data Loss Prevention (DLP)',
        'Security Information & Event Management (SIEM)',
        'Vulnerability Management',
        'Incident Response & Recovery',
        'Compliance & Governance',
        'Security Awareness & Training'
      ]
    },
    biggestSecurityChallenge: {
      type: String,
      enum: [
        'Implementing comprehensive threat detection',
        'Managing security across hybrid environments',
        'Ensuring compliance with regulations',
        'Building security awareness across teams',
        'Securing cloud infrastructure',
        'Managing identity and access controls',
        'Responding to security incidents effectively',
        'Balancing security with business productivity',
        'Managing third-party security risks',
        'Keeping up with evolving threats'
      ]
    },
    currentSecurityTools: [{
      category: String,
      name: String,
      vendor: String
    }],
    securityBudget: {
      type: String,
      enum: ['<$50K', '$50K-$250K', '$250K-$1M', '$1M-$5M', '>$5M', 'Not disclosed']
    },
    riskTolerance: {
      type: String,
      enum: ['Low', 'Medium', 'High']
    }
  },

  // Profile Reference
  profile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'UserProfile'
  },
  profileCompleted: {
    type: Boolean,
    default: false
  },
  profileCompletedAt: {
    type: Date
  },
  
  // Legacy Profiling Status (keeping for compatibility)
  profilingStatus: {
    type: String,
    enum: ['pending', 'in_progress', 'completed'],
    default: 'pending'
  },
  legacyProfilingStatus: {
    isComplete: {
      type: Boolean,
      default: false
    },
    currentStep: {
      type: Number,
      default: 1,
      min: 1,
      max: 3
    },
    completedSteps: [{
      step: Number,
      completedAt: Date,
      data: mongoose.Schema.Types.Mixed
    }],
    aiSuggestions: {
      role: [{
        suggestion: String,
        confidence: Number,
        source: String
      }],
      industry: [{
        suggestion: String,
        confidence: Number,
        source: String
      }],
      compliance: [{
        framework: String,
        mandatory: Boolean,
        confidence: Number,
        reason: String
      }],
      securityTools: [{
        category: String,
        tool: String,
        priority: String,
        reason: String
      }]
    }
  },

  // Avatar and preferences
  avatar: {
    type: String,
    default: null
  },
  preferences: {
    language: {
      type: String,
      default: 'en'
    },
    timezone: {
      type: String,
      default: 'UTC'
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      },
      securityAlerts: {
        type: Boolean,
        default: true
      },
      weeklyDigest: {
        type: Boolean,
        default: true
      }
    },
    dashboard: {
      layout: {
        type: String,
        default: 'default'
      },
      widgets: [{
        type: String,
        position: Number,
        settings: mongoose.Schema.Types.Mixed
      }]
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ emailDomain: 1 });
userSchema.index({ oktaUserId: 1 });
userSchema.index({ oauthProvider: 1, oauthId: 1 });
userSchema.index({ createdAt: 1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for account locked status
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only hash password if it's modified and exists
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  
  try {
    const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    this.password = await bcrypt.hash(this.password, rounds);
    next();
  } catch (error) {
    next(error);
  }
});

// Pre-save middleware to extract email domain
userSchema.pre('save', function(next) {
  if (this.isModified('email')) {
    this.emailDomain = this.email.split('@')[1];
    
    // Check if it's a corporate email (not personal)
    const personalDomains = [
      'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 
      'aol.com', 'icloud.com', 'protonmail.com', 'tutanota.com',
      'live.com', 'me.com', 'mac.com', 'msn.com', 'ymail.com'
    ];
    
    // Consider all non-personal domains as corporate (including universities)
    this.isCorporateEmail = !personalDomains.includes(this.emailDomain);
  }
  next();
});

// Instance method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

// Instance method to increment login attempts
userSchema.methods.incLoginAttempts = function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 }
    });
  }
  
  const updates = { $inc: { loginAttempts: 1 } };
  
  // Lock account after 5 failed attempts for 2 hours
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // 2 hours
  }
  
  return this.updateOne(updates);
};

// Instance method to reset login attempts
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 },
    $set: { lastLogin: new Date() }
  });
};

// Static method to find by email
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

// Static method to validate corporate email
userSchema.statics.validateCorporateEmail = function(email) {
  const domain = email.split('@')[1];
  
  // List of personal email domains to block
  const personalDomains = [
    'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 
    'aol.com', 'icloud.com', 'protonmail.com', 'tutanota.com',
    'live.com', 'me.com', 'mac.com', 'msn.com', 'ymail.com'
  ];
  
  // Check if it's a personal domain
  const isPersonal = personalDomains.includes(domain);
  
  // Allow all non-personal domains (including universities, organizations, companies)
  // Universities and educational institutions often have corporate security needs
  return !isPersonal;
};

module.exports = mongoose.model('User', userSchema);

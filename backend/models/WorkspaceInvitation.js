const mongoose = require('mongoose');
const crypto = require('crypto');

const workspaceInvitationSchema = new mongoose.Schema({
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  
  // Invitation status
  status: {
    type: String,
    enum: ['pending', 'inviting', 'validated', 'accepted', 'declined', 'expired', 'cancelled'],
    default: 'pending'
  },
  
  // User reference (if user exists)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Invited by
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Role to assign when accepted
  role: {
    type: String,
    enum: ['admin', 'manager', 'member', 'viewer'],
    default: 'member'
  },
  
  // Invitation token (for non-existing users)
  inviteToken: {
    type: String,
    unique: true,
    sparse: true
  },
  inviteTokenHash: {
    type: String,
    select: false
  },
  
  // Token expiration (default 7 days)
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
  },
  
  // Email tracking
  emailSent: {
    type: Boolean,
    default: false
  },
  emailSentAt: {
    type: Date
  },
  emailAttempts: {
    type: Number,
    default: 0
  },
  lastEmailAttemptAt: {
    type: Date
  },
  
  // Acceptance tracking
  acceptedAt: {
    type: Date
  },
  declinedAt: {
    type: Date
  },
  declineReason: {
    type: String
  },
  
  // Personal message from inviter
  personalMessage: {
    type: String,
    maxlength: 500
  },
  
  // Metadata
  inviteType: {
    type: String,
    enum: ['existing_user', 'new_user'],
    required: true
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
workspaceInvitationSchema.index({ workspaceId: 1, email: 1 });
workspaceInvitationSchema.index({ inviteToken: 1 });
workspaceInvitationSchema.index({ email: 1, status: 1 });
workspaceInvitationSchema.index({ expiresAt: 1 });
workspaceInvitationSchema.index({ status: 1 });
workspaceInvitationSchema.index({ createdAt: 1 });

// Virtual for workspace details
workspaceInvitationSchema.virtual('workspace', {
  ref: 'Workspace',
  localField: 'workspaceId',
  foreignField: '_id',
  justOne: true
});

// Virtual for inviter details
workspaceInvitationSchema.virtual('inviter', {
  ref: 'User',
  localField: 'invitedBy',
  foreignField: '_id',
  justOne: true
});

// Virtual for user details (if exists)
workspaceInvitationSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true
});

// Virtual to check if expired
workspaceInvitationSchema.virtual('isExpired').get(function() {
  return this.expiresAt && this.expiresAt < new Date();
});

// Pre-save middleware to update status based on expiration
workspaceInvitationSchema.pre('save', function(next) {
  // Auto-expire if past expiration date
  if (this.expiresAt && this.expiresAt < new Date() && this.status === 'pending') {
    this.status = 'expired';
  }
  
  // Set validated status if user exists
  if (this.userId && this.status === 'pending') {
    this.status = 'validated';
  }
  
  next();
});

// Instance method to generate invite token
workspaceInvitationSchema.methods.generateInviteToken = function() {
  // Generate random token
  const token = crypto.randomBytes(32).toString('hex');
  
  // Hash token and set to inviteTokenHash field
  this.inviteTokenHash = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
  
  // Store unhashed token temporarily (to send in email)
  this.inviteToken = token;
  
  return token;
};

// Instance method to verify token
workspaceInvitationSchema.methods.verifyInviteToken = function(token) {
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
  
  return this.inviteTokenHash === hashedToken;
};

// Instance method to mark as accepted
workspaceInvitationSchema.methods.accept = async function(userId) {
  this.status = 'accepted';
  this.acceptedAt = new Date();
  if (userId) {
    this.userId = userId;
  }
  return this.save();
};

// Instance method to mark as declined
workspaceInvitationSchema.methods.decline = async function(reason = null) {
  this.status = 'declined';
  this.declinedAt = new Date();
  if (reason) {
    this.declineReason = reason;
  }
  return this.save();
};

// Instance method to mark email as sent
workspaceInvitationSchema.methods.markEmailSent = function() {
  this.emailSent = true;
  this.emailSentAt = new Date();
  this.emailAttempts += 1;
  this.lastEmailAttemptAt = new Date();
  return this.save();
};

// Instance method to resend invitation
workspaceInvitationSchema.methods.resend = function() {
  if (this.status === 'expired' || this.status === 'declined') {
    this.status = 'pending';
  }
  
  // Extend expiration by 7 days
  this.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  
  // Generate new token if needed
  if (this.inviteType === 'new_user') {
    this.generateInviteToken();
  }
  
  return this.save();
};

// Static method to find pending invitations for workspace
workspaceInvitationSchema.statics.findPendingInvitations = function(workspaceId) {
  return this.find({
    workspaceId,
    status: { $in: ['pending', 'validated'] },
    expiresAt: { $gt: new Date() }
  })
    .populate('inviter', 'firstName lastName email')
    .populate('user', 'firstName lastName email avatar')
    .sort({ createdAt: -1 });
};

// Static method to find invitation by token
workspaceInvitationSchema.statics.findByToken = function(token) {
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
  
  return this.findOne({
    inviteTokenHash: hashedToken,
    status: { $in: ['pending', 'validated'] },
    expiresAt: { $gt: new Date() }
  })
    .populate('workspace')
    .populate('inviter', 'firstName lastName email');
};

// Static method to check if email already invited to workspace
workspaceInvitationSchema.statics.checkExistingInvitation = async function(workspaceId, email) {
  const existing = await this.findOne({
    workspaceId,
    email: email.toLowerCase(),
    status: { $in: ['pending', 'validated', 'accepted'] }
  });
  
  return existing;
};

// Static method to cleanup expired invitations
workspaceInvitationSchema.statics.cleanupExpired = async function() {
  const result = await this.updateMany(
    {
      expiresAt: { $lt: new Date() },
      status: { $in: ['pending', 'validated'] }
    },
    {
      $set: { status: 'expired' }
    }
  );
  
  return result;
};

module.exports = mongoose.model('WorkspaceInvitation', workspaceInvitationSchema);

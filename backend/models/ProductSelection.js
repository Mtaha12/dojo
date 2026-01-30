/**
 * Product Selection Model
 * Bridge table for user product selections with workspaces
 * Tracks which products users select and their use cases
 */

const mongoose = require('mongoose');

const productSelectionSchema = new mongoose.Schema({
  // User reference
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Workspace reference
  workspace_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    required: true,
    index: true
  },
  
  // Product ID from Neo4j (INTEGER reference)
  product_id: {
    type: Number,
    required: true,
    index: true
  },
  
  // When the product was selected
  selected_at: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Use case for this selection
  use_case: {
    type: String,
    required: true,
    trim: true
  },
  
  // Optional: User's specific requirements or notes
  requirements: {
    type: String,
    trim: true
  },
  
  // Optional: Budget allocated for this product
  budget: {
    type: String,
    enum: ['low', 'medium', 'high', 'enterprise'],
    default: 'medium'
  },
  
  // Status of deployment
  deployment_status: {
    type: String,
    enum: ['selected', 'planning', 'deploying', 'deployed', 'failed', 'archived'],
    default: 'selected',
    index: true
  },
  
  // Deployment details (if deployed)
  deployment_details: {
    deployment_id: String,
    deployed_at: Date,
    platform: String, // 'ec2' or 'eks'
    region: String,
    instance_id: String,
    status: String
  },
  
  // Integration selections (references to other products)
  selected_integrations: [{
    product_id: Number,
    integration_type: String,
    configured: Boolean
  }],
  
  // Metadata
  metadata: {
    source: String, // 'manual', 'ai-recommendation', 'template'
    confidence_score: Number, // If AI-recommended
    alternative_products: [Number], // Other products that were considered
    selection_reason: String
  },
  
  // Tracking
  is_active: {
    type: Boolean,
    default: true
  },
  
  archived_at: Date,
  archived_reason: String

}, {
  timestamps: true,
  collection: 'user_product_selections'
});

// Compound indexes for efficient queries
productSelectionSchema.index({ user_id: 1, workspace_id: 1 });
productSelectionSchema.index({ user_id: 1, product_id: 1 });
productSelectionSchema.index({ workspace_id: 1, product_id: 1 });
productSelectionSchema.index({ user_id: 1, workspace_id: 1, product_id: 1 }, { unique: true });

// Instance methods

/**
 * Mark selection as deployed
 */
productSelectionSchema.methods.markAsDeployed = function(deploymentInfo) {
  this.deployment_status = 'deployed';
  this.deployment_details = {
    ...this.deployment_details,
    ...deploymentInfo,
    deployed_at: new Date()
  };
  return this.save();
};

/**
 * Archive this selection
 */
productSelectionSchema.methods.archive = function(reason) {
  this.is_active = false;
  this.deployment_status = 'archived';
  this.archived_at = new Date();
  this.archived_reason = reason;
  return this.save();
};

/**
 * Add integration to selection
 */
productSelectionSchema.methods.addIntegration = function(productId, integrationType) {
  if (!this.selected_integrations) {
    this.selected_integrations = [];
  }
  
  // Check if already exists
  const exists = this.selected_integrations.some(int => int.product_id === productId);
  if (!exists) {
    this.selected_integrations.push({
      product_id: productId,
      integration_type: integrationType,
      configured: false
    });
  }
  
  return this.save();
};

// Static methods

/**
 * Get all selections for a user in a workspace
 */
productSelectionSchema.statics.getWorkspaceSelections = async function(userId, workspaceId) {
  return this.find({
    user_id: userId,
    workspace_id: workspaceId,
    is_active: true
  }).sort({ selected_at: -1 });
};

/**
 * Get all product IDs selected by user in workspace
 */
productSelectionSchema.statics.getProductIds = async function(userId, workspaceId) {
  const selections = await this.find({
    user_id: userId,
    workspace_id: workspaceId,
    is_active: true
  }).select('product_id');
  
  return selections.map(s => s.product_id);
};

/**
 * Check if product already selected
 */
productSelectionSchema.statics.isProductSelected = async function(userId, workspaceId, productId) {
  const count = await this.countDocuments({
    user_id: userId,
    workspace_id: workspaceId,
    product_id: productId,
    is_active: true
  });
  
  return count > 0;
};

/**
 * Get selection with integration details
 */
productSelectionSchema.statics.getSelectionWithIntegrations = async function(userId, workspaceId, productId) {
  return this.findOne({
    user_id: userId,
    workspace_id: workspaceId,
    product_id: productId,
    is_active: true
  });
};

/**
 * Get deployment statistics for workspace
 */
productSelectionSchema.statics.getDeploymentStats = async function(workspaceId) {
  return this.aggregate([
    {
      $match: {
        workspace_id: mongoose.Types.ObjectId(workspaceId),
        is_active: true
      }
    },
    {
      $group: {
        _id: '$deployment_status',
        count: { $sum: 1 }
      }
    }
  ]);
};

// Virtual for days since selection
productSelectionSchema.virtual('days_since_selection').get(function() {
  const now = new Date();
  const diff = now - this.selected_at;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
});

// Ensure virtuals are included in JSON
productSelectionSchema.set('toJSON', { virtuals: true });
productSelectionSchema.set('toObject', { virtuals: true });

const ProductSelection = mongoose.model('ProductSelection', productSelectionSchema);

module.exports = ProductSelection;

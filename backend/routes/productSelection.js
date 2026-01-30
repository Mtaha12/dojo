/**
 * Product Selection Routes
 * Handles user product selections with MongoDB persistence and Neo4j integration
 */

const express = require('express');
const router = express.Router();
const ProductSelection = require('../models/ProductSelection');
const neo4jService = require('../services/neo4jService');
const { authenticateToken } = require('../middleware/auth');

/**
 * POST /api/product-selections
 * Add a product to user's workspace selection
 * 
 * Body:
 * {
 *   "product_id": 7,
 *   "workspace_id": "user_workspace_object_id",
 *   "use_case": "SIEM monitoring",
 *   "requirements": "Monitor 100 endpoints",
 *   "budget": "medium"
 * }
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { product_id, workspace_id, use_case, requirements, budget } = req.body;
    const user_id = req.user._id;

    // Validation
    if (!product_id || !workspace_id || !use_case) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: product_id, workspace_id, use_case'
      });
    }

    // Check if product exists in Neo4j
    const productExists = await neo4jService.getProductById(product_id);
    if (!productExists) {
      return res.status(404).json({
        success: false,
        message: `Product with ID ${product_id} not found in catalog`
      });
    }

    // Check if already selected
    const existingSelection = await ProductSelection.findOne({
      user_id,
      workspace_id,
      product_id,
      is_active: true
    });

    if (existingSelection) {
      return res.status(409).json({
        success: false,
        message: 'Product already selected in this workspace',
        selection: existingSelection
      });
    }

    // Get product details from Neo4j
    const productDetails = await neo4jService.getProductWithRelationships(product_id);

    // Create selection
    const selection = new ProductSelection({
      user_id,
      workspace_id,
      product_id,
      use_case,
      requirements,
      budget: budget || 'medium',
      metadata: {
        source: 'manual',
        alternative_products: []
      }
    });

    await selection.save();

    // Log analytics event (optional)
    // await analyticsService.track('product_selected', { user_id, product_id, workspace_id });

    res.status(201).json({
      success: true,
      message: 'Product added to workspace',
      data: {
        selection,
        product: productDetails
      }
    });

  } catch (error) {
    console.error('Error adding product selection:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add product selection',
      error: error.message
    });
  }
});

/**
 * GET /api/product-selections/workspace/:workspace_id
 * Get all product selections for a workspace
 */
router.get('/workspace/:workspace_id', authenticateToken, async (req, res) => {
  try {
    const { workspace_id } = req.params;
    const user_id = req.user._id;

    // Get selections from MongoDB
    const selections = await ProductSelection.find({
      user_id,
      workspace_id,
      is_active: true
    }).sort({ selected_at: -1 });

    // Get product IDs
    const productIds = selections.map(s => s.product_id);

    // If no selections, return empty
    if (productIds.length === 0) {
      return res.json({
        success: true,
        data: {
          selections: [],
          products: [],
          count: 0
        }
      });
    }

    // Get product details from Neo4j
    const products = await neo4jService.getProductsByIds(productIds);

    // Get integrations for each product
    const productsWithIntegrations = await Promise.all(
      products.map(async (product) => {
        const integrations = await neo4jService.getProductIntegrations(product.product_id);
        return {
          ...product,
          available_integrations: integrations
        };
      })
    );

    // Merge selections with product data
    const enrichedSelections = selections.map(selection => {
      const product = productsWithIntegrations.find(p => p.product_id === selection.product_id);
      return {
        selection: selection.toJSON(),
        product
      };
    });

    res.json({
      success: true,
      data: {
        selections: enrichedSelections,
        count: selections.length,
        workspace_id
      }
    });

  } catch (error) {
    console.error('Error fetching workspace selections:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch selections',
      error: error.message
    });
  }
});

/**
 * GET /api/product-selections/:selection_id
 * Get details of a specific selection with integrations
 */
router.get('/:selection_id', authenticateToken, async (req, res) => {
  try {
    const { selection_id } = req.params;
    const user_id = req.user._id;

    const selection = await ProductSelection.findOne({
      _id: selection_id,
      user_id,
      is_active: true
    });

    if (!selection) {
      return res.status(404).json({
        success: false,
        message: 'Selection not found'
      });
    }

    // Get full product details with relationships
    const product = await neo4jService.getProductWithRelationships(selection.product_id);

    // Get recommended integrations
    const integrations = await neo4jService.getProductIntegrations(selection.product_id);

    res.json({
      success: true,
      data: {
        selection,
        product,
        integrations
      }
    });

  } catch (error) {
    console.error('Error fetching selection details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch selection details',
      error: error.message
    });
  }
});

/**
 * PUT /api/product-selections/:selection_id/integrations
 * Add integration to a product selection
 * 
 * Body:
 * {
 *   "integration_product_id": 2,
 *   "integration_type": "siem"
 * }
 */
router.put('/:selection_id/integrations', authenticateToken, async (req, res) => {
  try {
    const { selection_id } = req.params;
    const { integration_product_id, integration_type } = req.body;
    const user_id = req.user._id;

    const selection = await ProductSelection.findOne({
      _id: selection_id,
      user_id,
      is_active: true
    });

    if (!selection) {
      return res.status(404).json({
        success: false,
        message: 'Selection not found'
      });
    }

    // Check if integration product exists
    const integrationProduct = await neo4jService.getProductById(integration_product_id);
    if (!integrationProduct) {
      return res.status(404).json({
        success: false,
        message: 'Integration product not found'
      });
    }

    // Check if integration product is also selected
    const integrationSelected = await ProductSelection.isProductSelected(
      user_id,
      selection.workspace_id,
      integration_product_id
    );

    if (!integrationSelected) {
      return res.status(400).json({
        success: false,
        message: 'Integration product must be selected first',
        recommendation: `Please add ${integrationProduct.name} to your workspace first`
      });
    }

    // Add integration
    await selection.addIntegration(integration_product_id, integration_type);

    // Get updated selection
    const updatedSelection = await ProductSelection.findById(selection_id);

    res.json({
      success: true,
      message: 'Integration added successfully',
      data: {
        selection: updatedSelection,
        integration_product: integrationProduct
      }
    });

  } catch (error) {
    console.error('Error adding integration:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add integration',
      error: error.message
    });
  }
});

/**
 * PUT /api/product-selections/:selection_id/deployment
 * Update deployment status
 * 
 * Body:
 * {
 *   "status": "deployed",
 *   "deployment_id": "i-1234567890",
 *   "platform": "ec2",
 *   "region": "us-east-1"
 * }
 */
router.put('/:selection_id/deployment', authenticateToken, async (req, res) => {
  try {
    const { selection_id } = req.params;
    const { status, deployment_id, platform, region, instance_id } = req.body;
    const user_id = req.user._id;

    const selection = await ProductSelection.findOne({
      _id: selection_id,
      user_id,
      is_active: true
    });

    if (!selection) {
      return res.status(404).json({
        success: false,
        message: 'Selection not found'
      });
    }

    // Update deployment status
    selection.deployment_status = status;
    selection.deployment_details = {
      deployment_id,
      platform,
      region,
      instance_id,
      status,
      deployed_at: status === 'deployed' ? new Date() : selection.deployment_details?.deployed_at
    };

    await selection.save();

    res.json({
      success: true,
      message: 'Deployment status updated',
      data: { selection }
    });

  } catch (error) {
    console.error('Error updating deployment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update deployment status',
      error: error.message
    });
  }
});

/**
 * DELETE /api/product-selections/:selection_id
 * Remove (archive) a product selection
 */
router.delete('/:selection_id', authenticateToken, async (req, res) => {
  try {
    const { selection_id } = req.params;
    const { reason } = req.body;
    const user_id = req.user._id;

    const selection = await ProductSelection.findOne({
      _id: selection_id,
      user_id,
      is_active: true
    });

    if (!selection) {
      return res.status(404).json({
        success: false,
        message: 'Selection not found'
      });
    }

    // Archive instead of delete
    await selection.archive(reason || 'User removed');

    res.json({
      success: true,
      message: 'Product selection removed',
      data: { selection_id }
    });

  } catch (error) {
    console.error('Error removing selection:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove selection',
      error: error.message
    });
  }
});

/**
 * GET /api/product-selections/workspace/:workspace_id/stats
 * Get deployment statistics for workspace
 */
router.get('/workspace/:workspace_id/stats', authenticateToken, async (req, res) => {
  try {
    const { workspace_id } = req.params;
    const user_id = req.user._id;

    // Get all selections
    const selections = await ProductSelection.find({
      user_id,
      workspace_id,
      is_active: true
    });

    // Count by status
    const stats = {
      total: selections.length,
      by_status: {},
      by_budget: {},
      platforms: { ec2: 0, eks: 0 }
    };

    selections.forEach(sel => {
      // Status
      const status = sel.deployment_status;
      stats.by_status[status] = (stats.by_status[status] || 0) + 1;

      // Budget
      const budget = sel.budget;
      stats.by_budget[budget] = (stats.by_budget[budget] || 0) + 1;

      // Platform
      if (sel.deployment_details?.platform) {
        const platform = sel.deployment_details.platform;
        stats.platforms[platform] = (stats.platforms[platform] || 0) + 1;
      }
    });

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
});

module.exports = router;

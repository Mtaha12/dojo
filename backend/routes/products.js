/**
 * Products Routes
 * Handles product search and queries from Neo4j
 * Updated to use AWS Gateway format (V2)
 */

const express = require('express');
const router = express.Router();
const neo4jService = require('../services/neo4jServiceV2');
const logger = require('../utils/logger');

/**
 * @route   POST /api/products/search
 * @desc    Search products with filters
 * @access  Public
 */
router.post('/search', async (req, res) => {
  try {
    const {
      query = '',
      filters = {},
      limit = 10
    } = req.body;

    // Build filters for V2 service
    const searchFilters = {
      limit: limit
    };

    // Map old filter names to new V2 format
    if (filters.cost_tier) searchFilters.cost_tier = filters.cost_tier;
    if (filters.platform) searchFilters.platform = filters.platform;
    if (filters.category) searchFilters.category = filters.category;

    logger.info(`🔍 Product search V2: "${query}" | filters: ${JSON.stringify(searchFilters)}`);

    const products = await neo4jService.searchProducts(query, searchFilters);

    res.json({
      status: 'success',
      message: `Found ${products.length} products`,
      data: {
        products,
        total: products.length,
        search_criteria: {
          query,
          filters: searchFilters
        }
      }
    });

  } catch (error) {
    logger.error(`Product search error: ${error.message}`);
    res.status(500).json({
      status: 'error',
      message: 'Product search failed',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/products/:productId
 * @desc    Get product by ID
 * @access  Public
 */
router.get('/:productId', async (req, res) => {
  try {
    const { productId } = req.params;

    const product = await neo4jService.getProductById(productId);

    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: 'Product not found'
      });
    }

    res.json({
      status: 'success',
      data: product
    });

  } catch (error) {
    logger.error(`Get product error: ${error.message}`);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve product',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/products/categories/all
 * @desc    Get all product categories
 * @access  Public
 */
router.get('/categories/all', async (req, res) => {
  try {
    const categories = await neo4jService.getAllCategories();

    res.json({
      status: 'success',
      data: {
        categories,
        total: categories.length
      }
    });

  } catch (error) {
    logger.error(`Get categories error: ${error.message}`);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve categories',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/products/use-cases/all
 * @desc    Get all security use cases
 * @access  Public
 */
router.get('/use-cases/all', async (req, res) => {
  try {
    const useCases = await neo4jService.getAllUseCases();

    res.json({
      status: 'success',
      data: {
        use_cases: useCases,
        total: useCases.length
      }
    });

  } catch (error) {
    logger.error(`Get use cases error: ${error.message}`);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve use cases',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/products/stats
 * @desc    Get database statistics
 * @access  Public
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await neo4jService.getDatabaseStats();

    res.json({
      status: 'success',
      data: stats
    });

  } catch (error) {
    logger.error(`Get stats error: ${error.message}`);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve statistics',
      error: error.message
    });
  }
});

module.exports = router;

/**
 * Lab Deployment Routes
 * Handles product-based AWS lab deployments
 */

const express = require('express');
const router = express.Router();
const axios = require('axios');
const neo4jService = require('../services/neo4jService');
const logger = require('../utils/logger');

// AWS Gateway Configuration
const AWS_GATEWAY_URL = process.env.AWS_GATEWAY_URL || 
  'https://top391aesa.execute-api.eu-central-1.amazonaws.com/v7/labs/deploy';
const AWS_API_KEY = process.env.AWS_API_KEY || '';
const AWS_DEMO_MODE = process.env.AWS_DEMO_MODE === 'true';

// Log AWS configuration at startup
if (AWS_DEMO_MODE) {
  logger.info('🎭 AWS Lab Deployment - DEMO MODE enabled (deployments will be simulated)');
} else {
  logger.info(`🌐 AWS Lab Deployment - Production mode (using ${AWS_GATEWAY_URL})`);
  if (!AWS_API_KEY) {
    logger.warn('⚠️ AWS_API_KEY not configured - deployments may fail');
  }
}

/**
 * @route   POST /api/labs/deploy
 * @desc    Deploy a product as an AWS lab
 * @access  Protected
 */
router.post('/deploy', async (req, res) => {
  try {
    const {
      product_id,
      user_name,
      client_email,
      customizations = {}
    } = req.body;

    // Validate required fields
    if (!product_id) {
      return res.status(400).json({
        status: 'error',
        message: 'product_id is required'
      });
    }

    if (!user_name || !client_email) {
      return res.status(400).json({
        status: 'error',
        message: 'user_name and client_email are required'
      });
    }

    logger.info(`🚀 Lab deployment requested: ${product_id} for ${user_name}`);

    // Get product and AWS config from Neo4j
    const product = await neo4jService.getProductById(product_id);

    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: `Product ${product_id} not found`
      });
    }

    if (!product.aws_config) {
      return res.status(400).json({
        status: 'error',
        message: `Product ${product.name} does not have AWS deployment configuration`
      });
    }

    const awsConfig = product.aws_config;
    logger.info(`Found AWS config for ${product.name}: ${awsConfig.service_type}`);

    // Build AWS deployment payload based on service type
    let payload;
    const timestamp = Date.now();
    const safeName = product.name.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();

    if (awsConfig.service_type === 'ec2') {
      // EC2 Deployment
      payload = {
        file_name: `${safeName}_${timestamp}`,
        user_name,
        client_email,
        service_type: 'ec2',
        instances: {
          [`${safeName}-vm`]: {
            name: `${safeName}-${timestamp}`,
            ami: awsConfig.ami_id || 'ami-0c55b159cbfafe1f0',
            instance_type: awsConfig.instance_type || 't3.xlarge',
            security_groups: customizations.security_groups || ['sg-default'],
            subnet_id: customizations.subnet_id || 'subnet-default',
            tools_to_install: awsConfig.installation_script ? [awsConfig.installation_script] : [],
            tags: {
              Product: product.name,
              Vendor: product.vendor,
              Category: product.category,
              Environment: 'lab',
              Owner: user_name,
              DeployedBy: 'SamurAI-Dojo',
              Timestamp: new Date().toISOString()
            }
          }
        }
      };
    } else if (awsConfig.service_type === 'eks') {
      // EKS/Kubernetes Deployment
      payload = {
        user_name,
        client_email,
        service_type: 'eks',
        eks: {
          cluster_name: `${safeName}-cluster-${timestamp}`,
          kubernetes_version: awsConfig.kubernetes_version || '1.29',
          vpc_id: customizations.vpc_id || '',
          subnet_ids: customizations.subnet_ids || [],
          use_fargate: awsConfig.use_fargate || false,
          Owner: user_name,
          tags: {
            Product: product.name,
            Vendor: product.vendor,
            Environment: 'lab'
          },
          tools_to_install: awsConfig.helm_chart ? [awsConfig.helm_chart] : []
        }
      };
    } else if (awsConfig.service_type === 'saas') {
      // SaaS products don't need infrastructure deployment
      return res.json({
        status: 'success',
        message: `${product.name} is a SaaS product and doesn't require infrastructure deployment`,
        data: {
          product: product.name,
          vendor: product.vendor,
          deployment_type: 'saas',
          website: product.website,
          setup_instructions: 'Please visit the vendor website to sign up and configure'
        }
      });
    } else {
      return res.status(400).json({
        status: 'error',
        message: `Unsupported service type: ${awsConfig.service_type}`
      });
    }

    logger.info(`AWS Payload prepared:`, JSON.stringify(payload, null, 2));

    let response;

    // Demo Mode: Simulate deployment without calling AWS
    if (AWS_DEMO_MODE) {
      logger.info('🎭 DEMO MODE: Simulating AWS deployment (not calling real AWS Gateway)');
      
      // Simulate a successful AWS response
      response = {
        status: 200,
        data: {
          s3_key: `demo-deployments/${safeName}-${timestamp}.json`,
          console_url: `https://jenkins.demo.com/job/${safeName}/build/${timestamp}`,
          deployment_id: `demo-${timestamp}`,
          status: 'initiated',
          message: 'Demo deployment simulated successfully',
          estimated_time: product.deployment_time || '15-20 minutes'
        }
      };
      
      logger.info('✅ Demo deployment simulated successfully');
    } else {
      // Production Mode: Call real AWS Gateway
      logger.info(`🌐 Calling AWS Gateway: ${AWS_GATEWAY_URL}`);
      
      // Prepare headers
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Add API key if configured
      if (AWS_API_KEY) {
        headers['x-api-key'] = AWS_API_KEY;
        logger.info('✅ Using AWS API Key for authentication');
      } else {
        logger.warn('⚠️ No AWS API Key configured - request may fail if endpoint requires authentication');
      }
      
      response = await axios.post(AWS_GATEWAY_URL, payload, {
        headers,
        timeout: 60000 // 60 seconds
      });

      logger.info(`✅ AWS Gateway response: ${response.status}`);
    }

    // Return success response
    res.json({
      status: 'success',
      message: 'Lab deployment initiated successfully',
      data: {
        product: product.name,
        vendor: product.vendor,
        deployment_type: awsConfig.service_type,
        deployment_time: product.deployment_time,
        difficulty: product.difficulty,
        s3_key: response.data.s3_key || null,
        jenkins_console: response.data.console_url || null,
        estimated_time: product.deployment_time,
        aws_payload: payload
      }
    });

  } catch (error) {
    logger.error(`❌ Lab deployment error: ${error.message}`);
    
    if (error.response) {
      // AWS Gateway returned an error
      logger.error(`AWS Gateway error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      
      // Special handling for authentication errors
      if (error.response.status === 403 && error.response.data?.message === 'Missing Authentication Token') {
        logger.error('⚠️ AWS API Gateway authentication failed. Please check:');
        logger.error('   1. AWS_API_KEY environment variable is set');
        logger.error('   2. AWS Gateway URL is correct');
        logger.error('   3. API Gateway resource and method are configured');
        return res.status(503).json({
          status: 'error',
          message: 'AWS Gateway authentication required. Please configure AWS_API_KEY environment variable.',
          details: 'Contact your administrator to obtain the AWS API Gateway key.',
          error: error.response.data
        });
      }
      
      return res.status(error.response.status).json({
        status: 'error',
        message: 'AWS deployment failed',
        error: error.response.data
      });
    }

    res.status(500).json({
      status: 'error',
      message: 'Lab deployment failed',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/labs/product/:productId/deployment-config
 * @desc    Get AWS deployment configuration for a product
 * @access  Protected
 */
router.get('/product/:productId/deployment-config', async (req, res) => {
  try {
    const { productId } = req.params;

    const awsConfig = await neo4jService.getAWSDeploymentConfig(productId);

    if (!awsConfig) {
      return res.status(404).json({
        status: 'error',
        message: 'AWS deployment configuration not found'
      });
    }

    res.json({
      status: 'success',
      data: awsConfig
    });

  } catch (error) {
    logger.error(`Get deployment config error: ${error.message}`);
    res.status(500).json({
      status: 'error',
      message: 'Failed to retrieve deployment configuration',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/labs/product/:productId
 * @desc    Get full product details with deployment info
 * @access  Protected
 */
router.get('/product/:productId', async (req, res) => {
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
      message: 'Failed to retrieve product details',
      error: error.message
    });
  }
});

module.exports = router;

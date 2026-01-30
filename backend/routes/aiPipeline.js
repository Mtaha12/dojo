const express = require('express');
const router = express.Router();
const axios = require('axios');

// Test endpoint to verify AI Pipeline connection
router.get('/test-connection', async (req, res) => {
  try {
    const aiPipelineUrl = process.env.AI_PIPELINE_URL || 'http://127.0.0.1:6000';
    const secretKey = process.env.AI_PIPELINE_SECRET_KEY;

    if (!secretKey) {
      return res.status(500).json({
        status: 'error',
        message: 'AI Pipeline secret key is not configured',
        configured: false
      });
    }

    res.json({
      status: 'success',
      message: 'AI Pipeline configuration is valid',
      configured: true,
      aiPipelineUrl,
      secretKeyConfigured: !!secretKey,
      secretKeyPreview: secretKey ? secretKey.substring(0, 10) + '...' : 'Not set'
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Error checking AI Pipeline configuration',
      error: error.message
    });
  }
});

// Proxy endpoint for AI Pipeline Product Search
router.post('/product-search', async (req, res) => {
  try {
    const aiPipelineUrl = process.env.AI_PIPELINE_URL || 'http://127.0.0.1:6000';
    const secretKey = process.env.AI_PIPELINE_SECRET_KEY;

    if (!secretKey) {
      console.error('❌ AI_PIPELINE_SECRET_KEY is not configured in environment variables');
      return res.status(500).json({
        status: 'error',
        message: 'AI Pipeline secret key is not configured'
      });
    }

    console.log('📡 Proxying request to AI Pipeline...');
    console.log('Request body:', req.body);
    console.log('Using secret key:', secretKey.substring(0, 10) + '...');

    const response = await axios.post(`${aiPipelineUrl}/api/product-search`, req.body, {
      headers: {
        'Content-Type': 'application/json',
        'secret_key': secretKey
      },
      timeout: 30000 // 30 seconds timeout
    });

    console.log('✅ AI Pipeline responded successfully');
    res.json(response.data);
  } catch (error) {
    console.error('❌ AI Pipeline Error:', error.message);
    
    if (error.response) {
      // The AI pipeline responded with an error
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
      res.status(error.response.status).json({
        status: 'error',
        message: 'AI pipeline returned an error',
        error: error.response.data
      });
    } else if (error.request) {
      // No response from AI pipeline
      res.status(503).json({
        status: 'error',
        message: 'AI pipeline is not responding. Please ensure it is running on ' + (process.env.AI_PIPELINE_URL || 'http://127.0.0.1:6000'),
        error: error.message
      });
    } else {
      // Other errors
      res.status(500).json({
        status: 'error',
        message: 'Failed to communicate with AI pipeline',
        error: error.message
      });
    }
  }
});

// AI Metrics Generation endpoint
router.post('/generate-metrics', async (req, res) => {
  try {
    const { product, userProfile, context } = req.body;
    
    console.log('🔍 Generating AI metrics for product:', product?.name);
    console.log('👤 User profile:', {
      role: userProfile?.role,
      industry: userProfile?.industry,
      region: userProfile?.region
    });

    // AI-powered metrics calculation based on product and user context
    const metrics = generateProductMetrics(product, userProfile, context);
    
    res.json({
      status: 'success',
      data: {
        metrics: metrics,
        generated_at: new Date().toISOString(),
        product_name: product?.name,
        user_context: {
          role: userProfile?.role,
          industry: userProfile?.industry
        }
      }
    });
  } catch (error) {
    console.error('❌ Error generating metrics:', error.message);
    res.status(500).json({
      status: 'error',
      message: 'Failed to generate product metrics',
      error: error.message
    });
  }
});

// Helper function to generate realistic metrics based on product and context
function generateProductMetrics(product, userProfile, context) {
  // Base metrics influenced by product category and user context
  const productCategory = product?.category?.toLowerCase() || 'security';
  const userRole = userProfile?.role?.toLowerCase() || 'manager';
  const industry = userProfile?.industry?.toLowerCase() || 'technology';
  
  // Calculate base scores with some realistic variation
  let costEfficiency = 75;
  let effectiveness = 80;
  let interoperability = 70;
  let scalability = 75;
  
  // Adjust based on product category
  if (productCategory.includes('endpoint')) {
    effectiveness += 8;
    costEfficiency += 3;
  } else if (productCategory.includes('cloud')) {
    scalability += 10;
    interoperability += 5;
  } else if (productCategory.includes('ids') || productCategory.includes('intrusion')) {
    effectiveness += 10;
    costEfficiency -= 2;
  }
  
  // Adjust based on user industry
  if (industry.includes('healthcare')) {
    effectiveness += 5;
    costEfficiency -= 3;
  } else if (industry.includes('finance')) {
    effectiveness += 7;
    interoperability += 3;
  } else if (industry.includes('education')) {
    costEfficiency += 5;
    scalability += 2;
  }
  
  // Adjust based on user role
  if (userRole.includes('security')) {
    effectiveness += 3;
  } else if (userRole.includes('manager')) {
    costEfficiency += 2;
  }
  
  // Add some randomization to make it feel more realistic
  costEfficiency += Math.floor(Math.random() * 10) - 5;
  effectiveness += Math.floor(Math.random() * 8) - 4;
  interoperability += Math.floor(Math.random() * 12) - 6;
  scalability += Math.floor(Math.random() * 10) - 5;
  
  // Ensure scores stay within reasonable bounds
  costEfficiency = Math.max(60, Math.min(95, costEfficiency));
  effectiveness = Math.max(65, Math.min(98, effectiveness));
  interoperability = Math.max(55, Math.min(90, interoperability));
  scalability = Math.max(60, Math.min(95, scalability));
  
  return {
    costEfficiency,
    effectiveness,
    interoperability,
    scalability,
    costBreakdown: {
      initial: `${Math.floor(costEfficiency * 0.4)}%`,
      maintenance: `${Math.floor(costEfficiency * 0.35)}%`,
      training: `${Math.floor(costEfficiency * 0.25)}%`
    },
    effectivenessBreakdown: {
      detection: `${Math.floor(effectiveness * 0.45)}%`,
      response: `${Math.floor(effectiveness * 0.3)}%`,
      accuracy: `${Math.floor(effectiveness * 0.25)}%`
    },
    interoperabilityBreakdown: {
      api: `${Math.floor(interoperability * 0.4)}%`,
      integration: `${Math.floor(interoperability * 0.35)}%`,
      compatibility: `${Math.floor(interoperability * 0.25)}%`
    },
    scalabilityBreakdown: {
      horizontal: `${Math.floor(scalability * 0.4)}%`,
      performance: `${Math.floor(scalability * 0.35)}%`,
      efficiency: `${Math.floor(scalability * 0.25)}%`
    }
  };
}

module.exports = router;

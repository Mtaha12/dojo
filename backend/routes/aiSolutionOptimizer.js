const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const OpenAI = require('openai');
const neo4jServiceV2 = require('../services/neo4jServiceV2');
const logger = require('../utils/logger');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * @route   POST /api/solution-optimizer/analyze
 * @desc    AI-powered solution optimization and recommendations
 * @access  Private
 */
router.post('/analyze', protect, async (req, res) => {
  try {
    const {
      useCase,
      selectedProductIds,
      userProfile,
      customRequirements
    } = req.body;

    logger.info(`🎯 Solution Optimizer: Analyzing use case "${useCase}" for user ${req.user.email}`);

    // Validate inputs
    if (!useCase && !customRequirements) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a use case or custom requirements'
      });
    }

    if (!selectedProductIds || selectedProductIds.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Please select at least one product for analysis'
      });
    }

    // Get all products from Neo4j
    const allProducts = await neo4jServiceV2.searchProducts('', { limit: 100 });
    
    // Get selected products details
    const selectedProducts = allProducts.filter(p => 
      selectedProductIds.includes(p.product_id) || selectedProductIds.includes(p.id)
    );

    if (selectedProducts.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Selected products not found in database'
      });
    }

    logger.info(`📦 Analyzing ${selectedProducts.length} products`);

    // Prepare user context
    const userContext = {
      profession: userProfile?.jobTitle || req.user.jobTitle || 'Security Professional',
      industry: userProfile?.industry || req.user.industry || 'Technology',
      companySize: userProfile?.companySize || req.user.companySize || 'Medium',
      focusAreas: userProfile?.focusAreas || req.user.focusAreas || [],
      complianceReqs: userProfile?.complianceReqs || req.user.complianceReqs || []
    };

    // Build comprehensive product information
    const productDetails = selectedProducts.map(p => ({
      name: p.name,
      vendor: p.vendor,
      category: p.category,
      description: p.short_description || p.description,
      strengths: p.strengths || [],
      weaknesses: p.weaknesses || [],
      use_cases: p.use_cases || [],
      ideal_for: p.ideal_for || [],
      compliance: p.compliance_support || [],
      platforms: p.supported_platforms || [],
      deployment: p.deployment_type,
      cost_tier: p.cost_tier,
      pricing_model: p.pricing_model,
      key_features: p.key_features || []
    }));

    // Create AI prompt for solution optimization
    const prompt = `You are a cybersecurity solution architect expert. Analyze the following products for the specified use case and provide optimized recommendations.

USE CASE: ${useCase || customRequirements}

USER PROFILE:
- Industry: ${userContext.industry}
- Role: ${userContext.profession}
- Company Size: ${userContext.companySize}
- Focus Areas: ${userContext.focusAreas.join(', ') || 'General Security'}
- Compliance Requirements: ${userContext.complianceReqs.join(', ') || 'None specified'}

PRODUCTS TO ANALYZE:
${productDetails.map((p, idx) => `
${idx + 1}. ${p.name} (${p.vendor})
   - Category: ${p.category}
   - Description: ${p.description}
   - Strengths: ${p.strengths.slice(0, 3).join(', ')}
   - Use Cases: ${p.use_cases.slice(0, 3).join(', ')}
   - Ideal For: ${p.ideal_for.slice(0, 2).join(', ')}
   - Compliance: ${p.compliance.join(', ')}
   - Deployment: ${p.deployment}
   - Cost Tier: ${p.cost_tier}
`).join('\n')}

Provide a comprehensive analysis and optimization recommendations in the following JSON format:

{
  "analysis": {
    "summary": "Brief overview of the analysis",
    "use_case_alignment": "How well the selected products align with the use case"
  },
  "recommendations": [
    {
      "product_name": "Product Name",
      "match_score": 95,
      "priority": "high",
      "strengths_for_use_case": ["strength1", "strength2", "strength3"],
      "potential_concerns": ["concern1", "concern2"],
      "why_recommended": "Detailed reasoning for this recommendation",
      "implementation_tips": ["tip1", "tip2", "tip3"],
      "cost_value_ratio": "excellent|good|fair",
      "deployment_recommendation": "cloud|on-premise|hybrid"
    }
  ],
  "best_combination": {
    "products": ["Product1", "Product2"],
    "reasoning": "Why this combination works best",
    "expected_outcomes": ["outcome1", "outcome2", "outcome3"]
  },
  "industry_specific_insights": "Insights specific to the user's industry",
  "compliance_notes": "Compliance-related recommendations",
  "next_steps": ["step1", "step2", "step3"]
}

Rules:
1. Rank products by match_score (0-100) based on use case fit
2. priority should be "critical", "high", "medium", or "low"
3. Be honest about weaknesses and concerns
4. Provide actionable implementation tips
5. Consider budget and company size in recommendations
6. Highlight compliance alignment
7. Suggest best product combinations when applicable
8. Provide industry-specific insights for ${userContext.industry}

Return ONLY valid JSON, no additional text.`;

    logger.info('🤖 Calling OpenAI for solution analysis...');

    // Call OpenAI
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: 'You are an expert cybersecurity solution architect specializing in product evaluation, risk assessment, and strategic security planning. Always respond with valid JSON only.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 3000,
      response_format: { type: "json_object" }
    });

    const aiResponse = completion.choices[0].message.content;
    let analysisResult;

    try {
      analysisResult = JSON.parse(aiResponse);
    } catch (parseError) {
      logger.error('❌ Error parsing AI response:', parseError);
      // Try to extract JSON
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysisResult = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Invalid AI response format');
      }
    }

    // Enrich recommendations with full Neo4j product data
    const enrichedRecommendations = analysisResult.recommendations.map(rec => {
      const fullProduct = selectedProducts.find(p => 
        p.name.toLowerCase().includes(rec.product_name.toLowerCase()) ||
        rec.product_name.toLowerCase().includes(p.name.toLowerCase())
      );

      if (fullProduct) {
        return {
          ...fullProduct,
          matchScore: rec.match_score,
          priority: rec.priority,
          strengths_for_use_case: rec.strengths_for_use_case,
          potential_concerns: rec.potential_concerns,
          why_recommended: rec.why_recommended,
          implementation_tips: rec.implementation_tips,
          cost_value_ratio: rec.cost_value_ratio,
          deployment_recommendation: rec.deployment_recommendation,
          decision_rationale: rec.why_recommended,
          aiOptimized: true
        };
      }
      return null;
    }).filter(r => r !== null);

    logger.info(`✅ Generated ${enrichedRecommendations.length} optimized recommendations`);

    res.json({
      status: 'success',
      data: {
        product_search_output: {
          display_information: {
            product_object: {
              products: enrichedRecommendations
            },
            analysis_summary: analysisResult.analysis,
            best_combination: analysisResult.best_combination,
            industry_insights: analysisResult.industry_specific_insights,
            compliance_notes: analysisResult.compliance_notes,
            next_steps: analysisResult.next_steps
          }
        },
        meta: {
          use_case: useCase || customRequirements,
          analyzed_products: selectedProducts.length,
          user_context: userContext,
          ai_model: 'gpt-4-turbo-preview',
          timestamp: new Date().toISOString()
        }
      }
    });

  } catch (error) {
    logger.error('❌ Solution Optimizer Error:', error);

    // Provide fallback recommendations
    if (error.message.includes('OpenAI')) {
      return res.status(503).json({
        status: 'error',
        message: 'AI service temporarily unavailable',
        error: 'OpenAI API error. Please check your API key and quota.'
      });
    }

    // Generic fallback with basic product matching
    try {
      const allProducts = await neo4jServiceV2.searchProducts('', { limit: 100 });
      const selectedProducts = allProducts.filter(p => 
        req.body.selectedProductIds.includes(p.product_id) || 
        req.body.selectedProductIds.includes(p.id)
      );

      const fallbackRecommendations = selectedProducts.map((product, idx) => ({
        ...product,
        matchScore: 85 - (idx * 5),
        priority: idx === 0 ? 'high' : idx === 1 ? 'medium' : 'low',
        why_recommended: `Selected for ${req.body.useCase || 'your requirements'} based on product capabilities`,
        aiOptimized: false,
        fallback: true
      }));

      return res.json({
        status: 'success',
        data: {
          product_search_output: {
            display_information: {
              product_object: {
                products: fallbackRecommendations
              }
            }
          },
          fallback: true,
          message: 'Using basic product matching'
        }
      });
    } catch (fallbackError) {
      return res.status(500).json({
        status: 'error',
        message: 'Failed to generate recommendations',
        error: error.message
      });
    }
  }
});

/**
 * @route   GET /api/solution-optimizer/health
 * @desc    Check Solution Optimizer service health
 * @access  Public
 */
router.get('/health', async (req, res) => {
  const health = {
    status: 'healthy',
    service: 'Solution Optimizer AI',
    checks: {
      openai: !!process.env.OPENAI_API_KEY,
      neo4j: false
    }
  };

  try {
    await neo4jServiceV2.searchProducts('', { limit: 1 });
    health.checks.neo4j = true;
  } catch (error) {
    health.checks.neo4j = false;
    health.status = 'degraded';
  }

  const statusCode = health.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(health);
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const OpenAI = require('openai');
const neo4jServiceV2 = require('../services/neo4jServiceV2');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// @desc    Get AI-powered product recommendations
// @route   POST /api/ai-recommendations/discover
// @access  Private
router.post('/discover', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const { userProfile } = req.body;

    console.log('🤖 Generating AI product recommendations for user:', userId);

    // Get all products from Neo4j
    const allProducts = await neo4jServiceV2.searchProducts('', {
      limit: 100
    });

    if (!allProducts || allProducts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No products found in database'
      });
    }

    // Prepare user context for AI
    const userContext = {
      profession: userProfile?.jobTitle || req.user.jobTitle || 'Security Professional',
      industry: userProfile?.industry || req.user.industry || 'Technology',
      focusAreas: userProfile?.focusAreas || req.user.focusAreas || ['Security', 'Compliance'],
      complianceRequirements: userProfile?.complianceReqs || req.user.complianceReqs || [],
      companySize: req.user.companySize || 'Medium',
      companyName: req.user.companyName || 'Organization'
    };

    // Create AI prompt
    const prompt = `You are a cybersecurity expert advisor. Based on the following user profile, recommend 8-12 most relevant cybersecurity products from the provided list.

USER PROFILE:
- Profession: ${userContext.profession}
- Industry: ${userContext.industry}
- Focus Areas: ${userContext.focusAreas.join(', ')}
- Compliance Requirements: ${userContext.complianceRequirements.join(', ') || 'None specified'}
- Company Size: ${userContext.companySize}

AVAILABLE PRODUCTS:
${allProducts.slice(0, 50).map((p, idx) => `${idx + 1}. ${p.name} - ${p.description || p.category}`).join('\n')}

Provide recommendations in JSON format with the following structure:
{
  "recommendations": [
    {
      "productId": "product-id",
      "productName": "Product Name",
      "relevanceScore": 95,
      "reasoning": "Why this product is recommended",
      "keyBenefits": ["benefit1", "benefit2", "benefit3"],
      "size": "medium"
    }
  ]
}

Rules:
1. Select 8-12 products that are MOST relevant to the user's profile
2. relevanceScore should be 70-100 based on fit
3. size should be "small" (70-79 score), "medium" (80-89 score), or "large" (90-100 score)
4. Prioritize products that match compliance requirements
5. Consider industry-specific needs
6. Focus on the user's stated focus areas

Return ONLY the JSON, no additional text.`;

    // Call OpenAI
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: 'You are a cybersecurity product recommendation expert. Always respond with valid JSON only.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    const aiResponse = completion.choices[0].message.content;
    let recommendations;

    try {
      // Try to parse the AI response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        recommendations = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('❌ Error parsing AI response:', parseError);
      // Fallback: return top products based on simple matching
      recommendations = generateFallbackRecommendations(allProducts, userContext);
    }

    // Enrich recommendations with full product data from Neo4j
    const enrichedRecommendations = await Promise.all(
      recommendations.recommendations.map(async (rec) => {
        // Find the product in our dataset
        const product = allProducts.find(p => 
          p.name.toLowerCase().includes(rec.productName.toLowerCase()) ||
          rec.productName.toLowerCase().includes(p.name.toLowerCase())
        );

        if (product) {
          return {
            ...product,
            relevanceScore: rec.relevanceScore,
            reasoning: rec.reasoning,
            keyBenefits: rec.keyBenefits,
            bubbleSize: rec.size || calculateBubbleSize(rec.relevanceScore),
            aiGenerated: true
          };
        }
        return null;
      })
    );

    // Filter out nulls and limit to 12
    const finalRecommendations = enrichedRecommendations
      .filter(r => r !== null)
      .slice(0, 12);

    console.log(`✅ Generated ${finalRecommendations.length} AI recommendations`);

    res.json({
      success: true,
      data: {
        recommendations: finalRecommendations,
        userContext,
        totalProducts: allProducts.length
      }
    });

  } catch (error) {
    console.error('❌ Error generating AI recommendations:', error);
    
    // Fallback to basic recommendations
    try {
      const allProducts = await neo4jServiceV2.searchProducts('', { limit: 12 });
      const basicRecommendations = allProducts.map((product, idx) => ({
        ...product,
        relevanceScore: 85 - idx * 2,
        reasoning: `Recommended based on your ${req.user.industry} industry profile`,
        keyBenefits: ['Industry-relevant', 'Highly rated', 'Trusted solution'],
        bubbleSize: idx < 4 ? 'large' : idx < 8 ? 'medium' : 'small',
        aiGenerated: false
      }));

      res.json({
        success: true,
        data: {
          recommendations: basicRecommendations,
          fallback: true
        }
      });
    } catch (fallbackError) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate recommendations',
        error: error.message
      });
    }
  }
});

// Helper function to calculate bubble size based on score
function calculateBubbleSize(score) {
  if (score >= 90) return 'large';
  if (score >= 80) return 'medium';
  return 'small';
}

// Fallback recommendation generator
function generateFallbackRecommendations(products, userContext) {
  const scored = products.map(product => {
    let score = 70;
    
    // Score based on category match with focus areas
    if (userContext.focusAreas.some(area => 
      product.category?.toLowerCase().includes(area.toLowerCase()) ||
      product.description?.toLowerCase().includes(area.toLowerCase())
    )) {
      score += 15;
    }

    // Score based on compliance
    if (userContext.complianceRequirements.some(req =>
      product.compliance_support?.toLowerCase().includes(req.toLowerCase())
    )) {
      score += 10;
    }

    return {
      productId: product.id,
      productName: product.name,
      relevanceScore: Math.min(score, 100),
      reasoning: `Matches your ${userContext.focusAreas[0]} focus area`,
      keyBenefits: [
        'Industry-relevant solution',
        'Proven track record',
        'Easy integration'
      ],
      size: calculateBubbleSize(score)
    };
  });

  return {
    recommendations: scored
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, 12)
  };
}

module.exports = router;

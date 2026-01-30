const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const OpenAI = require('openai');

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// @route   POST /api/use-cases/generate
// @desc    Generate personalized use cases based on user profile
// @access  Private
router.post('/generate', protect, async (req, res) => {
  try {
    const { industry, jobTitle, complianceRequirements, focusAreas } = req.body;

    // Create a prompt for OpenAI
    const prompt = `You are a cybersecurity expert. Generate 6 specific and relevant cybersecurity use cases for a professional with the following profile:

Industry: ${industry || 'General'}
Job Title: ${jobTitle || 'Security Professional'}
Compliance Requirements: ${complianceRequirements?.join(', ') || 'General compliance'}
Focus Areas: ${focusAreas?.join(', ') || 'General security'}

Requirements:
1. Each use case should be specific to their industry and role
2. Must be related to cybersecurity product selection or implementation
3. Should consider their compliance requirements and focus areas
4. Use cases should be actionable and practical
5. Keep each use case title concise (4-7 words)

Return the response as a JSON array with exactly 6 use cases. Each use case should have:
- id: a kebab-case identifier
- title: the use case title
- subtitle: a brief description mentioning relevance to their profile

Example format:
[
  {
    "id": "endpoint-protection-healthcare",
    "title": "Endpoint Protection for Healthcare",
    "subtitle": "Tailored for your Healthcare industry profile"
  }
]

Generate 6 unique, relevant use cases now:`;

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a cybersecurity consultant specializing in security solution recommendations. Always respond with valid JSON only, no additional text.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      max_tokens: 1000
    });

    // Parse the response
    const responseText = completion.choices[0].message.content;
    let useCases;

    try {
      const parsed = JSON.parse(responseText);
      // Handle both direct array and nested object responses
      useCases = Array.isArray(parsed) ? parsed : (parsed.use_cases || parsed.useCases || []);
    } catch (parseError) {
      console.error('Failed to parse OpenAI response:', responseText);
      // Fallback to default use cases
      useCases = [
        { id: 'endpoint-protection', title: 'Endpoint Protection Enhancement', subtitle: 'Tailored for your industry profile' },
        { id: 'threat-detection', title: 'Advanced Threat Detection', subtitle: 'Tailored for your industry profile' },
        { id: 'compliance-automation', title: 'Compliance Automation', subtitle: 'Tailored for your industry profile' },
        { id: 'incident-response', title: 'Incident Response Automation', subtitle: 'Tailored for your industry profile' },
        { id: 'data-protection', title: 'Data Loss Prevention', subtitle: 'Tailored for your industry profile' },
        { id: 'security-monitoring', title: 'Security Monitoring Enhancement', subtitle: 'Tailored for your industry profile' }
      ];
    }

    // Ensure we have exactly 6 use cases
    if (!Array.isArray(useCases) || useCases.length < 6) {
      return res.status(500).json({
        success: false,
        message: 'Failed to generate use cases',
        useCases: []
      });
    }

    res.status(200).json({
      success: true,
      useCases: useCases.slice(0, 6),
      metadata: {
        industry: industry || 'General',
        jobTitle: jobTitle || 'Security Professional'
      }
    });

  } catch (error) {
    console.error('Error generating use cases:', error);
    
    // Return default use cases on error
    const defaultUseCases = [
      { id: 'endpoint-protection', title: 'Endpoint Protection Enhancement', subtitle: 'Tailored for your industry profile' },
      { id: 'threat-detection', title: 'Advanced Threat Detection', subtitle: 'Tailored for your industry profile' },
      { id: 'compliance-automation', title: 'Compliance Automation', subtitle: 'Tailored for your industry profile' },
      { id: 'incident-response', title: 'Incident Response Automation', subtitle: 'Tailored for your industry profile' },
      { id: 'data-protection', title: 'Data Loss Prevention', subtitle: 'Tailored for your industry profile' },
      { id: 'security-monitoring', title: 'Security Monitoring Enhancement', subtitle: 'Tailored for your industry profile' }
    ];

    res.status(200).json({
      success: true,
      useCases: defaultUseCases,
      fallback: true,
      error: error.message
    });
  }
});

module.exports = router;

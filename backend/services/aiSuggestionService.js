const OpenAI = require('openai');
const logger = require('../utils/logger');

class AISuggestionService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  async generateJobTitleSuggestions(companyDomain, companyInfo = {}) {
    try {
      const prompt = `Based on the company domain "${companyDomain}" and company info: ${JSON.stringify(companyInfo)}, 
      suggest 3-5 relevant cybersecurity and IT job titles that would be common at this organization. 
      Focus on security roles, compliance roles, and IT management positions.
      Return only a JSON array of job title strings, no additional text.
      Example: ["Chief Information Security Officer (CISO)", "Healthcare Security Analyst", "IT Security Manager"]`;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 200,
        temperature: 0.7
      });

      const suggestions = JSON.parse(response.choices[0].message.content);
      return { success: true, suggestions };
    } catch (error) {
      logger.error('AI job title suggestion error:', error);
      return { 
        success: false, 
        suggestions: this.getFallbackJobTitles(companyInfo.industry)
      };
    }
  }

  async generateComprehensiveProfileSuggestions(companyDomain, currentData = {}) {
    try {
      // Extract company name from domain (remove TLD)
      const domainParts = companyDomain.split('.');
      const companyBaseName = domainParts[0];
      
      const prompt = `You are an AI assistant specializing in corporate intelligence and professional profiling. Analyze the company domain "${companyDomain}" and provide comprehensive professional profiling suggestions.

IMPORTANT: Respond with ONLY a valid JSON object, no additional text or markdown formatting.

Based on the domain "${companyDomain}", provide intelligent suggestions for:

1. Company name (based on domain name without TLD)
2. Industry classification 
3. Geographic region and country (analyze TLD and known company locations)
4. Relevant cybersecurity and IT job titles for this organization type
5. Organization size estimate

Consider these factors:
- Domain TLD (.com, .tn, .edu, .gov, etc.) for geographic and sector clues
- Company name patterns and known organizations
- Industry-specific security roles and compliance requirements
- Regional business practices and regulations

Return this exact JSON structure:
{
  "companyName": "suggested company name without domain extension",
  "industry": "primary industry classification",
  "region": "geographic region (Asia, Europe, North America, etc.)",
  "country": "specific country name",
  "organizationSize": "estimated size (1-10, 11-50, 51-200, 201-1000, 1000+)",
  "jobTitles": ["array", "of", "5-6", "relevant", "cybersecurity", "and", "IT", "job", "titles"],
  "confidence": "high/medium/low based on domain recognition"
}

Domain to analyze: ${companyDomain}`;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500,
        temperature: 0.3
      });

      const suggestions = JSON.parse(response.choices[0].message.content);
      return { success: true, data: suggestions };
    } catch (error) {
      console.error('Error generating comprehensive profile suggestions:', error);
      
      // Enhanced fallback with domain-based guessing
      const domainParts = companyDomain.split('.');
      const companyBaseName = domainParts[0];
      const tld = domainParts[domainParts.length - 1];
      
      return {
        success: false,
        data: this.generateFallbackSuggestions(companyBaseName, tld)
      };
    }
  }

  generateFallbackSuggestions(companyBaseName, tld) {
    // Smart fallback based on TLD and common patterns
    const regionMap = {
      'tn': { region: 'Africa', country: 'Tunisia' },
      'fr': { region: 'Europe', country: 'France' },
      'uk': { region: 'Europe', country: 'United Kingdom' },
      'de': { region: 'Europe', country: 'Germany' },
      'jp': { region: 'Asia', country: 'Japan' },
      'cn': { region: 'Asia', country: 'China' },
      'au': { region: 'Oceania', country: 'Australia' },
      'ca': { region: 'North America', country: 'Canada' },
      'com': { region: 'North America', country: 'United States' },
      'org': { region: 'North America', country: 'United States' },
      'edu': { region: 'North America', country: 'United States' }
    };

    const location = regionMap[tld] || { region: 'North America', country: 'United States' };
    
    // Determine industry and company name
    let industry = 'Technology';
    let companyName = companyBaseName.charAt(0).toUpperCase() + companyBaseName.slice(1);
    
    // Industry detection patterns
    if (companyBaseName.includes('health') || companyBaseName.includes('medical') || companyBaseName.includes('hospital')) {
      industry = 'Healthcare';
    } else if (companyBaseName.includes('bank') || companyBaseName.includes('finance') || companyBaseName.includes('insurance')) {
      industry = 'Finance';
    } else if (companyBaseName.includes('edu') || companyBaseName.includes('university') || companyBaseName.includes('school')) {
      industry = 'Education';
    } else if (tld === 'gov') {
      industry = 'Government';
    }

    return {
      companyName,
      industry,
      region: location.region,
      country: location.country,
      organizationSize: '51-200',
      jobTitles: [
        'Chief Information Security Officer (CISO)',
        `${industry} Security Analyst`,
        'IT Security Manager',
        'Network Security Engineer',
        'Cybersecurity Specialist',
        'Information Security Officer'
      ],
      confidence: 'low'
    };
  }

  async generateAreasOfFocus(userProfile, companyData = {}) {
    try {
      const prompt = `You are an AI cybersecurity consultant. Based on the user profile and company data, recommend the most relevant security focus areas and business utility tools.

User Profile:
- Industry: ${companyData.industry || userProfile.industry || 'Technology'}
- Company: ${companyData.companyName || userProfile.companyName || 'Unknown'}
- Region: ${companyData.region || userProfile.region || 'North America'}
- Job Title: ${userProfile.jobTitle || 'Security Professional'}
- Organization Size: ${companyData.organizationSize || userProfile.organizationSize || '51-200'}

Provide intelligent recommendations for:
1. Healthcare Security Path - Core security domains most critical for this organization
2. Business Utility Focus - Business tools and processes that need security attention

Consider the industry-specific risks, regulatory requirements, and organizational maturity.

IMPORTANT: Respond with ONLY a valid JSON object, no additional text.

Return this exact structure:
{
  "healthcareSecurityPath": {
    "title": "Security Focus Areas", 
    "description": "Core security domains most critical for your organization",
    "items": [
      {"id": "endpoint", "name": "Endpoint Protection", "description": "Device and workstation security", "recommended": true, "priority": "high"},
      {"id": "network", "name": "Network Security", "description": "Infrastructure and network controls", "recommended": true, "priority": "high"},
      {"id": "data", "name": "Data Protection", "description": "Information security and privacy", "recommended": true, "priority": "high"},
      {"id": "cloud", "name": "Cloud Security", "description": "Cloud infrastructure protection", "recommended": false, "priority": "medium"},
      {"id": "identity", "name": "Identity Management", "description": "User access and authentication", "recommended": true, "priority": "high"},
      {"id": "compliance", "name": "Compliance Management", "description": "Regulatory adherence", "recommended": true, "priority": "high"}
    ]
  },
  "businessUtilityFocus": {
    "title": "Business Utility Focus",
    "description": "Business tools and processes requiring security oversight", 
    "items": [
      {"id": "productivity", "name": "Productivity Tools", "description": "Office and collaboration software", "recommended": true, "priority": "medium"},
      {"id": "communication", "name": "Communication Platforms", "description": "Email, messaging, video conferencing", "recommended": true, "priority": "high"},
      {"id": "analytics", "name": "Business Analytics", "description": "Data analysis and reporting tools", "recommended": false, "priority": "low"},
      {"id": "automation", "name": "Process Automation", "description": "Workflow and business process tools", "recommended": false, "priority": "medium"},
      {"id": "collaboration", "name": "Team Collaboration", "description": "Project management and teamwork tools", "recommended": true, "priority": "medium"},
      {"id": "infrastructure", "name": "IT Infrastructure", "description": "Core IT systems and services", "recommended": true, "priority": "high"}
    ]
  },
  "confidence": "high"
}

Customize the recommendations and priorities based on the specific industry and organizational context.`;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 800,
        temperature: 0.2
      });

      const areasOfFocus = JSON.parse(response.choices[0].message.content);
      console.log('✅ Generated AI areas of focus suggestions:', areasOfFocus);
      
      return { 
        success: true, 
        data: areasOfFocus 
      };
    } catch (error) {
      console.error('Error generating AI areas of focus suggestions:', error);
      return {
        success: false,
        data: this.getFallbackAreasOfFocus(userProfile.industry || companyData.industry)
      };
    }
  }

  getFallbackAreasOfFocus(industry = 'Technology') {
    const isHealthcare = industry.toLowerCase().includes('health');
    const isFinance = industry.toLowerCase().includes('financ');
    const isGov = industry.toLowerCase().includes('gov');
    
    return {
      healthcareSecurityPath: {
        title: "Security Focus Areas",
        description: "Core security domains most critical for your organization", 
        items: [
          {"id": "endpoint", "name": "Endpoint Protection", "description": "Device and workstation security", "recommended": true, "priority": "high"},
          {"id": "network", "name": "Network Security", "description": "Infrastructure and network controls", "recommended": true, "priority": "high"},
          {"id": "data", "name": "Data Protection", "description": "Information security and privacy", "recommended": isHealthcare || isFinance, "priority": isHealthcare ? "high" : "medium"},
          {"id": "cloud", "name": "Cloud Security", "description": "Cloud infrastructure protection", "recommended": !isGov, "priority": "medium"},
          {"id": "identity", "name": "Identity Management", "description": "User access and authentication", "recommended": true, "priority": "high"},
          {"id": "compliance", "name": "Compliance Management", "description": "Regulatory adherence", "recommended": isHealthcare || isFinance || isGov, "priority": isHealthcare ? "high" : "medium"}
        ]
      },
      businessUtilityFocus: {
        title: "Business Utility Focus", 
        description: "Business tools and processes requiring security oversight",
        items: [
          {"id": "productivity", "name": "Productivity Tools", "description": "Office and collaboration software", "recommended": true, "priority": "medium"},
          {"id": "communication", "name": "Communication Platforms", "description": "Email, messaging, video conferencing", "recommended": true, "priority": "high"},
          {"id": "analytics", "name": "Business Analytics", "description": "Data analysis and reporting tools", "recommended": isFinance, "priority": "medium"},
          {"id": "automation", "name": "Process Automation", "description": "Workflow and business process tools", "recommended": false, "priority": "low"},
          {"id": "collaboration", "name": "Team Collaboration", "description": "Project management and teamwork tools", "recommended": true, "priority": "medium"},
          {"id": "infrastructure", "name": "IT Infrastructure", "description": "Core IT systems and services", "recommended": true, "priority": "high"}
        ]
      },
      confidence: "medium"
    };
  }

  async generateComplianceFrameworks(industry, companySize, location) {
    try {
      const prompt = `For a ${companySize} company in the ${industry} industry located in ${location}, 
      suggest the most relevant compliance frameworks and standards they should consider.
      Include both mandatory and recommended frameworks.
      Return as JSON object with "mandatory" and "recommended" arrays containing framework objects with "name" and "description".
      Focus on: SOX, HIPAA, GDPR, PCI DSS, NIST, ISO 27001, SOC 2, etc.`;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 400,
        temperature: 0.5
      });

      const frameworks = JSON.parse(response.choices[0].message.content);
      return { success: true, frameworks };
    } catch (error) {
      logger.error('AI compliance framework suggestion error:', error);
      return {
        success: false,
        frameworks: this.getFallbackComplianceFrameworks(industry)
      };
    }
  }

  async generateSecurityRecommendations(industry, companySize, currentTools = []) {
    try {
      const prompt = `For a ${companySize} ${industry} company with current security tools: ${currentTools.join(', ')}, 
      suggest security improvements and tool recommendations.
      Focus on: endpoint protection, network security, data protection, identity management, compliance tools.
      Return as JSON object with categories: "immediate_priorities", "recommended_tools", "process_improvements".
      Each should be an array of objects with "name" and "description".`;

      const response = await this.openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500,
        temperature: 0.6
      });

      const recommendations = JSON.parse(response.choices[0].message.content);
      return { success: true, recommendations };
    } catch (error) {
      logger.error('AI security recommendation error:', error);
      return {
        success: false,
        recommendations: this.getFallbackSecurityRecommendations()
      };
    }
  }

  // Fallback suggestions when AI fails
  getFallbackJobTitles(industry) {
    const fallbacks = {
      healthcare: [
        "Healthcare Security Analyst",
        "HIPAA Compliance Officer", 
        "Medical Information Security Officer",
        "Healthcare IT Security Manager"
      ],
      finance: [
        "Financial Security Analyst",
        "SOX Compliance Manager",
        "Banking Security Officer",
        "Risk Management Specialist"
      ],
      default: [
        "Information Security Analyst",
        "IT Security Manager", 
        "Cybersecurity Specialist",
        "Security Compliance Officer"
      ]
    };
    return fallbacks[industry] || fallbacks.default;
  }

  getFallbackComplianceFrameworks(industry) {
    const frameworks = {
      healthcare: {
        mandatory: [
          { name: "HIPAA", description: "Health Insurance Portability and Accountability Act" },
          { name: "HITECH", description: "Health Information Technology for Economic and Clinical Health Act" }
        ],
        recommended: [
          { name: "NIST Cybersecurity Framework", description: "National Institute of Standards and Technology framework" },
          { name: "ISO 27001", description: "International information security management standard" }
        ]
      },
      finance: {
        mandatory: [
          { name: "SOX", description: "Sarbanes-Oxley Act" },
          { name: "PCI DSS", description: "Payment Card Industry Data Security Standard" }
        ],
        recommended: [
          { name: "NIST", description: "National Institute of Standards and Technology framework" },
          { name: "SOC 2", description: "Service Organization Control 2" }
        ]
      },
      default: {
        mandatory: [
          { name: "GDPR", description: "General Data Protection Regulation" }
        ],
        recommended: [
          { name: "ISO 27001", description: "International information security management standard" },
          { name: "NIST Framework", description: "National Institute of Standards and Technology framework" }
        ]
      }
    };
    return frameworks[industry] || frameworks.default;
  }

  getFallbackSecurityRecommendations() {
    return {
      immediate_priorities: [
        { name: "Multi-Factor Authentication", description: "Implement MFA across all systems" },
        { name: "Endpoint Protection", description: "Deploy advanced endpoint detection and response" },
        { name: "Security Training", description: "Establish regular security awareness training" }
      ],
      recommended_tools: [
        { name: "SIEM Solution", description: "Security Information and Event Management platform" },
        { name: "Vulnerability Scanner", description: "Regular vulnerability assessment tools" },
        { name: "Backup Solution", description: "Automated backup and disaster recovery" }
      ],
      process_improvements: [
        { name: "Incident Response Plan", description: "Develop and test incident response procedures" },
        { name: "Security Policies", description: "Create comprehensive security policy framework" },
        { name: "Regular Audits", description: "Implement quarterly security audits" }
      ]
    };
  }
}

module.exports = new AISuggestionService();

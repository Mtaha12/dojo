const dns = require("dns").promises;
const axios = require("axios");

class CompanyDetectionService {
  constructor() {
    // Industry classification mappings
    this.industryKeywords = {
      'Health Care and Medical': [
        'health', 'medical', 'hospital', 'clinic', 'pharma', 'healthcare', 
        'medicine', 'doctor', 'nurse', 'patient', 'therapy', 'wellness',
        'biotech', 'pharmaceutical', 'diagnostics', 'radiology'
      ],
      'Financial Services': [
        'bank', 'finance', 'financial', 'investment', 'capital', 'fund',
        'insurance', 'credit', 'loan', 'mortgage', 'trading', 'wealth',
        'fintech', 'payment', 'asset', 'securities', 'advisory'
      ],
      'Technology': [
        'tech', 'software', 'digital', 'cyber', 'data', 'cloud', 'ai',
        'artificial', 'intelligence', 'machine', 'learning', 'analytics',
        'development', 'programming', 'systems', 'solutions', 'innovation'
      ],
      'Manufacturing': [
        'manufacturing', 'industrial', 'factory', 'production', 'assembly',
        'automotive', 'chemical', 'materials', 'engineering', 'mechanical',
        'steel', 'textile', 'plastics', 'machinery', 'equipment'
      ],
      'Government': [
        'government', 'federal', 'state', 'city', 'municipal', 'public',
        'agency', 'department', 'ministry', 'administration', 'council',
        'commission', 'authority', 'bureau', 'office', 'services'
      ],
      'Education': [
        'education', 'school', 'university', 'college', 'academic', 'learning',
        'teaching', 'student', 'research', 'training', 'institute', 'academy',
        'educational', 'campus', 'faculty', 'curriculum'
      ],
      'Retail': [
        'retail', 'store', 'shop', 'commerce', 'shopping', 'consumer',
        'merchandise', 'sales', 'market', 'ecommerce', 'fashion', 'clothing',
        'food', 'grocery', 'supermarket', 'chain'
      ],
      'Energy and Utilities': [
        'energy', 'power', 'electric', 'gas', 'oil', 'utility', 'utilities',
        'renewable', 'solar', 'wind', 'nuclear', 'petroleum', 'coal',
        'infrastructure', 'grid', 'transmission'
      ],
      'Transportation': [
        'transportation', 'transport', 'logistics', 'shipping', 'freight',
        'airline', 'aviation', 'maritime', 'railway', 'trucking', 'delivery',
        'mobility', 'automotive', 'fleet', 'cargo'
      ],
      'Telecommunications': [
        'telecom', 'telecommunications', 'wireless', 'mobile', 'network',
        'internet', 'broadband', 'communication', 'phone', 'cellular',
        'fiber', 'connectivity', 'satellite', 'radio'
      ]
    };

    // Size indicators
    this.sizeIndicators = {
      'Enterprise (1000+ employees)': [
        'corporation', 'corp', 'international', 'global', 'worldwide',
        'enterprise', 'group', 'holdings', 'multinational', 'conglomerate'
      ],
      'Large (201-1000 employees)': [
        'company', 'inc', 'incorporated', 'limited', 'ltd', 'llc',
        'systems', 'solutions', 'services', 'technologies'
      ],
      'Medium (51-200 employees)': [
        'associates', 'partners', 'consulting', 'advisory', 'specialist',
        'professional', 'experts', 'consultants'
      ],
      'Small (1-50 employees)': [
        'studio', 'boutique', 'local', 'regional', 'startup', 'firm'
      ]
    };
  }

  /**
   * Detect company information from email domain
   * @param {string} email - User's email address
   * @returns {Promise<Object>} Company detection result
   */
  async detectCompanyFromEmail(email) {
    try {
      const domain = email.split('@')[1];
      if (!domain) {
        throw new Error('Invalid email format');
      }

      // Start with basic domain-based detection
      const basicInfo = await this.extractBasicCompanyInfo(domain);
      
      // Enhance with external API data
      const enhancedInfo = await this.enhanceWithExternalAPIs(domain, basicInfo);
      
      // Apply AI-based classification
      const classificationResult = await this.classifyCompany(domain, enhancedInfo);
      
      // Calculate confidence score
      const confidence = this.calculateConfidence(basicInfo, enhancedInfo, classificationResult);

      return {
        success: true,
        company: {
          name: enhancedInfo.name || basicInfo.name,
          domain: domain,
          industry: classificationResult.industry,
          size: classificationResult.size,
          description: enhancedInfo.description,
          website: enhancedInfo.website || `https://${domain}`,
          logo: enhancedInfo.logo,
          confidence: confidence,
          sources: {
            basic: basicInfo,
            enhanced: enhancedInfo,
            classification: classificationResult
          }
        }
      };

    } catch (error) {
      console.error('Company detection error:', error);
      return {
        success: false,
        error: error.message,
        company: null
      };
    }
  }

  /**
   * Extract basic company information from domain
   * @param {string} domain - Company domain
   * @returns {Promise<Object>} Basic company information
   */
  async extractBasicCompanyInfo(domain) {
    try {
      // Extract potential company name from domain
      const domainParts = domain.split('.');
      const mainDomain = domainParts[0];
      
      // Clean up domain name to create company name
      const companyName = this.cleanupDomainName(mainDomain);
      
      // Check if website is accessible
      const isAccessible = await this.checkDomainAccessibility(domain);
      
      return {
        name: companyName,
        domain: domain,
        isAccessible: isAccessible,
        extractedFrom: 'domain_parsing'
      };

    } catch (error) {
      console.error('Basic company info extraction error:', error);
      return {
        name: domain.split('.')[0],
        domain: domain,
        isAccessible: false,
        error: error.message
      };
    }
  }

  /**
   * Clean up domain name to create readable company name
   * @param {string} domainName - Raw domain name
   * @returns {string} Cleaned company name
   */
  cleanupDomainName(domainName) {
    // Remove common prefixes/suffixes
    let cleaned = domainName
      .replace(/^(www|mail|email|smtp)\.?/i, '')
      .replace(/\.(com|org|net|edu|gov)$/i, '');
    
    // Handle common abbreviations and formats
    const replacements = {
      'corp': 'Corporation',
      'inc': 'Inc.',
      'ltd': 'Limited',
      'llc': 'LLC',
      'co': 'Company'
    };

    // Apply replacements
    Object.keys(replacements).forEach(key => {
      const regex = new RegExp(`\\b${key}\\b`, 'gi');
      cleaned = cleaned.replace(regex, replacements[key]);
    });

    // Capitalize words
    cleaned = cleaned
      .split(/[-_\s]+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');

    return cleaned || domainName;
  }

  /**
   * Check if domain is accessible
   * @param {string} domain - Domain to check
   * @returns {Promise<boolean>} True if accessible
   */
  async checkDomainAccessibility(domain) {
    try {
      // Try to resolve domain
      await dns.resolve4(domain);
      return true;
    } catch (error) {
      try {
        // Try with www prefix
        await dns.resolve4(`www.${domain}`);
        return true;
      } catch (fallbackError) {
        return false;
      }
    }
  }

  /**
   * Enhance company information with external APIs
   * @param {string} domain - Company domain
   * @param {Object} basicInfo - Basic company information
   * @returns {Promise<Object>} Enhanced company information
   */
  async enhanceWithExternalAPIs(domain, basicInfo) {
    try {
      let enhancedInfo = { ...basicInfo };

      // Try Clearbit API (if available)
      const clearbitData = await this.getClearbitData(domain);
      if (clearbitData) {
        enhancedInfo = { ...enhancedInfo, ...clearbitData };
      }

      // Try web scraping for additional data
      const scrapedData = await this.scrapeCompanyWebsite(domain);
      if (scrapedData) {
        enhancedInfo = { ...enhancedInfo, ...scrapedData };
      }

      // Try to get logo
      const logo = await this.getCompanyLogo(domain, enhancedInfo.name);
      if (logo) {
        enhancedInfo.logo = logo;
      }

      return enhancedInfo;

    } catch (error) {
      console.error('External API enhancement error:', error);
      return basicInfo;
    }
  }

  /**
   * Get company data from Clearbit API (mock implementation)
   * @param {string} domain - Company domain
   * @returns {Promise<Object>} Clearbit data
   */
  async getClearbitData(domain) {
    try {
      // Mock Clearbit API call - in production, use actual Clearbit API
      // const response = await axios.get(`https://company.clearbit.com/v2/companies/find?domain=${domain}`, {
      //   headers: { 'Authorization': `Bearer ${process.env.CLEARBIT_API_KEY}` }
      // });
      
      // For demo purposes, return mock data based on domain patterns
      return this.generateMockClearbitData(domain);

    } catch (error) {
      console.error('Clearbit API error:', error);
      return null;
    }
  }

  /**
   * Generate mock Clearbit-style data for demo
   * @param {string} domain - Company domain
   * @returns {Object} Mock company data
   */
  generateMockClearbitData(domain) {
    const domainLower = domain.toLowerCase();
    
    // Specific domain mappings for known institutions
    const knownDomains = {
      'esprit.tn': {
        name: 'ESPRIT - École Supérieure Privée d\'Ingénierie et de Technologies',
        shortName: 'ESPRIT',
        description: 'Private engineering and technology university in Tunisia',
        industry: 'Education',
        country: 'Tunisia',
        region: 'North Africa',
        employees: 500,
        type: 'educational_institution'
      }
    };

    // Check for exact domain match first
    if (knownDomains[domainLower]) {
      return {
        ...knownDomains[domainLower],
        website: `https://${domain}`
      };
    }

    // Country detection from TLD
    const tld = domain.split('.').pop();
    const countryMap = {
      'tn': { country: 'Tunisia', region: 'North Africa' },
      'ma': { country: 'Morocco', region: 'North Africa' },
      'eg': { country: 'Egypt', region: 'North Africa' },
      'sa': { country: 'Saudi Arabia', region: 'Middle East' },
      'ae': { country: 'UAE', region: 'Middle East' },
      'fr': { country: 'France', region: 'Europe' },
      'de': { country: 'Germany', region: 'Europe' },
      'uk': { country: 'United Kingdom', region: 'Europe' },
      'ca': { country: 'Canada', region: 'North America' },
      'au': { country: 'Australia', region: 'Oceania' }
    };

    const locationInfo = countryMap[tld] || { country: 'Global', region: 'International' };
    
    const mockData = {
      name: this.cleanupDomainName(domain.split('.')[0]),
      description: `${this.cleanupDomainName(domain.split('.')[0])} is a professional organization`,
      website: `https://${domain}`,
      employees: Math.floor(Math.random() * 10000) + 50,
      ...locationInfo
    };

    // Educational institution detection
    if (domainLower.includes('edu') || domainLower.includes('univ') || domainLower.includes('college') || 
        domainLower.includes('school') || domainLower.includes('institut') || domainLower.includes('academy')) {
      mockData.industry = 'Education';
      mockData.description = `${mockData.name} is an educational institution`;
    }

    // Add industry-specific descriptions
    for (const [industry, keywords] of Object.entries(this.industryKeywords)) {
      if (keywords.some(keyword => domainLower.includes(keyword))) {
        mockData.description = `${mockData.name} is a leading organization in the ${industry.toLowerCase()} sector`;
        mockData.industry = industry;
        break;
      }
    }

    return mockData;
  }

  /**
   * Scrape company website for additional information
   * @param {string} domain - Company domain
   * @returns {Promise<Object>} Scraped data
   */
  async scrapeCompanyWebsite(domain) {
    try {
      // Simple implementation - in production, use proper web scraping
      const response = await axios.get(`https://${domain}`, {
        timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; SamurAI-CompanyDetection/1.0)'
        }
      });

      const html = response.data;
      const scrapedData = {};

      // Extract title
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (titleMatch) {
        scrapedData.title = titleMatch[1].trim();
      }

      // Extract description from meta tags
      const descMatch = html.match(/<meta[^>]*name=['"](description|Description)['"]\s*content=['"]([^'"]+)['"][^>]*>/i);
      if (descMatch) {
        scrapedData.description = descMatch[2].trim();
      }

      return scrapedData;

    } catch (error) {
      console.error('Website scraping error:', error);
      return null;
    }
  }

  /**
   * Get company logo URL
   * @param {string} domain - Company domain
   * @param {string} companyName - Company name
   * @returns {Promise<string>} Logo URL
   */
  async getCompanyLogo(domain) {
    if (!domain) return null;
  
    const protocols = ["https://", "http://"];
    const logoPaths = [
      "/favicon.ico",
      "/favicon.png",
      "/logo.png",
      "/logo.jpg",
      "/images/logo.png",
      "/images/logo.jpg"
    ];
  
    for (const protocol of protocols) {
      for (const path of logoPaths) {
        const url = `${protocol}${domain}${path}`;
        try {
          // On commence avec HEAD (rapide, pas de téléchargement complet)
          let response = await axios.head(url, {
            timeout: 5000,
            validateStatus: status => status < 500 // accepte aussi 403/404
          });
  
          // Si HEAD échoue (certains serveurs refusent HEAD)
          if (response.status === 405 || response.status === 403) {
            response = await axios.get(url, {
              timeout: 5000,
              responseType: "arraybuffer",
              validateStatus: status => status < 500
            });
          }
  
          if (response.status === 200) {
            return url; // ✅ trouvé !
          }
        } catch (error) {
          console.warn(`⚠️ Impossible d’accéder à ${url} :`, error.message);
          // continue la boucle → essaie le prochain chemin
        }
      }
    }
  
    // Si rien trouvé
    return null;
  }
  

  /**
   * Classify company using AI-based analysis
   * @param {string} domain - Company domain
   * @param {Object} companyInfo - Enhanced company information
   * @returns {Promise<Object>} Classification result
   */
  async classifyCompany(domain, companyInfo) {
    try {
      const classification = {
        industry: this.classifyIndustry(domain, companyInfo),
        size: this.estimateCompanySize(domain, companyInfo),
        confidence: 0
      };

      // Calculate classification confidence
      classification.confidence = this.calculateClassificationConfidence(classification, domain, companyInfo);

      return classification;

    } catch (error) {
      console.error('Company classification error:', error);
      return {
        industry: 'Other',
        size: 'Medium (51-200 employees)',
        confidence: 0.3
      };
    }
  }

  /**
   * Classify company industry based on domain and info
   * @param {string} domain - Company domain
   * @param {Object} companyInfo - Company information
   * @returns {string} Classified industry
   */
  classifyIndustry(domain, companyInfo) {
    const searchText = `${domain} ${companyInfo.name || ''} ${companyInfo.description || ''} ${companyInfo.title || ''}`.toLowerCase();

    let bestMatch = 'Other';
    let bestScore = 0;

    for (const [industry, keywords] of Object.entries(this.industryKeywords)) {
      const score = keywords.reduce((acc, keyword) => {
        const regex = new RegExp(keyword, 'gi');
        const matches = searchText.match(regex);
        return acc + (matches ? matches.length : 0);
      }, 0);

      if (score > bestScore) {
        bestScore = score;
        bestMatch = industry;
      }
    }

    return bestMatch;
  }

  /**
   * Estimate company size based on various indicators
   * @param {string} domain - Company domain
   * @param {Object} companyInfo - Company information
   * @returns {string} Estimated company size
   */
  estimateCompanySize(domain, companyInfo) {
    const searchText = `${domain} ${companyInfo.name || ''}`.toLowerCase();

    // If we have employee count from API
    if (companyInfo.employees) {
      if (companyInfo.employees >= 1000) return 'Enterprise (1000+ employees)';
      if (companyInfo.employees >= 201) return 'Large (201-1000 employees)';
      if (companyInfo.employees >= 51) return 'Medium (51-200 employees)';
      return 'Small (1-50 employees)';
    }

    // Use keyword-based estimation
    for (const [size, keywords] of Object.entries(this.sizeIndicators)) {
      if (keywords.some(keyword => searchText.includes(keyword))) {
        return size;
      }
    }

    // Default to medium size
    return 'Medium (51-200 employees)';
  }

  /**
   * Calculate classification confidence
   * @param {Object} classification - Classification result
   * @param {string} domain - Company domain
   * @param {Object} companyInfo - Company information
   * @returns {number} Confidence score (0-1)
   */
  calculateClassificationConfidence(classification, domain, companyInfo) {
    let confidence = 0.4; // Base confidence

    // Increase confidence based on available data
    if (companyInfo.description) confidence += 0.2;
    if (companyInfo.employees) confidence += 0.2;
    if (companyInfo.title) confidence += 0.1;
    if (companyInfo.isAccessible) confidence += 0.1;

    return Math.min(confidence, 1.0);
  }

  /**
   * Calculate overall confidence score
   * @param {Object} basicInfo - Basic company information
   * @param {Object} enhancedInfo - Enhanced company information
   * @param {Object} classificationResult - Classification result
   * @returns {number} Overall confidence score (0-1)
   */
  calculateConfidence(basicInfo, enhancedInfo, classificationResult) {
    let confidence = 0.3; // Base confidence

    // Domain accessibility
    if (basicInfo.isAccessible) confidence += 0.2;

    // Enhanced data availability
    if (enhancedInfo.description) confidence += 0.2;
    if (enhancedInfo.logo) confidence += 0.1;
    if (enhancedInfo.employees) confidence += 0.1;

    // Classification confidence
    confidence += classificationResult.confidence * 0.1;

    return Math.min(confidence, 1.0);
  }

  /**
   * Get AI-powered suggestions for profiling
   * @param {Object} companyInfo - Detected company information
   * @param {string} userRole - User's role
   * @returns {Promise<Object>} AI suggestions
   */
  async generateAISuggestions(companyInfo, userRole = '') {
    try {
      const suggestions = {
        compliance: this.suggestComplianceFrameworks(companyInfo),
        securityTools: this.suggestSecurityTools(companyInfo, userRole),
        roleSuggestions: this.suggestRoleCategories(userRole, companyInfo.industry),
        industryInsights: this.getIndustryInsights(companyInfo.industry)
      };

      return suggestions;

    } catch (error) {
      console.error('AI suggestions generation error:', error);
      return {
        compliance: [],
        securityTools: [],
        roleSuggestions: [],
        industryInsights: {}
      };
    }
  }

  /**
   * Suggest compliance frameworks based on company info
   * @param {Object} companyInfo - Company information
   * @returns {Array} Compliance framework suggestions
   */
  suggestComplianceFrameworks(companyInfo) {
    const suggestions = [];

    // Industry-specific compliance requirements
    const complianceMap = {
      'Health Care and Medical': [
        { framework: 'HIPAA (US Healthcare)', mandatory: true, confidence: 0.9, reason: 'Healthcare industry requires HIPAA compliance' },
        { framework: 'SOC 2 (Global)', mandatory: false, confidence: 0.8, reason: 'Recommended for healthcare data security' }
      ],
      'Financial Services': [
        { framework: 'SOX (US Public Companies)', mandatory: true, confidence: 0.8, reason: 'Financial services often require SOX compliance' },
        { framework: 'PCI DSS (US/Canada)', mandatory: true, confidence: 0.9, reason: 'Payment processing requires PCI DSS' }
      ],
      'Government': [
        { framework: 'FedRAMP (US Government)', mandatory: true, confidence: 0.9, reason: 'Government agencies require FedRAMP' },
        { framework: 'NIST Framework (Global)', mandatory: true, confidence: 0.8, reason: 'NIST framework is standard for government' }
      ]
    };

    const industrySuggestions = complianceMap[companyInfo.industry] || [];
    suggestions.push(...industrySuggestions);

    // Universal suggestions
    suggestions.push(
      { framework: 'ISO 27001 (Global)', mandatory: false, confidence: 0.7, reason: 'Global standard for information security' },
      { framework: 'GDPR (EU Privacy)', mandatory: false, confidence: 0.6, reason: 'Required if handling EU personal data' }
    );

    return suggestions;
  }

  /**
   * Suggest security tools based on company info and role
   * @param {Object} companyInfo - Company information
   * @param {string} userRole - User's role
   * @returns {Array} Security tool suggestions
   */
  suggestSecurityTools(companyInfo, userRole = '') {
    const suggestions = [];
    const roleLower = userRole.toLowerCase();

    // Role-based suggestions
    if (roleLower.includes('ciso') || roleLower.includes('security')) {
      suggestions.push(
        { category: 'SIEM', tool: 'Security Information & Event Management', priority: 'high', reason: 'Critical for security leadership' },
        { category: 'GRC', tool: 'Governance, Risk & Compliance', priority: 'high', reason: 'Essential for security governance' }
      );
    }

    if (roleLower.includes('network') || roleLower.includes('infrastructure')) {
      suggestions.push(
        { category: 'Firewall', tool: 'Next-Generation Firewall (NGFW)', priority: 'high', reason: 'Core network security' },
        { category: 'Monitoring', tool: 'Network Monitoring', priority: 'medium', reason: 'Infrastructure visibility' }
      );
    }

    // Industry-specific suggestions
    if (companyInfo.industry === 'Health Care and Medical') {
      suggestions.push(
        { category: 'DLP', tool: 'Data Loss Prevention', priority: 'high', reason: 'Critical for HIPAA compliance' },
        { category: 'Encryption', tool: 'Healthcare Data Encryption', priority: 'high', reason: 'Patient data protection' }
      );
    }

    return suggestions;
  }

  /**
   * Suggest role categories based on user input and industry
   * @param {string} userRole - User's role input
   * @param {string} industry - Company industry
   * @returns {Array} Role suggestions
   */
  suggestRoleCategories(userRole, industry) {
    const suggestions = [];
    const roleLower = userRole.toLowerCase();

    // Common security role patterns
    const rolePatterns = {
      'security': ['Security Analyst', 'Security Engineer', 'Security Manager', 'CISO'],
      'network': ['Network Administrator', 'Network Security Engineer', 'Network Analyst'],
      'compliance': ['Compliance Officer', 'Risk Manager', 'Audit Manager'],
      'it': ['IT Manager', 'System Administrator', 'IT Security Specialist']
    };

    for (const [pattern, roles] of Object.entries(rolePatterns)) {
      if (roleLower.includes(pattern)) {
        suggestions.push(...roles.map(role => ({
          suggestion: role,
          confidence: 0.8,
          source: 'role_pattern_matching'
        })));
        break;
      }
    }

    // Industry-specific role suggestions
    if (industry === 'Health Care and Medical') {
      suggestions.push({
        suggestion: 'Healthcare Security Officer',
        confidence: 0.7,
        source: 'industry_specific'
      });
    }

    return suggestions.slice(0, 5); // Limit to top 5 suggestions
  }

  /**
   * Get industry-specific insights
   * @param {string} industry - Company industry
   * @returns {Object} Industry insights
   */
  getIndustryInsights(industry) {
    const insights = {
      'Health Care and Medical': {
        keyThreats: ['Data breaches', 'Ransomware', 'Medical device vulnerabilities'],
        regulations: ['HIPAA', 'HITECH', 'State privacy laws'],
        bestPractices: ['End-to-end encryption', 'Access controls', 'Regular audits']
      },
      'Financial Services': {
        keyThreats: ['Financial fraud', 'Data theft', 'Regulatory violations'],
        regulations: ['SOX', 'PCI DSS', 'GLBA'],
        bestPractices: ['Multi-factor authentication', 'Transaction monitoring', 'Incident response']
      }
    };

    return insights[industry] || {
      keyThreats: ['Cyber attacks', 'Data breaches', 'Insider threats'],
      regulations: ['General data protection', 'Industry standards'],
      bestPractices: ['Security awareness', 'Regular updates', 'Backup strategies']
    };
  }
}

module.exports = new CompanyDetectionService();

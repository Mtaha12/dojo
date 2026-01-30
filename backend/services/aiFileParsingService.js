/**
 * AI File Parsing Service
 * Uses OpenAI to extract context from uploaded files
 */

const OpenAI = require('openai');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const logger = require('../utils/logger');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

class AIFileParsingService {
  /**
   * Parse file based on type
   */
  async parseFile(fileBuffer, fileName, mimeType) {
    logger.info(`🤖 Parsing file: ${fileName} (${mimeType})`);
    
    try {
      // Determine file category
      if (mimeType.startsWith('image/')) {
        return await this.parseImage(fileBuffer, fileName);
      } else if (mimeType === 'application/pdf') {
        return await this.parsePDF(fileBuffer, fileName);
      } else if (mimeType.includes('log') || mimeType === 'text/plain') {
        return await this.parseLogFile(fileBuffer, fileName);
      } else if (mimeType.includes('json')) {
        return await this.parseJSON(fileBuffer, fileName);
      } else {
        throw new Error(`Unsupported file type: ${mimeType}`);
      }
    } catch (error) {
      logger.error(`❌ File parsing error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Parse image (network diagram, screenshot) with OpenAI Vision
   */
  async parseImage(imageBuffer, fileName) {
    logger.info(`📸 Parsing image with OpenAI Vision: ${fileName}`);
    
    try {
      // Convert buffer to base64
      const base64Image = imageBuffer.toString('base64');
      const imageUrl = `data:image/jpeg;base64,${base64Image}`;

      const response = await openai.chat.completions.create({
        model: "gpt-4-vision-preview",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this cybersecurity-related image. Extract:
1. What type of diagram/screenshot is this? (network diagram, security architecture, log screenshot, etc.)
2. Identify all technologies, vendors, and products visible
3. Describe the topology or architecture
4. Identify potential security concerns or gaps
5. List entities (servers, firewalls, endpoints, etc.)
6. Suggest relevant cybersecurity products that would fit this environment

Format response as JSON with keys: type, description, technologies, entities, security_concerns, product_recommendations`
              },
              {
                type: "image_url",
                image_url: {
                  url: imageUrl
                }
              }
            ]
          }
        ],
        max_tokens: 1000
      });

      const content = response.choices[0].message.content;
      
      // Try to parse as JSON, fallback to text analysis
      let parsedData;
      try {
        parsedData = JSON.parse(content);
      } catch (e) {
        // If not JSON, create structured data from text
        parsedData = this.extractStructuredData(content);
      }

      return {
        extractedText: content,
        visualAnalysis: {
          description: parsedData.description || content.substring(0, 500),
          entities: parsedData.entities || this.extractEntities(content),
          technologies: parsedData.technologies || this.extractTechnologies(content),
          topology: parsedData.type || 'Unknown'
        },
        securityAnalysis: {
          vulnerabilities: parsedData.security_concerns || [],
          recommendations: parsedData.product_recommendations || [],
          severity: this.assessSeverity(parsedData.security_concerns)
        },
        keywords: this.extractKeywords(content),
        summary: parsedData.description || content.substring(0, 200)
      };
    } catch (error) {
      logger.error(`❌ Image parsing error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Parse PDF document
   */
  async parsePDF(pdfBuffer, fileName) {
    logger.info(`📄 Parsing PDF: ${fileName}`);
    
    try {
      // Extract text from PDF
      const pdfData = await pdfParse(pdfBuffer);
      const text = pdfData.text;

      // Analyze with OpenAI
      const response = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: "You are a cybersecurity analyst. Extract key information from security documents."
          },
          {
            role: "user",
            content: `Analyze this security document. Extract:
1. Document type (security policy, compliance report, architecture doc, etc.)
2. Key technologies and products mentioned
3. Security requirements or concerns
4. Compliance standards mentioned (GDPR, HIPAA, ISO27001, etc.)
5. Recommended security products that would address needs

Document text:
${text.substring(0, 10000)}

Format as JSON with keys: doc_type, technologies, requirements, compliance, recommendations`
          }
        ],
        max_tokens: 1000
      });

      const analysis = response.choices[0].message.content;
      let parsedData;
      
      try {
        parsedData = JSON.parse(analysis);
      } catch (e) {
        parsedData = this.extractStructuredData(analysis);
      }

      return {
        extractedText: text,
        securityAnalysis: {
          vulnerabilities: parsedData.requirements || [],
          recommendations: parsedData.recommendations || [],
          severity: 'medium'
        },
        keywords: this.extractKeywords(text),
        summary: parsedData.doc_type || text.substring(0, 200)
      };
    } catch (error) {
      logger.error(`❌ PDF parsing error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Parse security log file
   */
  async parseLogFile(logBuffer, fileName) {
    logger.info(`📋 Parsing log file: ${fileName}`);
    
    try {
      const logText = logBuffer.toString('utf-8');
      
      // Analyze with OpenAI
      const response = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: "You are a security analyst specializing in log analysis."
          },
          {
            role: "user",
            content: `Analyze these security logs. Extract:
1. Log type (firewall, IDS, application, system, etc.)
2. Detected threats or anomalies
3. Source technologies
4. Severity of issues
5. Recommended security products to address issues

Logs (first 5000 chars):
${logText.substring(0, 5000)}

Format as JSON with keys: log_type, threats, technologies, severity, recommendations`
          }
        ],
        max_tokens: 1000
      });

      const analysis = response.choices[0].message.content;
      let parsedData;
      
      try {
        parsedData = JSON.parse(analysis);
      } catch (e) {
        parsedData = this.extractStructuredData(analysis);
      }

      return {
        extractedText: logText,
        securityAnalysis: {
          vulnerabilities: parsedData.threats || [],
          threats: parsedData.threats || [],
          recommendations: parsedData.recommendations || [],
          severity: parsedData.severity || 'medium'
        },
        keywords: this.extractKeywords(logText),
        summary: parsedData.log_type || 'Security log analysis'
      };
    } catch (error) {
      logger.error(`❌ Log parsing error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Parse JSON configuration file
   */
  async parseJSON(jsonBuffer, fileName) {
    logger.info(`🔧 Parsing JSON config: ${fileName}`);
    
    try {
      const jsonText = jsonBuffer.toString('utf-8');
      const jsonData = JSON.parse(jsonText);

      // Analyze with OpenAI
      const response = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview",
        messages: [
          {
            role: "system",
            content: "You are analyzing security configuration files."
          },
          {
            role: "user",
            content: `Analyze this configuration. Extract:
1. Configuration type
2. Technologies configured
3. Security settings
4. Potential security gaps
5. Recommended products

Config:
${JSON.stringify(jsonData, null, 2).substring(0, 5000)}

Format as JSON with keys: config_type, technologies, security_gaps, recommendations`
          }
        ],
        max_tokens: 1000
      });

      const analysis = response.choices[0].message.content;
      let parsedData;
      
      try {
        parsedData = JSON.parse(analysis);
      } catch (e) {
        parsedData = this.extractStructuredData(analysis);
      }

      return {
        extractedText: jsonText,
        securityAnalysis: {
          vulnerabilities: parsedData.security_gaps || [],
          recommendations: parsedData.recommendations || [],
          severity: 'low'
        },
        keywords: this.extractKeywords(jsonText),
        summary: parsedData.config_type || 'Configuration analysis'
      };
    } catch (error) {
      logger.error(`❌ JSON parsing error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Helper: Extract structured data from text
   */
  extractStructuredData(text) {
    return {
      description: text.substring(0, 200),
      technologies: this.extractTechnologies(text),
      entities: this.extractEntities(text),
      security_concerns: this.extractSecurityConcerns(text),
      recommendations: []
    };
  }

  /**
   * Helper: Extract technology names
   */
  extractTechnologies(text) {
    const techKeywords = [
      'Cisco', 'Fortinet', 'Palo Alto', 'Splunk', 'Wazuh', 'AWS', 'Azure', 'GCP',
      'Linux', 'Windows', 'Docker', 'Kubernetes', 'firewall', 'IDS', 'IPS',
      'SIEM', 'EDR', 'VPN', 'proxy', 'load balancer'
    ];
    
    return techKeywords.filter(tech => 
      text.toLowerCase().includes(tech.toLowerCase())
    );
  }

  /**
   * Helper: Extract entities
   */
  extractEntities(text) {
    const entityKeywords = [
      'server', 'firewall', 'router', 'switch', 'endpoint', 'database',
      'web server', 'application', 'network', 'cloud', 'on-premise'
    ];
    
    return entityKeywords.filter(entity => 
      text.toLowerCase().includes(entity.toLowerCase())
    );
  }

  /**
   * Helper: Extract security concerns
   */
  extractSecurityConcerns(text) {
    const securityKeywords = [
      'vulnerability', 'threat', 'attack', 'breach', 'malware', 'ransomware',
      'unauthorized', 'exposed', 'insecure', 'weak', 'misconfigured'
    ];
    
    return securityKeywords.filter(concern => 
      text.toLowerCase().includes(concern.toLowerCase())
    ).map(concern => `Potential ${concern} detected`);
  }

  /**
   * Helper: Extract keywords
   */
  extractKeywords(text) {
    const words = text.toLowerCase().split(/\s+/);
    const stopWords = ['the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or'];
    
    const wordFreq = {};
    words.forEach(word => {
      if (word.length > 4 && !stopWords.includes(word)) {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });
    
    return Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word]) => word);
  }

  /**
   * Helper: Assess severity
   */
  assessSeverity(concerns) {
    if (!concerns || concerns.length === 0) return 'low';
    if (concerns.length > 5) return 'high';
    if (concerns.some(c => c.toLowerCase().includes('critical'))) return 'critical';
    return 'medium';
  }
}

module.exports = new AIFileParsingService();

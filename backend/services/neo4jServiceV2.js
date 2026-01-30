/**
 * Neo4j Service V2
 * Updated for AWS Gateway format with simplified schema
 */

const neo4j = require('neo4j-driver');

class Neo4jServiceV2 {
  constructor() {
    this.driver = null;
    this.connected = false;
  }

  /**
   * Initialize Neo4j connection
   */
  async connect() {
    try {
      const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
      const user = process.env.NEO4J_USER || 'neo4j';
      const password = process.env.NEO4J_PASSWORD || 'password';

      this.driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
      
      // Test connection
      const session = this.driver.session();
      await session.run('RETURN 1');
      await session.close();
      
      this.connected = true;
      console.log('✅ Neo4j V2 connected successfully');
      
      return true;
    } catch (error) {
      console.error('❌ Neo4j V2 connection failed:', error.message);
      this.connected = false;
      throw error;
    }
  }

  /**
   * Close connection
   */
  async close() {
    if (this.driver) {
      await this.driver.close();
      this.connected = false;
      console.log('Neo4j V2 connection closed');
    }
  }

  /**
   * Get product by ID (simplified format)
   */
  async getProductById(productId) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `
        MATCH (p:Product {product_id: $productId})
        RETURN p
        `,
        { productId: neo4j.int(productId) }
      );

      if (result.records.length === 0) {
        return null;
      }

      const product = result.records[0].get('p').properties;
      return this.formatProduct(product);
    } finally {
      await session.close();
    }
  }

  /**
   * Get products by IDs (batch)
   */
  async getProductsByIds(productIds) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `
        MATCH (p:Product)
        WHERE p.product_id IN $productIds
        RETURN p
        ORDER BY p.name
        `,
        { productIds: productIds.map(id => neo4j.int(id)) }
      );

      return result.records.map(record => {
        const product = record.get('p').properties;
        return this.formatProduct(product);
      });
    } finally {
      await session.close();
    }
  }

  /**
   * Search products (simplified)
   */
  async searchProducts(query, filters = {}) {
    const session = this.driver.session();
    try {
      let cypher = `MATCH (p:Product)`;
      
      // Only add WHERE clause if query is provided
      if (query && query.trim()) {
        cypher += `
        WHERE 
          toLower(p.name) CONTAINS toLower($query)
          OR toLower(p.vendor) CONTAINS toLower($query)
          OR toLower(p.category) CONTAINS toLower($query)
          OR toLower(p.short_description) CONTAINS toLower($query)
          OR ANY(tag IN p.tags WHERE toLower(tag) CONTAINS toLower($query))
          OR ANY(keyword IN p.keyword_triggers WHERE toLower(keyword) CONTAINS toLower($query))
        `;
      } else {
        // No query - get all products
        cypher += ` WHERE 1=1 `;
      }

      // Add filters
      if (filters.cost_tier) {
        cypher += ` AND p.cost_tier = $cost_tier`;
      }
      if (filters.platform) {
        cypher += ` AND $platform IN p.supported_platforms`;
      }
      if (filters.category) {
        cypher += ` AND toLower(p.category) CONTAINS toLower($category)`;
      }

      cypher += `
        RETURN p
        ORDER BY p.name
        LIMIT $limit
      `;

      const result = await session.run(cypher, {
        query: query || '',
        limit: neo4j.int(filters.limit || 100),
        cost_tier: filters.cost_tier,
        platform: filters.platform,
        category: filters.category
      });

      return result.records.map(record => {
        const product = record.get('p').properties;
        return this.formatProduct(product);
      });
    } finally {
      await session.close();
    }
  }

  /**
   * Get AI-recommended products based on requirements
   */
  async getRecommendedProducts(requirements) {
    const session = this.driver.session();
    try {
      const {
        use_case,
        budget,
        platform,
        keywords = [],
        ideal_for,
        limit = 5
      } = requirements;

      let cypher = `
        MATCH (p:Product)
        WITH p,
          CASE
            WHEN $use_case IS NOT NULL AND ANY(uc IN p.use_cases WHERE toLower(uc) CONTAINS toLower($use_case)) THEN 3
            ELSE 0
          END +
          CASE
            WHEN $budget IS NOT NULL AND p.cost_tier = $budget THEN 2
            ELSE 0
          END +
          CASE
            WHEN $platform IS NOT NULL AND $platform IN p.supported_platforms THEN 2
            ELSE 0
          END +
          CASE
            WHEN SIZE($keywords) > 0 AND ANY(kw IN $keywords WHERE kw IN p.keyword_triggers) THEN 1
            ELSE 0
          END +
          CASE
            WHEN $ideal_for IS NOT NULL AND $ideal_for IN p.ideal_for THEN 1
            ELSE 0
          END AS relevance_score
        WHERE relevance_score > 0
        RETURN p, relevance_score
        ORDER BY relevance_score DESC, p.name
        LIMIT $limit
      `;

      const result = await session.run(cypher, {
        use_case: use_case || null,
        budget: budget || null,
        platform: platform || null,
        keywords: keywords || [],
        ideal_for: ideal_for || null,
        limit: neo4j.int(limit)
      });

      return result.records.map(record => {
        const product = record.get('p').properties;
        const relevance_score = record.get('relevance_score').toNumber();
        return {
          ...this.formatProduct(product),
          relevance_score,
          match_quality: this.getMatchQuality(relevance_score)
        };
      });
    } finally {
      await session.close();
    }
  }

  /**
   * Get product with full relationships (integrations)
   */
  async getProductWithRelationships(productId) {
    const session = this.driver.session();
    try {
      // Get product
      const product = await this.getProductById(productId);
      if (!product) {
        return null;
      }

      // Get integrations (alternatives as integrations)
      const result = await session.run(
        `
        MATCH (p:Product {product_id: $productId})
        RETURN p.alternatives AS alternatives
        `,
        { productId: neo4j.int(productId) }
      );

      if (result.records.length > 0) {
        const alternatives = result.records[0].get('alternatives');
        product.related_products = alternatives || [];
      }

      return product;
    } finally {
      await session.close();
    }
  }

  /**
   * Get product integrations
   */
  async getProductIntegrations(productId) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `
        MATCH (p:Product {product_id: $productId})
        OPTIONAL MATCH (related:Product)
        WHERE related.name IN p.alternatives
        RETURN p.alternatives AS alternative_names, collect(related) AS related_products
        `,
        { productId: neo4j.int(productId) }
      );

      if (result.records.length === 0) {
        return [];
      }

      const alternativeNames = result.records[0].get('alternative_names') || [];
      const relatedProducts = result.records[0].get('related_products') || [];

      return relatedProducts
        .filter(rp => rp !== null)
        .map(rp => this.formatProduct(rp.properties));
    } finally {
      await session.close();
    }
  }

  /**
   * Get all categories
   */
  async getAllCategories() {
    const session = this.driver.session();
    try {
      const result = await session.run(`
        MATCH (p:Product)
        RETURN DISTINCT p.category AS category, count(p) AS count
        ORDER BY count DESC
      `);

      return result.records.map(record => ({
        category: record.get('category'),
        product_count: record.get('count').toNumber()
      }));
    } finally {
      await session.close();
    }
  }

  /**
   * Get all tags
   */
  async getAllTags() {
    const session = this.driver.session();
    try {
      const result = await session.run(`
        MATCH (p:Product)
        UNWIND p.tags AS tag
        RETURN tag, count(*) AS count
        ORDER BY count DESC
      `);

      return result.records.map(record => ({
        tag: record.get('tag'),
        product_count: record.get('count').toNumber()
      }));
    } finally {
      await session.close();
    }
  }

  /**
   * Get products by cost tier
   */
  async getProductsByCostTier(costTier) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `
        MATCH (p:Product {cost_tier: $costTier})
        RETURN p
        ORDER BY p.name
        `,
        { costTier }
      );

      return result.records.map(record => {
        const product = record.get('p').properties;
        return this.formatProduct(product);
      });
    } finally {
      await session.close();
    }
  }

  /**
   * Get products by platform support
   */
  async getProductsByPlatform(platform) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `
        MATCH (p:Product)
        WHERE $platform IN p.supported_platforms
        RETURN p
        ORDER BY p.name
        `,
        { platform }
      );

      return result.records.map(record => {
        const product = record.get('p').properties;
        return this.formatProduct(product);
      });
    } finally {
      await session.close();
    }
  }

  /**
   * Get database statistics
   */
  async getDatabaseStats() {
    const session = this.driver.session();
    try {
      const result = await session.run(`
        MATCH (p:Product)
        RETURN 
          count(p) AS total_products,
          count(DISTINCT p.category) AS total_categories,
          count(DISTINCT p.vendor) AS total_vendors
      `);

      const record = result.records[0];
      return {
        total_products: record.get('total_products').toNumber(),
        total_categories: record.get('total_categories').toNumber(),
        total_vendors: record.get('total_vendors').toNumber()
      };
    } finally {
      await session.close();
    }
  }

  /**
   * Format product for API response
   */
  formatProduct(product) {
    // Parse eks_compatibility from JSON string
    let eks_compatibility = {};
    if (product.eks_compatibility_json) {
      try {
        eks_compatibility = JSON.parse(product.eks_compatibility_json);
      } catch (e) {
        console.warn('Failed to parse eks_compatibility_json:', e.message);
      }
    }

    return {
      product_id: product.product_id?.toNumber ? product.product_id.toNumber() : product.product_id,
      name: product.name,
      vendor: product.vendor,
      category: product.category,
      short_description: product.short_description,
      tags: product.tags || [],
      use_cases: product.use_cases || [],
      cost_tier: product.cost_tier,
      cost_explanation: product.cost_explanation,
      supported_platforms: product.supported_platforms || [],
      eks_compatibility: eks_compatibility,
      ideal_for: product.ideal_for || [],
      strengths: product.strengths || [],
      weaknesses: product.weaknesses || [],
      keyword_triggers: product.keyword_triggers || [],
      alternatives: product.alternatives || [],
      decision_rationale: product.decision_rationale,
      example_outcome: product.example_outcome,
      logo: product.logo,
      official_website: product.official_website,
      documentation_url: product.documentation_url
    };
  }

  /**
   * Get match quality label
   */
  getMatchQuality(score) {
    if (score >= 5) return 'excellent';
    if (score >= 3) return 'good';
    if (score >= 2) return 'moderate';
    return 'low';
  }
}

// Singleton instance
const neo4jServiceV2 = new Neo4jServiceV2();

module.exports = neo4jServiceV2;

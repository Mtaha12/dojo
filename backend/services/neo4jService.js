/**
 * Neo4j Product Database Service
 * Handles all product data queries for the backend
 */

const neo4j = require('neo4j-driver');
const logger = require('../utils/logger');

class Neo4jService {
  constructor() {
    this.driver = null;
    this.connected = false;
    this.initialize();
  }

  /**
   * Initialize Neo4j connection
   */
  initialize() {
    try {
      const uri = process.env.NEO4J_URI || 'bolt://samurai-dojo-neo4j:7687';
      const user = process.env.NEO4J_USER || 'neo4j';
      const password = process.env.NEO4J_PASSWORD || 'SamurAIDojo2025!';

      this.driver = neo4j.driver(
        uri,
        neo4j.auth.basic(user, password),
        {
          maxConnectionLifetime: 3600000, // 1 hour
          maxConnectionPoolSize: 50,
          connectionAcquisitionTimeout: 60000
        }
      );

      logger.info(`✅ Neo4j driver initialized for ${uri}`);
      this.connected = true;
    } catch (error) {
      logger.error(`❌ Neo4j initialization failed: ${error.message}`);
      this.connected = false;
    }
  }

  /**
   * Test connection to Neo4j
   */
  async testConnection() {
    const session = this.driver.session();
    try {
      const result = await session.run('RETURN 1 AS num');
      const num = result.records[0].get('num').toNumber();
      return num === 1;
    } catch (error) {
      logger.error(`Neo4j connection test failed: ${error.message}`);
      return false;
    } finally {
      await session.close();
    }
  }

  /**
   * Get product by ID with full details
   */
  async getProductById(productId) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `MATCH (p:Product {product_id: $productId})
         OPTIONAL MATCH (p)-[:BELONGS_TO]->(c:Category)
         OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
         OPTIONAL MATCH (p)-[:INTEGRATES_WITH]->(i:Integration)
         OPTIONAL MATCH (p)-[:SOLVES]->(u:UseCase)
         RETURN p,
                c.name AS category,
                collect(DISTINCT f) AS features,
                collect(DISTINCT i.name) AS integrations,
                collect(DISTINCT u.name) AS use_cases`,
        { productId }
      );

      if (result.records.length === 0) {
        return null;
      }

      const record = result.records[0];
      const productNode = record.get('p').properties;

      // Parse aws_config if it's a JSON string
      let awsConfig = null;
      if (productNode.aws_config) {
        try {
          awsConfig = typeof productNode.aws_config === 'string' 
            ? JSON.parse(productNode.aws_config) 
            : productNode.aws_config;
        } catch (e) {
          logger.warn(`Failed to parse aws_config for product ${productId}: ${e.message}`);
          awsConfig = null;
        }
      }

      return {
        ...productNode,
        category: record.get('category'),
        features: record.get('features').map(f => f.properties),
        aws_config: awsConfig,
        integrations: record.get('integrations').filter(i => i),
        use_cases: record.get('use_cases').filter(u => u)
      };
    } catch (error) {
      logger.error(`Get product by ID error: ${error.message}`);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Search products with filters
   */
  async searchProducts(options = {}) {
    const {
      query = '',
      category = null,
      maxPrice = null,
      useCase = null,
      tier = null,
      limit = 10
    } = options;

    const session = this.driver.session();
    try {
      let cypher = `
        MATCH (p:Product)
        WHERE ($query = '' OR 
               toLower(p.name) CONTAINS toLower($query) OR 
               toLower(p.description) CONTAINS toLower($query) OR
               toLower(p.vendor) CONTAINS toLower($query))
      `;

      const params = {
        query: query || '',
        category,
        maxPrice,
        useCase,
        tier,
        limit: neo4j.int(limit)
      };

      if (category) {
        cypher += `
          AND EXISTS {
            MATCH (p)-[:BELONGS_TO]->(c:Category)
            WHERE c.name = $category OR c.type = $category
          }
        `;
      }

      if (maxPrice) {
        cypher += ` AND p.starting_price <= $maxPrice `;
      }

      if (useCase) {
        cypher += `
          AND EXISTS {
            MATCH (p)-[:SOLVES]->(u:UseCase)
            WHERE u.name = $useCase
          }
        `;
      }

      if (tier) {
        cypher += ` AND p.tier = $tier `;
      }

      cypher += `
        OPTIONAL MATCH (p)-[:BELONGS_TO]->(cat:Category)
        OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
        OPTIONAL MATCH (p)-[:SOLVES]->(u:UseCase)
        RETURN p,
               cat.name AS category,
               collect(DISTINCT f.name) AS features,
               collect(DISTINCT u.name) AS use_cases
        ORDER BY p.rating DESC, p.name ASC
        LIMIT $limit
      `;

      const result = await session.run(cypher, params);

      return result.records.map(record => {
        const productNode = record.get('p').properties;
        
        // Parse aws_config if it's a JSON string
        let awsConfig = null;
        if (productNode.aws_config) {
          try {
            awsConfig = typeof productNode.aws_config === 'string' 
              ? JSON.parse(productNode.aws_config) 
              : productNode.aws_config;
          } catch (e) {
            logger.warn(`Failed to parse aws_config for product ${productNode.product_id}: ${e.message}`);
            awsConfig = null;
          }
        }

        return {
          id: productNode.product_id,
          name: productNode.name,
          vendor: productNode.vendor,
          description: productNode.description,
          tier: productNode.tier,
          category: record.get('category'),
          rating: productNode.rating ? parseFloat(productNode.rating) : 0,
          price: productNode.starting_price ? parseFloat(productNode.starting_price) : 0,
          pricing_model: productNode.pricing_model,
          deployment_time: productNode.deployment_time,
          difficulty: productNode.difficulty,
          support_level: productNode.support_level,
          features: record.get('features').filter(f => f),
          use_cases: record.get('use_cases').filter(u => u),
          aws_config: awsConfig
        };
      });
    } catch (error) {
      logger.error(`Search products error: ${error.message}`);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Get AWS deployment configuration for a product
   */
  async getAWSDeploymentConfig(productId) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `MATCH (p:Product {product_id: $productId})-[:DEPLOYED_AS]->(a:AWSConfig)
         RETURN a, p.name AS product_name, p.vendor AS vendor`,
        { productId }
      );

      if (result.records.length === 0) {
        return null;
      }

      const record = result.records[0];
      return {
        product_name: record.get('product_name'),
        vendor: record.get('vendor'),
        ...record.get('a').properties
      };
    } catch (error) {
      logger.error(`Get AWS config error: ${error.message}`);
      throw error;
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
        MATCH (c:Category)
        OPTIONAL MATCH (c)<-[:BELONGS_TO]-(p:Product)
        RETURN c.name AS name,
               c.type AS type,
               c.description AS description,
               c.icon AS icon,
               count(p) AS product_count
        ORDER BY product_count DESC
      `);

      return result.records.map(record => ({
        name: record.get('name'),
        type: record.get('type'),
        description: record.get('description'),
        icon: record.get('icon'),
        product_count: record.get('product_count').toNumber()
      }));
    } catch (error) {
      logger.error(`Get categories error: ${error.message}`);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * Get all use cases
   */
  async getAllUseCases() {
    const session = this.driver.session();
    try {
      const result = await session.run(`
        MATCH (u:UseCase)
        OPTIONAL MATCH (u)<-[:SOLVES]-(p:Product)
        RETURN u.usecase_id AS id,
               u.name AS name,
               u.description AS description,
               u.severity AS severity,
               count(p) AS product_count
        ORDER BY product_count DESC
      `);

      return result.records.map(record => ({
        id: record.get('id'),
        name: record.get('name'),
        description: record.get('description'),
        severity: record.get('severity'),
        product_count: record.get('product_count').toNumber()
      }));
    } catch (error) {
      logger.error(`Get use cases error: ${error.message}`);
      throw error;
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
      const totalNodes = await session.run('MATCH (n) RETURN count(n) AS count');
      const totalProducts = await session.run('MATCH (p:Product) RETURN count(p) AS count');
      const productsByCategory = await session.run(`
        MATCH (p:Product)-[:BELONGS_TO]->(c:Category)
        RETURN c.name AS category, count(p) AS count
        ORDER BY count DESC
      `);

      return {
        total_nodes: totalNodes.records[0].get('count').toNumber(),
        total_products: totalProducts.records[0].get('count').toNumber(),
        products_by_category: productsByCategory.records.map(r => ({
          category: r.get('category'),
          count: r.get('count').toNumber()
        })),
        status: 'healthy'
      };
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      return { status: 'error', error: error.message };
    } finally {
      await session.close();
    }
  }

  /**
   * Close Neo4j connection
   */
  async close() {
    if (this.driver) {
      await this.driver.close();
      logger.info('Neo4j connection closed');
    }
  }
}

// Export singleton instance
module.exports = new Neo4jService();

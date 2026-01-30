/**
 * Analyze Products Script
 * Examines all products in Neo4j and categorizes them for aws_config updates
 */

const neo4jService = require('../services/neo4jService');

async function analyzeProducts() {
  try {
    console.log('🔍 Analyzing products in Neo4j...\n');

    // Fetch all products
    const session = neo4jService.driver.session();
    const result = await session.run(`
      MATCH (p:Product)
      RETURN p
      ORDER BY p.product_id
    `);

    const products = result.records.map(record => record.get('p').properties);
    
    console.log(`📦 Total Products: ${products.length}\n`);

    // Categorize products
    const categories = {
      ec2_candidates: [],
      eks_candidates: [],
      saas_candidates: [],
      unknown: []
    };

    products.forEach(product => {
      const analysis = {
        id: product.product_id,
        name: product.name,
        vendor: product.vendor,
        category: product.category,
        deployment_type: product.deployment_type,
        supported_platforms: product.supported_platforms || [],
        pricing_model: product.pricing_model,
        has_aws_config: !!product.aws_config
      };

      // Determine best deployment type
      if (product.aws_config) {
        // Already has config, skip
        return;
      }

      // Check if it's SaaS
      if (product.deployment_type === 'saas' || 
          product.deployment_type === 'cloud-based' ||
          product.pricing_model === 'subscription' && !product.supported_platforms.includes('on-premise')) {
        categories.saas_candidates.push(analysis);
      }
      // Check if it supports Kubernetes/EKS
      else if (product.supported_platforms.includes('eks') ||
               product.supported_platforms.includes('kubernetes') ||
               product.deployment_type === 'container' ||
               product.eks_compatibility) {
        categories.eks_candidates.push(analysis);
      }
      // Check if it supports EC2
      else if (product.supported_platforms.includes('ec2') ||
               product.supported_platforms.includes('on-premise') ||
               product.deployment_type === 'on-premise' ||
               product.deployment_type === 'agent-based') {
        categories.ec2_candidates.push(analysis);
      }
      else {
        categories.unknown.push(analysis);
      }
    });

    // Print analysis
    console.log('📊 ANALYSIS RESULTS:\n');
    console.log('━'.repeat(80));
    
    if (categories.ec2_candidates.length > 0) {
      console.log(`\n✅ EC2 CANDIDATES (${categories.ec2_candidates.length}):`);
      categories.ec2_candidates.forEach(p => {
        console.log(`   ${p.id}. ${p.name} - ${p.category} (${p.deployment_type})`);
      });
    }

    if (categories.eks_candidates.length > 0) {
      console.log(`\n✅ EKS CANDIDATES (${categories.eks_candidates.length}):`);
      categories.eks_candidates.forEach(p => {
        console.log(`   ${p.id}. ${p.name} - ${p.category} (${p.deployment_type})`);
      });
    }

    if (categories.saas_candidates.length > 0) {
      console.log(`\n✅ SaaS CANDIDATES (${categories.saas_candidates.length}):`);
      categories.saas_candidates.forEach(p => {
        console.log(`   ${p.id}. ${p.name} - ${p.category} (${p.deployment_type})`);
      });
    }

    if (categories.unknown.length > 0) {
      console.log(`\n⚠️  UNKNOWN/MANUAL REVIEW (${categories.unknown.length}):`);
      categories.unknown.forEach(p => {
        console.log(`   ${p.id}. ${p.name} - ${p.category}`);
        console.log(`      Deployment: ${p.deployment_type}, Platforms: ${p.supported_platforms.join(', ')}`);
      });
    }

    console.log('\n' + '━'.repeat(80));
    console.log(`\n✅ Products already configured: ${products.filter(p => p.aws_config).length}`);
    console.log(`⏳ Products needing update: ${products.filter(p => !p.aws_config).length}\n`);

    await session.close();
    await neo4jService.driver.close();
    return categories;

  } catch (error) {
    console.error('❌ Error analyzing products:', error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  analyzeProducts()
    .then(() => {
      console.log('✅ Analysis complete!');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Analysis failed:', error);
      process.exit(1);
    });
}

module.exports = { analyzeProducts };

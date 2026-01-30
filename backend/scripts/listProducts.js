/**
 * Simple Product Lister
 * Just fetches and displays all products from Neo4j
 */

const neo4j = require('neo4j-driver');

async function listProducts() {
  const uri = process.env.NEO4J_URI || 'bolt://samurai-dojo-neo4j:7687';
  const user = process.env.NEO4J_USER || 'neo4j';
  const password = process.env.NEO4J_PASSWORD || 'SamurAIDojo2025!';

  console.log(`\n🔌 Connecting to Neo4j at ${uri}...\n`);

  const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  const session = driver.session();

  try {
    const result = await session.run(`
      MATCH (p:Product)
      RETURN p
      ORDER BY p.product_id
    `);

    const products = result.records.map(record => record.get('p').properties);

    console.log(`📦 Found ${products.length} products\n`);
    console.log('═'.repeat(120));

    products.forEach((product, index) => {
      console.log(`\n${index + 1}. ${product.name} (ID: ${product.product_id})`);
      console.log(`   Vendor: ${product.vendor || 'N/A'}`);
      console.log(`   Category: ${product.category || 'N/A'}`);
      console.log(`   Deployment Type: ${product.deployment_type || 'N/A'}`);
      console.log(`   Platforms: ${product.supported_platforms?.join(', ') || 'N/A'}`);
      console.log(`   Pricing: ${product.pricing_model || 'N/A'}`);
      console.log(`   Cost Tier: ${product.cost_tier || 'N/A'}`);
      
      if (product.aws_config) {
        console.log(`   ✅ AWS Config: ${product.aws_config.service_type?.toUpperCase() || 'Present'}`);
      } else {
        console.log(`   ❌ AWS Config: Missing`);
      }
    });

    console.log('\n' + '═'.repeat(120));
    console.log(`\n📊 Summary:`);
    console.log(`   Total Products: ${products.length}`);
    console.log(`   With AWS Config: ${products.filter(p => p.aws_config).length}`);
    console.log(`   Without AWS Config: ${products.filter(p => !p.aws_config).length}\n`);

    // Categorize by deployment type
    const byDeployment = {};
    products.forEach(p => {
      const type = p.deployment_type || 'unknown';
      byDeployment[type] = (byDeployment[type] || 0) + 1;
    });

    console.log(`📈 By Deployment Type:`);
    Object.entries(byDeployment).forEach(([type, count]) => {
      console.log(`   ${type}: ${count}`);
    });

    console.log('');

  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  } finally {
    await session.close();
    await driver.close();
  }
}

// Run
listProducts()
  .then(() => {
    console.log('✅ Complete!\n');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Failed:', error);
    process.exit(1);
  });

/**
 * Import Updated Dataset to Neo4j
 * Reads dataset.json and updates all products in Neo4j with aws_config
 */

const fs = require('fs');
const path = require('path');
const neo4j = require('neo4j-driver');

// Paths
const DATASET_PATH = path.join(__dirname, '../../ProductsDataSet/dataset.json');

// Neo4j connection
const uri = process.env.NEO4J_URI || 'bolt://samurai-dojo-neo4j:7687';
const user = process.env.NEO4J_USER || 'neo4j';
const password = process.env.NEO4J_PASSWORD || 'SamurAIDojo2025!';

async function importDataset() {
  let driver;
  let session;

  try {
    console.log('📖 Reading updated dataset...\n');
    
    // Read dataset
    const datasetContent = fs.readFileSync(DATASET_PATH, 'utf8');
    const dataset = JSON.parse(datasetContent);
    
    console.log(`✅ Loaded ${dataset.products.length} products from dataset\n`);

    // Connect to Neo4j
    console.log(`🔌 Connecting to Neo4j at ${uri}...\n`);
    driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
    session = driver.session();

    // Test connection
    await session.run('RETURN 1');
    console.log('✅ Connected to Neo4j\n');

    console.log('🔄 Updating products in Neo4j...\n');
    console.log('━'.repeat(100));

    let updated = 0;
    let notFound = 0;
    let errors = 0;

    for (const product of dataset.products) {
      const productId = product.product_id;
      const productName = product.name;
      const awsConfig = product.aws_config;

      if (!awsConfig) {
        console.log(`⚠️  ${productId}. ${productName} - No aws_config in dataset (SKIP)`);
        continue;
      }

      try {
        // Update product in Neo4j
        const result = await session.run(`
          MATCH (p:Product {product_id: $productId})
          SET p.aws_config = $awsConfig
          RETURN p
        `, {
          productId: productId,
          awsConfig: awsConfig
        });

        if (result.records.length === 0) {
          console.log(`❌ ${productId}. ${productName} - Not found in Neo4j`);
          notFound++;
          continue;
        }

        console.log(`✅ ${productId}. ${productName} - Updated (${awsConfig.service_type.toUpperCase()})`);
        updated++;

      } catch (error) {
        console.log(`❌ ${productId}. ${productName} - Error: ${error.message}`);
        errors++;
      }
    }

    console.log('\n' + '━'.repeat(100));
    console.log(`\n📊 SUMMARY:`);
    console.log(`   ✅ Products updated: ${updated}`);
    console.log(`   ❌ Not found in Neo4j: ${notFound}`);
    console.log(`   ⚠️  Errors: ${errors}`);
    console.log(`   📦 Total in dataset: ${dataset.products.length}\n`);

    // Verify update
    console.log('🔍 Verifying update...\n');
    
    const verifyResult = await session.run(`
      MATCH (p:Product)
      RETURN 
        count(p) AS total,
        count(p.aws_config) AS with_aws_config
    `);

    const verification = verifyResult.records[0];
    const total = verification.get('total').toNumber();
    const withConfig = verification.get('with_aws_config').toNumber();

    console.log(`📈 Neo4j Status:`);
    console.log(`   Total products: ${total}`);
    console.log(`   With aws_config: ${withConfig}`);
    console.log(`   Missing aws_config: ${total - withConfig}\n`);

    if (withConfig === total) {
      console.log('🎉 SUCCESS! All products now have aws_config!\n');
    } else {
      console.log(`⚠️  ${total - withConfig} products still missing aws_config\n`);
    }

  } catch (error) {
    console.error('❌ Import failed:', error.message);
    throw error;
  } finally {
    if (session) await session.close();
    if (driver) await driver.close();
  }
}

// Run
importDataset()
  .then(() => {
    console.log('✅ Import complete!\n');
    console.log('🚀 Your deployment system is now ready!');
    console.log('   All products can be deployed to AWS via the frontend.\n');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Import failed:', error);
    process.exit(1);
  });

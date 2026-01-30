/**
 * Update Products with AWS Config
 * Intelligently adds aws_config to all products based on their characteristics
 */

const neo4jService = require('../services/neo4jService');

// AWS Configuration Templates
const AWS_CONFIG_TEMPLATES = {
  // EC2 configurations by product type
  ec2: {
    siem: {
      service_type: 'ec2',
      ami_id: 'ami-0c55b159cbfafe1f0', // Ubuntu 22.04 LTS
      instance_type: 't3.xlarge',
      deployment_time: '15-20 minutes',
      required_ports: [1514, 1515, 55000, 443]
    },
    ids_ips: {
      service_type: 'ec2',
      ami_id: 'ami-0c55b159cbfafe1f0',
      instance_type: 't3.large',
      deployment_time: '10-15 minutes',
      required_ports: [22, 443, 8080]
    },
    vulnerability_scanner: {
      service_type: 'ec2',
      ami_id: 'ami-0c55b159cbfafe1f0',
      instance_type: 't3.large',
      deployment_time: '12-18 minutes',
      required_ports: [443, 9392]
    },
    endpoint_protection: {
      service_type: 'ec2',
      ami_id: 'ami-0c55b159cbfafe1f0',
      instance_type: 't3.medium',
      deployment_time: '8-12 minutes',
      required_ports: [443, 8080]
    },
    firewall: {
      service_type: 'ec2',
      ami_id: 'ami-0c55b159cbfafe1f0',
      instance_type: 't3.large',
      deployment_time: '10-15 minutes',
      required_ports: [22, 80, 443]
    },
    default: {
      service_type: 'ec2',
      ami_id: 'ami-0c55b159cbfafe1f0',
      instance_type: 't3.medium',
      deployment_time: '10-15 minutes',
      required_ports: [22, 443]
    }
  },

  // EKS configurations
  eks: {
    monitoring: {
      service_type: 'eks',
      kubernetes_version: '1.29',
      use_fargate: false,
      deployment_time: '8-12 minutes',
      requires_daemonset: true
    },
    security: {
      service_type: 'eks',
      kubernetes_version: '1.29',
      use_fargate: false,
      deployment_time: '10-15 minutes',
      requires_daemonset: true,
      privileged: true
    },
    logging: {
      service_type: 'eks',
      kubernetes_version: '1.29',
      use_fargate: false,
      deployment_time: '8-12 minutes',
      requires_daemonset: false
    },
    default: {
      service_type: 'eks',
      kubernetes_version: '1.29',
      use_fargate: false,
      deployment_time: '10-15 minutes',
      requires_daemonset: false
    }
  },

  // SaaS configuration
  saas: {
    service_type: 'saas',
    setup_instructions: 'Sign up via vendor website and configure API integration'
  }
};

// Category to AWS config mapping
const CATEGORY_MAPPING = {
  // SIEM & Log Management
  'siem': { type: 'ec2', template: 'siem' },
  'log-management': { type: 'ec2', template: 'siem' },
  'security-analytics': { type: 'ec2', template: 'siem' },
  
  // IDS/IPS
  'ids': { type: 'ec2', template: 'ids_ips' },
  'ips': { type: 'ec2', template: 'ids_ips' },
  'network-security': { type: 'ec2', template: 'firewall' },
  
  // Vulnerability Management
  'vulnerability-scanner': { type: 'ec2', template: 'vulnerability_scanner' },
  'vulnerability-management': { type: 'ec2', template: 'vulnerability_scanner' },
  
  // Endpoint Security
  'endpoint-protection': { type: 'ec2', template: 'endpoint_protection' },
  'edr': { type: 'ec2', template: 'endpoint_protection' },
  'antivirus': { type: 'ec2', template: 'endpoint_protection' },
  
  // Cloud Native (EKS preferred)
  'container-security': { type: 'eks', template: 'security' },
  'kubernetes-security': { type: 'eks', template: 'security' },
  'runtime-security': { type: 'eks', template: 'security' },
  'monitoring': { type: 'eks', template: 'monitoring' },
  'observability': { type: 'eks', template: 'monitoring' },
  'apm': { type: 'eks', template: 'monitoring' },
  
  // SaaS
  'cloud-security': { type: 'saas', template: null },
  'identity-management': { type: 'saas', template: null },
  'compliance': { type: 'saas', template: null }
};

/**
 * Determine AWS config for a product
 */
function determineAwsConfig(product) {
  // If already has aws_config, skip
  if (product.aws_config) {
    return null;
  }

  const category = (product.category || '').toLowerCase().replace(/\s+/g, '-');
  const deploymentType = (product.deployment_type || '').toLowerCase();
  const supportedPlatforms = product.supported_platforms || [];
  const pricingModel = (product.pricing_model || '').toLowerCase();

  // Priority 1: Check if explicitly SaaS
  if (deploymentType === 'saas' || 
      deploymentType === 'cloud-based' || 
      (pricingModel === 'subscription' && !supportedPlatforms.includes('on-premise'))) {
    return {
      ...AWS_CONFIG_TEMPLATES.saas,
      website: product.official_website || `https://${product.vendor?.toLowerCase().replace(/\s+/g, '')}.com`
    };
  }

  // Priority 2: Check category mapping
  if (CATEGORY_MAPPING[category]) {
    const mapping = CATEGORY_MAPPING[category];
    
    if (mapping.type === 'saas') {
      return {
        ...AWS_CONFIG_TEMPLATES.saas,
        website: product.official_website
      };
    }
    
    if (mapping.type === 'eks' && (
      supportedPlatforms.includes('eks') || 
      supportedPlatforms.includes('kubernetes') ||
      product.eks_compatibility
    )) {
      const eksConfig = AWS_CONFIG_TEMPLATES.eks[mapping.template] || AWS_CONFIG_TEMPLATES.eks.default;
      return {
        ...eksConfig,
        helm_chart: `${product.name.toLowerCase().replace(/\s+/g, '-')}`
      };
    }
    
    if (mapping.type === 'ec2') {
      const ec2Config = AWS_CONFIG_TEMPLATES.ec2[mapping.template] || AWS_CONFIG_TEMPLATES.ec2.default;
      return {
        ...ec2Config,
        installation_script: `${product.name.toLowerCase().replace(/\s+/g, '-')}-install.sh`
      };
    }
  }

  // Priority 3: Check supported platforms
  if (supportedPlatforms.includes('eks') || supportedPlatforms.includes('kubernetes')) {
    const eksConfig = AWS_CONFIG_TEMPLATES.eks.default;
    return {
      ...eksConfig,
      helm_chart: `${product.name.toLowerCase().replace(/\s+/g, '-')}`
    };
  }

  if (supportedPlatforms.includes('ec2') || supportedPlatforms.includes('on-premise')) {
    const ec2Config = AWS_CONFIG_TEMPLATES.ec2.default;
    return {
      ...ec2Config,
      installation_script: `${product.name.toLowerCase().replace(/\s+/g, '-')}-install.sh`
    };
  }

  // Default: EC2
  const ec2Config = AWS_CONFIG_TEMPLATES.ec2.default;
  return {
    ...ec2Config,
    installation_script: `${product.name.toLowerCase().replace(/\s+/g, '-')}-install.sh`
  };
}

/**
 * Update all products with aws_config
 */
async function updateAllProducts(dryRun = true) {
  try {
    console.log('🚀 Starting product update process...\n');
    console.log(`Mode: ${dryRun ? '🔍 DRY RUN (preview only)' : '✅ LIVE UPDATE'}\n`);

    const session = neo4jService.driver.session();

    // Fetch all products
    const result = await session.run(`
      MATCH (p:Product)
      RETURN p
      ORDER BY p.product_id
    `);

    const products = result.records.map(record => ({
      node: record.get('p'),
      properties: record.get('p').properties
    }));

    console.log(`📦 Found ${products.length} products\n`);
    console.log('━'.repeat(100));

    let updated = 0;
    let skipped = 0;
    let errors = 0;

    for (const { properties: product } of products) {
      const productId = product.product_id;
      const productName = product.name;

      // Check if already has aws_config
      if (product.aws_config) {
        console.log(`⏭️  ${productId}. ${productName} - Already has aws_config (SKIP)`);
        skipped++;
        continue;
      }

      // Determine aws_config
      const awsConfig = determineAwsConfig(product);

      if (!awsConfig) {
        console.log(`⚠️  ${productId}. ${productName} - Could not determine config`);
        errors++;
        continue;
      }

      // Show what will be updated
      console.log(`\n${updated + 1}. ${productName} (ID: ${productId})`);
      console.log(`   Category: ${product.category}`);
      console.log(`   Deployment Type: ${product.deployment_type || 'N/A'}`);
      console.log(`   Platforms: ${(product.supported_platforms || []).join(', ') || 'N/A'}`);
      console.log(`   📝 AWS Config:`);
      console.log(`      Type: ${awsConfig.service_type.toUpperCase()}`);
      
      if (awsConfig.service_type === 'ec2') {
        console.log(`      Instance: ${awsConfig.instance_type}`);
        console.log(`      Time: ${awsConfig.deployment_time}`);
      } else if (awsConfig.service_type === 'eks') {
        console.log(`      K8s Version: ${awsConfig.kubernetes_version}`);
        console.log(`      Time: ${awsConfig.deployment_time}`);
      } else {
        console.log(`      Setup: ${awsConfig.setup_instructions}`);
      }

      // Update in Neo4j (if not dry run)
      if (!dryRun) {
        try {
          await session.run(`
            MATCH (p:Product {product_id: $productId})
            SET p.aws_config = $awsConfig
            RETURN p
          `, {
            productId: productId,
            awsConfig: awsConfig
          });
          console.log(`   ✅ Updated successfully`);
        } catch (updateError) {
          console.log(`   ❌ Update failed: ${updateError.message}`);
          errors++;
          continue;
        }
      }

      updated++;
    }

    console.log('\n' + '━'.repeat(100));
    console.log(`\n📊 SUMMARY:`);
    console.log(`   ✅ To be updated: ${updated}`);
    console.log(`   ⏭️  Skipped (already configured): ${skipped}`);
    console.log(`   ❌ Errors: ${errors}`);
    console.log(`   📦 Total: ${products.length}\n`);

    if (dryRun) {
      console.log('💡 This was a DRY RUN. To apply changes, run:');
      console.log('   node backend/scripts/updateProductsWithAwsConfig.js --apply\n');
    } else {
      console.log('✅ All updates applied successfully!\n');
    }

    await session.close();
    await neo4jService.driver.close();
    return { updated, skipped, errors };

  } catch (error) {
    console.error('❌ Error updating products:', error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  const args = process.argv.slice(2);
  const dryRun = !args.includes('--apply');

  updateAllProducts(dryRun)
    .then(() => {
      console.log('✅ Process complete!');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Process failed:', error);
      process.exit(1);
    });
}

module.exports = { updateAllProducts, determineAwsConfig };

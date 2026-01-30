/**
 * Add AWS Config to Dataset JSON
 * Reads dataset.json, adds intelligent aws_config to each product, saves updated version
 */

const fs = require('fs');
const path = require('path');

// Path to dataset
const DATASET_PATH = path.join(__dirname, '../../ProductsDataSet/dataset.json');
const BACKUP_PATH = path.join(__dirname, '../../ProductsDataSet/dataset.backup.json');

// AWS Config templates based on product categories
const AWS_CONFIGS = {
  // Firewalls and Network Security (EC2)
  'Next-Generation Firewall': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.xlarge',
    deployment_time: '15-20 minutes',
    installation_script: 'ngfw-install.sh',
    required_ports: [22, 80, 443, 8080]
  },
  'Firewall & Router': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.large',
    deployment_time: '12-18 minutes',
    installation_script: 'firewall-install.sh',
    required_ports: [22, 80, 443]
  },
  
  // SIEM and Monitoring (EC2)
  'SIEM & Endpoint Security': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.xlarge',
    deployment_time: '18-25 minutes',
    installation_script: 'siem-install.sh',
    required_ports: [1514, 1515, 55000, 443, 9200]
  },
  'SIEM & Log Management': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.xlarge',
    deployment_time: '18-25 minutes',
    installation_script: 'siem-install.sh',
    required_ports: [514, 1514, 443, 5601]
  },
  'SIEM & Network Security Monitoring': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.xlarge',
    deployment_time: '20-30 minutes',
    installation_script: 'siem-nsm-install.sh',
    required_ports: [443, 9200, 5601, 7760]
  },
  
  // IDS/IPS (EC2)
  'Intrusion Detection System (IDS/IPS)': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.large',
    deployment_time: '12-18 minutes',
    installation_script: 'ids-ips-install.sh',
    required_ports: [22, 443]
  },
  'Host-based Intrusion Detection System (HIDS)': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '10-15 minutes',
    installation_script: 'hids-install.sh',
    required_ports: [1514, 1515]
  },
  'Network Security Monitoring': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.large',
    deployment_time: '15-20 minutes',
    installation_script: 'nsm-install.sh',
    required_ports: [22, 443, 47760]
  },
  'Intrusion Prevention': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '8-12 minutes',
    installation_script: 'ips-install.sh',
    required_ports: [22]
  },
  
  // Vulnerability Scanners (EC2)
  'Vulnerability Scanner': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.large',
    deployment_time: '12-18 minutes',
    installation_script: 'vuln-scanner-install.sh',
    required_ports: [443, 9392]
  },
  'Network Scanner': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '8-12 minutes',
    installation_script: 'network-scanner-install.sh',
    required_ports: [22]
  },
  'Web Server Scanner': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '8-12 minutes',
    installation_script: 'web-scanner-install.sh',
    required_ports: [22]
  },
  
  // Container Security (EKS)
  'Container Security': {
    service_type: 'eks',
    kubernetes_version: '1.29',
    use_fargate: false,
    deployment_time: '10-15 minutes',
    helm_chart: 'container-security',
    requires_daemonset: true,
    privileged: true
  },
  'Container Vulnerability Scanner': {
    service_type: 'eks',
    kubernetes_version: '1.29',
    use_fargate: false,
    deployment_time: '8-12 minutes',
    helm_chart: 'vuln-scanner',
    requires_daemonset: false
  },
  'Kubernetes Security': {
    service_type: 'eks',
    kubernetes_version: '1.29',
    use_fargate: false,
    deployment_time: '10-15 minutes',
    helm_chart: 'k8s-security',
    requires_daemonset: true
  },
  
  // Threat Intelligence & Incident Response (EC2)
  'Incident Response Platform': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '12-18 minutes',
    installation_script: 'incident-response-install.sh',
    required_ports: [9000, 443]
  },
  'Threat Intelligence Platform': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '12-18 minutes',
    installation_script: 'threat-intel-install.sh',
    required_ports: [80, 443]
  },
  'Digital Forensics and Incident Response (DFIR)': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.large',
    deployment_time: '15-20 minutes',
    installation_script: 'dfir-install.sh',
    required_ports: [8000, 8889]
  },
  
  // Penetration Testing (EC2 - Specialized)
  'Penetration Testing': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.large',
    deployment_time: '10-15 minutes',
    installation_script: 'pentest-install.sh',
    required_ports: [22, 443]
  },
  'Penetration Testing Distribution': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.xlarge',
    deployment_time: '15-20 minutes',
    installation_script: 'kali-install.sh',
    required_ports: [22, 5900]
  },
  
  // Antivirus & Malware (EC2)
  'Antivirus': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '8-12 minutes',
    installation_script: 'antivirus-install.sh',
    required_ports: [3310]
  },
  'Malware Identification': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '8-12 minutes',
    installation_script: 'malware-id-install.sh',
    required_ports: [22]
  },
  
  // IAM (EC2)
  'Identity and Access Management': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '15-20 minutes',
    installation_script: 'iam-install.sh',
    required_ports: [80, 443, 389, 636]
  },
  
  // WAF (EC2)
  'Web Application Firewall (WAF)': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '10-15 minutes',
    installation_script: 'waf-install.sh',
    required_ports: [80, 443]
  },
  
  // Cloud/SaaS Services
  'Extended Detection and Response (XDR)': {
    service_type: 'saas',
    website: 'https://www.paloaltonetworks.com/cortex/cortex-xdr',
    setup_instructions: 'Sign up via Palo Alto Networks portal and configure cloud-based XDR'
  },
  'AI-Driven Network Security & WiFi Management': {
    service_type: 'saas',
    website: 'https://www.mist.com',
    setup_instructions: 'Register for Juniper Mist AI cloud service'
  },
  'AI Security & Model Protection': {
    service_type: 'saas',
    website: 'https://www.robustintelligence.com',
    setup_instructions: 'Contact vendor for cloud-based AI security platform'
  },
  'AI Security & Adversarial Defense': {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '10-15 minutes',
    installation_script: 'ai-security-install.sh',
    required_ports: [8888, 6006]
  }
};

/**
 * Get AWS config for a product based on category
 */
function getAwsConfig(product) {
  const category = product.category;
  const name = product.name.toLowerCase();
  
  // Direct category match
  if (AWS_CONFIGS[category]) {
    const config = { ...AWS_CONFIGS[category] };
    
    // Customize installation script name
    if (config.installation_script) {
      const scriptName = product.name.toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');
      config.installation_script = `${scriptName}-install.sh`;
    }
    
    // Customize helm chart name for EKS
    if (config.helm_chart && config.service_type === 'eks') {
      const chartName = product.name.toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');
      config.helm_chart = chartName;
    }
    
    return config;
  }
  
  // Default fallback (EC2)
  return {
    service_type: 'ec2',
    ami_id: 'ami-0c55b159cbfafe1f0',
    instance_type: 't3.medium',
    deployment_time: '10-15 minutes',
    installation_script: `${product.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}-install.sh`,
    required_ports: [22, 443]
  };
}

/**
 * Main function
 */
async function addAwsConfig() {
  try {
    console.log('📖 Reading dataset from:', DATASET_PATH);
    
    // Read dataset
    const datasetContent = fs.readFileSync(DATASET_PATH, 'utf8');
    const dataset = JSON.parse(datasetContent);
    
    console.log(`✅ Loaded ${dataset.products.length} products\n`);
    
    // Create backup
    console.log('💾 Creating backup at:', BACKUP_PATH);
    fs.writeFileSync(BACKUP_PATH, datasetContent, 'utf8');
    console.log('✅ Backup created\n');
    
    console.log('🔧 Adding aws_config to products...\n');
    console.log('━'.repeat(100));
    
    let updated = 0;
    let skipped = 0;
    
    // Process each product
    dataset.products.forEach((product, index) => {
      // Skip if already has aws_config
      if (product.aws_config) {
        console.log(`⏭️  ${product.product_id}. ${product.name} - Already has aws_config (SKIP)`);
        skipped++;
        return;
      }
      
      // Get AWS config
      const awsConfig = getAwsConfig(product);
      product.aws_config = awsConfig;
      
      // Log update
      console.log(`\n${updated + 1}. ${product.name} (ID: ${product.product_id})`);
      console.log(`   Category: ${product.category}`);
      console.log(`   ✅ Added AWS Config:`);
      console.log(`      Type: ${awsConfig.service_type.toUpperCase()}`);
      
      if (awsConfig.service_type === 'ec2') {
        console.log(`      Instance: ${awsConfig.instance_type}`);
        console.log(`      Time: ${awsConfig.deployment_time}`);
        console.log(`      Script: ${awsConfig.installation_script}`);
      } else if (awsConfig.service_type === 'eks') {
        console.log(`      K8s Version: ${awsConfig.kubernetes_version}`);
        console.log(`      Time: ${awsConfig.deployment_time}`);
        console.log(`      Helm Chart: ${awsConfig.helm_chart}`);
      } else {
        console.log(`      Website: ${awsConfig.website || 'N/A'}`);
      }
      
      updated++;
    });
    
    console.log('\n' + '━'.repeat(100));
    console.log(`\n📊 SUMMARY:`);
    console.log(`   ✅ Products updated: ${updated}`);
    console.log(`   ⏭️  Products skipped: ${skipped}`);
    console.log(`   📦 Total: ${dataset.products.length}\n`);
    
    // Update metadata
    dataset.dataset_version = "3.2";
    dataset.last_updated = new Date().toISOString().split('T')[0];
    
    // Write updated dataset
    console.log('💾 Writing updated dataset...');
    const updatedContent = JSON.stringify(dataset, null, 2);
    fs.writeFileSync(DATASET_PATH, updatedContent, 'utf8');
    
    console.log('✅ Dataset updated successfully!\n');
    console.log('📁 Files:');
    console.log(`   Original (backup): ${BACKUP_PATH}`);
    console.log(`   Updated: ${DATASET_PATH}\n`);
    console.log('🚀 Next steps:');
    console.log('   1. Review the updated dataset.json file');
    console.log('   2. Reload data into Neo4j using your import script\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    throw error;
  }
}

// Run
addAwsConfig()
  .then(() => {
    console.log('✅ Complete!');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Failed:', error);
    process.exit(1);
  });

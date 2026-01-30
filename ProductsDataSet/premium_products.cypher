// Premium Cybersecurity Products Data Import
// ===========================================

// 1. CREATE CATEGORIES
// ====================

CREATE (edr:Category {
  name: "Endpoint Detection & Response",
  type: "EDR",
  description: "Advanced threat detection and response for endpoints",
  icon: "🛡️"
});

CREATE (siem:Category {
  name: "SIEM Solutions",
  type: "SIEM",
  description: "Security Information and Event Management platforms",
  icon: "📊"
});

CREATE (network:Category {
  name: "Network Security",
  type: "Firewall",
  description: "Next-generation firewalls and network protection",
  icon: "🌐"
});

CREATE (cloud:Category {
  name: "Cloud Security",
  type: "CSPM",
  description: "Cloud Security Posture Management and protection",
  icon: "☁️"
});

CREATE (iam:Category {
  name: "Identity & Access Management",
  type: "IAM",
  description: "Identity management and privileged access control",
  icon: "🔐"
});

// 2. CREATE USE CASES
// ===================

CREATE (ransomware:UseCase {
  usecase_id: "UC001",
  name: "Ransomware Protection",
  description: "Detect and prevent ransomware attacks",
  severity: "critical"
});

CREATE (threatHunting:UseCase {
  usecase_id: "UC002",
  name: "Threat Hunting",
  description: "Proactive threat detection and investigation",
  severity: "high"
});

CREATE (compliance:UseCase {
  usecase_id: "UC003",
  name: "Compliance Monitoring",
  description: "Ensure regulatory compliance (SOC2, ISO27001, GDPR)",
  severity: "high"
});

CREATE (zeroTrust:UseCase {
  usecase_id: "UC004",
  name: "Zero Trust Architecture",
  description: "Implement zero trust security model",
  severity: "high"
});

CREATE (cloudProtection:UseCase {
  usecase_id: "UC005",
  name: "Cloud Workload Protection",
  description: "Secure cloud infrastructure and workloads",
  severity: "critical"
});

// 3. PREMIUM PRODUCTS - ENDPOINT DETECTION & RESPONSE
// ===================================================

// CROWDSTRIKE FALCON
CREATE (crowdstrike:Product {
  product_id: "PROD001",
  name: "CrowdStrike Falcon",
  vendor: "CrowdStrike",
  tier: "premium",
  category: "EDR",
  description: "Cloud-native endpoint protection platform with AI-powered threat intelligence and real-time response capabilities",
  logo_url: "https://www.crowdstrike.com/wp-content/uploads/2022/09/crowdstrike-falcon-logo.png",
  website: "https://www.crowdstrike.com",
  version: "7.x",
  rating: 4.9,
  deployment_time: "15-30 mins",
  difficulty: "intermediate",
  pricing_model: "per_endpoint",
  starting_price: 8.99,
  currency: "USD",
  support_level: "24/7"
})
-[:BELONGS_TO]->(edr),

(crowdstrike)-[:SOLVES]->(ransomware),
(crowdstrike)-[:SOLVES]->(threatHunting);

// Features
CREATE (crowdstrike)-[:HAS_FEATURE]->(:Feature {
  name: "Falcon Insight",
  description: "Advanced EDR with threat hunting and forensics",
  category: "Detection"
});

CREATE (crowdstrike)-[:HAS_FEATURE]->(:Feature {
  name: "Falcon Prevent",
  description: "Next-gen antivirus with machine learning",
  category: "Prevention"
});

CREATE (crowdstrike)-[:HAS_FEATURE]->(:Feature {
  name: "Falcon OverWatch",
  description: "24/7 managed threat hunting service",
  category: "Response"
});

// AWS Deployment Config
CREATE (crowdstrike)-[:DEPLOYED_AS]->(:AWSConfig {
  service_type: "ec2",
  ami_id: "ami-0c55b159cbfafe1f0",
  instance_type: "t3.xlarge",
  min_cpu: 4,
  min_ram: 16,
  min_storage: 100,
  installation_script: "curl -L https://raw.githubusercontent.com/CrowdStrike/Cloud-AWS/main/Falcon-Integration/install.sh | sudo bash",
  docker_image: "crowdstrike/falcon-sensor:latest",
  k8s_support: true,
  helm_chart: "crowdstrike/falcon-sensor"
});

// SENTINELONE SINGULARITY
CREATE (sentinelone:Product {
  product_id: "PROD002",
  name: "SentinelOne Singularity",
  vendor: "SentinelOne",
  tier: "premium",
  category: "EDR",
  description: "Autonomous AI-powered endpoint protection with automated threat response and remediation",
  logo_url: "https://www.sentinelone.com/wp-content/uploads/2022/03/s1-logo.png",
  website: "https://www.sentinelone.com",
  version: "23.x",
  rating: 4.8,
  deployment_time: "20-35 mins",
  difficulty: "intermediate",
  pricing_model: "per_endpoint",
  starting_price: 7.50,
  currency: "USD",
  support_level: "24/7"
})
-[:BELONGS_TO]->(edr),

(sentinelone)-[:SOLVES]->(ransomware),
(sentinelone)-[:SOLVES]->(threatHunting);

CREATE (sentinelone)-[:HAS_FEATURE]->(:Feature {
  name: "ActiveEDR",
  description: "Real-time EDR with automated investigation",
  category: "Detection"
});

CREATE (sentinelone)-[:HAS_FEATURE]->(:Feature {
  name: "Storyline",
  description: "AI-powered attack visualization and context",
  category: "Analysis"
});

CREATE (sentinelone)-[:HAS_FEATURE]->(:Feature {
  name: "Rollback",
  description: "Automatic malware rollback and remediation",
  category: "Response"
});

CREATE (sentinelone)-[:DEPLOYED_AS]->(:AWSConfig {
  service_type: "ec2",
  ami_id: "ami-0c55b159cbfafe1f0",
  instance_type: "t3.xlarge",
  min_cpu: 4,
  min_ram: 16,
  min_storage: 100,
  installation_script: "wget https://download.sentinelone.com/linux/agent && sudo dpkg -i agent",
  docker_image: "sentinelone/agent:latest",
  k8s_support: true,
  helm_chart: "sentinelone/agent"
});

// MICROSOFT DEFENDER FOR BUSINESS
CREATE (defender:Product {
  product_id: "PROD003",
  name: "Microsoft Defender for Business",
  vendor: "Microsoft",
  tier: "premium",
  category: "EDR",
  description: "Enterprise-grade endpoint security integrated with Microsoft 365 ecosystem",
  logo_url: "https://www.microsoft.com/security/blog/uploads/securityprod/2022/03/Defender-Business-Logo.png",
  website: "https://www.microsoft.com/security/business/endpoint-security/microsoft-defender-business",
  version: "Latest",
  rating: 4.7,
  deployment_time: "10-20 mins",
  difficulty: "beginner",
  pricing_model: "per_user",
  starting_price: 3.00,
  currency: "USD",
  support_level: "business_hours"
})
-[:BELONGS_TO]->(edr),

(defender)-[:SOLVES]->(ransomware),
(defender)-[:SOLVES]->(compliance);

CREATE (defender)-[:HAS_FEATURE]->(:Feature {
  name: "Attack Surface Reduction",
  description: "Reduce vulnerabilities and attack vectors",
  category: "Prevention"
});

CREATE (defender)-[:HAS_FEATURE]->(:Feature {
  name: "Next-Gen Protection",
  description: "Cloud-powered antivirus and antimalware",
  category: "Detection"
});

CREATE (defender)-[:HAS_FEATURE]->(:Feature {
  name: "Automated Investigation",
  description: "AI-powered threat investigation and response",
  category: "Response"
});

CREATE (defender)-[:DEPLOYED_AS]->(:AWSConfig {
  service_type: "ec2",
  ami_id: "ami-0c55b159cbfafe1f0",
  instance_type: "t3.large",
  min_cpu: 2,
  min_ram: 8,
  min_storage: 50,
  installation_script: "# Install via Microsoft Defender portal or Intune",
  azure_native: true,
  aws_compatible: true
});

// 4. PREMIUM PRODUCTS - SIEM SOLUTIONS
// ====================================

// SPLUNK ENTERPRISE SECURITY
CREATE (splunk:Product {
  product_id: "PROD010",
  name: "Splunk Enterprise Security",
  vendor: "Splunk",
  tier: "enterprise",
  category: "SIEM",
  description: "Industry-leading SIEM with advanced analytics, threat intelligence, and incident response",
  logo_url: "https://www.splunk.com/content/dam/splunk-blogs/images/2019/04/splunk-logo.png",
  website: "https://www.splunk.com/en_us/products/enterprise-security.html",
  version: "7.x",
  rating: 4.6,
  deployment_time: "60-120 mins",
  difficulty: "advanced",
  pricing_model: "subscription",
  starting_price: 1800.00,
  currency: "USD",
  support_level: "24/7"
})
-[:BELONGS_TO]->(siem),

(splunk)-[:SOLVES]->(threatHunting),
(splunk)-[:SOLVES]->(compliance);

CREATE (splunk)-[:HAS_FEATURE]->(:Feature {
  name: "User Behavior Analytics",
  description: "ML-powered anomaly detection for insider threats",
  category: "Analytics"
});

CREATE (splunk)-[:HAS_FEATURE]->(:Feature {
  name: "Threat Intelligence",
  description: "Integrated threat feeds and IOC matching",
  category: "Intelligence"
});

CREATE (splunk)-[:HAS_FEATURE]->(:Feature {
  name: "Incident Review",
  description: "Collaborative incident investigation workspace",
  category: "Response"
});

CREATE (splunk)-[:DEPLOYED_AS]->(:AWSConfig {
  service_type: "ec2",
  ami_id: "ami-0abcdef1234567890",
  instance_type: "m5.2xlarge",
  min_cpu: 8,
  min_ram: 32,
  min_storage: 500,
  installation_script: "wget -O splunk-9.0.0.tgz 'https://download.splunk.com/...' && tar xvfz splunk-9.0.0.tgz && cd splunk && bin/splunk start --accept-license",
  docker_image: "splunk/splunk:latest",
  k8s_support: true,
  helm_chart: "splunk/splunk-enterprise"
});

// ELASTIC SECURITY
CREATE (elastic:Product {
  product_id: "PROD011",
  name: "Elastic Security",
  vendor: "Elastic",
  tier: "premium",
  category: "SIEM",
  description: "Open-source SIEM with powerful search, visualization, and machine learning capabilities",
  logo_url: "https://www.elastic.co/static-res/images/elastic-logo-200.png",
  website: "https://www.elastic.co/security",
  version: "8.x",
  rating: 4.5,
  deployment_time: "45-90 mins",
  difficulty: "intermediate",
  pricing_model: "subscription",
  starting_price: 95.00,
  currency: "USD",
  support_level: "24/7"
})
-[:BELONGS_TO]->(siem),

(elastic)-[:SOLVES]->(threatHunting),
(elastic)-[:SOLVES]->(compliance);

CREATE (elastic)-[:HAS_FEATURE]->(:Feature {
  name: "Detection Engine",
  description: "Pre-built detection rules and ML jobs",
  category: "Detection"
});

CREATE (elastic)-[:HAS_FEATURE]->(:Feature {
  name: "Timeline",
  description: "Interactive threat investigation interface",
  category: "Investigation"
});

CREATE (elastic)-[:HAS_FEATURE]->(:Feature {
  name: "Case Management",
  description: "Built-in incident tracking and collaboration",
  category: "Response"
});

CREATE (elastic)-[:DEPLOYED_AS]->(:AWSConfig {
  service_type: "eks",
  cluster_name: "elastic-security-cluster",
  kubernetes_version: "1.29",
  instance_type: "m5.xlarge",
  min_cpu: 4,
  min_ram: 16,
  min_storage: 200,
  use_fargate: true,
  helm_chart: "elastic/elasticsearch",
  namespace: "elastic-system"
});

// 5. PREMIUM PRODUCTS - NETWORK SECURITY
// ======================================

// PALO ALTO NETWORKS
CREATE (paloalto:Product {
  product_id: "PROD020",
  name: "Palo Alto Networks Next-Gen Firewall",
  vendor: "Palo Alto Networks",
  tier: "enterprise",
  category: "Firewall",
  description: "Industry-leading NGFW with advanced threat prevention and zero trust capabilities",
  logo_url: "https://www.paloaltonetworks.com/content/dam/pan/en_US/images/logos/brand/pan-logo-badge-green-dark-kick-up.png",
  website: "https://www.paloaltonetworks.com",
  version: "11.x",
  rating: 4.8,
  deployment_time: "90-180 mins",
  difficulty: "advanced",
  pricing_model: "subscription",
  starting_price: 5000.00,
  currency: "USD",
  support_level: "24/7"
})
-[:BELONGS_TO]->(network),

(paloalto)-[:SOLVES]->(zeroTrust),
(paloalto)-[:SOLVES]->(threatHunting);

CREATE (paloalto)-[:HAS_FEATURE]->(:Feature {
  name: "WildFire",
  description: "Cloud-based malware analysis and prevention",
  category: "Prevention"
});

CREATE (paloalto)-[:HAS_FEATURE]->(:Feature {
  name: "App-ID",
  description: "Application visibility and control",
  category: "Visibility"
});

CREATE (paloalto)-[:HAS_FEATURE]->(:Feature {
  name: "Threat Prevention",
  description: "IPS, anti-malware, and URL filtering",
  category: "Protection"
});

CREATE (paloalto)-[:DEPLOYED_AS]->(:AWSConfig {
  service_type: "ec2",
  ami_id: "ami-paloalto-pa-vm-series",
  instance_type: "m5.xlarge",
  min_cpu: 4,
  min_ram: 16,
  min_storage: 100,
  installation_script: "# Deploy via AWS Marketplace",
  supports_autoscaling: true,
  vm_series: "PA-VM-300"
});

// 6. PREMIUM PRODUCTS - CLOUD SECURITY
// ====================================

// WIZ
CREATE (wiz:Product {
  product_id: "PROD030",
  name: "Wiz",
  vendor: "Wiz",
  tier: "premium",
  category: "CSPM",
  description: "Cloud security platform for AWS, Azure, and GCP with vulnerability management",
  logo_url: "https://www.wiz.io/images/wiz-logo.png",
  website: "https://www.wiz.io",
  version: "Latest",
  rating: 4.9,
  deployment_time: "30-60 mins",
  difficulty: "intermediate",
  pricing_model: "subscription",
  starting_price: 1500.00,
  currency: "USD",
  support_level: "24/7"
})
-[:BELONGS_TO]->(cloud),

(wiz)-[:SOLVES]->(cloudProtection),
(wiz)-[:SOLVES]->(compliance);

CREATE (wiz)-[:HAS_FEATURE]->(:Feature {
  name: "Cloud Security Graph",
  description: "Full visibility across cloud environments",
  category: "Visibility"
});

CREATE (wiz)-[:HAS_FEATURE]->(:Feature {
  name: "Vulnerability Management",
  description: "Prioritized vulnerability scanning and remediation",
  category: "Security"
});

CREATE (wiz)-[:HAS_FEATURE]->(:Feature {
  name: "Compliance Monitoring",
  description: "Automated compliance checks for major frameworks",
  category: "Compliance"
});

CREATE (wiz)-[:DEPLOYED_AS]->(:AWSConfig {
  service_type: "eks",
  cluster_name: "wiz-security-cluster",
  kubernetes_version: "1.29",
  use_fargate: true,
  helm_chart: "wiz/wiz-sensor",
  namespace: "wiz-system",
  agentless: true,
  api_integration: true
});

// 7. PREMIUM PRODUCTS - IDENTITY & ACCESS MANAGEMENT
// =================================================

// OKTA WORKFORCE IDENTITY
CREATE (okta:Product {
  product_id: "PROD040",
  name: "Okta Workforce Identity",
  vendor: "Okta",
  tier: "premium",
  category: "IAM",
  description: "Enterprise identity and access management with SSO, MFA, and lifecycle management",
  logo_url: "https://www.okta.com/sites/default/files/Okta_Logo_BrightBlue_Medium.png",
  website: "https://www.okta.com",
  version: "Latest",
  rating: 4.7,
  deployment_time: "60-120 mins",
  difficulty: "intermediate",
  pricing_model: "per_user",
  starting_price: 2.00,
  currency: "USD",
  support_level: "24/7"
})
-[:BELONGS_TO]->(iam),

(okta)-[:SOLVES]->(zeroTrust),
(okta)-[:SOLVES]->(compliance);

CREATE (okta)-[:HAS_FEATURE]->(:Feature {
  name: "Universal Directory",
  description: "Centralized user identity management",
  category: "Identity"
});

CREATE (okta)-[:HAS_FEATURE]->(:Feature {
  name: "Adaptive MFA",
  description: "Risk-based multi-factor authentication",
  category: "Security"
});

CREATE (okta)-[:HAS_FEATURE]->(:Feature {
  name: "Lifecycle Management",
  description: "Automated provisioning and deprovisioning",
  category: "Automation"
});

CREATE (okta)-[:DEPLOYED_AS]->(:AWSConfig {
  service_type: "saas",
  cloud_native: true,
  api_integration: true,
  saml_support: true,
  oidc_support: true
});

// 8. CREATE INTEGRATIONS
// ======================

CREATE (slack:Integration {name: "Slack", type: "notification", logo_url: "https://slack.com/logo.png"});
CREATE (jira:Integration {name: "Jira", type: "ticketing", logo_url: "https://www.atlassian.com/jira/logo.png"});
CREATE (teams:Integration {name: "Microsoft Teams", type: "collaboration", logo_url: "https://teams.microsoft.com/logo.png"});
CREATE (servicenow:Integration {name: "ServiceNow", type: "itsm", logo_url: "https://servicenow.com/logo.png"});
CREATE (aws:Integration {name: "AWS", type: "cloud", logo_url: "https://aws.amazon.com/logo.png"});
CREATE (azure:Integration {name: "Azure", type: "cloud", logo_url: "https://azure.microsoft.com/logo.png"});
CREATE (gcp:Integration {name: "Google Cloud", type: "cloud", logo_url: "https://cloud.google.com/logo.png"});

// Link products to integrations
MATCH (p:Product {product_id: "PROD001"}), (i:Integration {name: "Slack"})
CREATE (p)-[:INTEGRATES_WITH {setup_time: "5 mins", api_required: true}]->(i);

MATCH (p:Product {product_id: "PROD001"}), (i:Integration {name: "Jira"})
CREATE (p)-[:INTEGRATES_WITH {setup_time: "10 mins", api_required: true}]->(i);

MATCH (p:Product {product_id: "PROD001"}), (i:Integration {name: "AWS"})
CREATE (p)-[:INTEGRATES_WITH {setup_time: "15 mins", api_required: true}]->(i);

MATCH (p:Product {product_id: "PROD010"}), (i:Integration {name: "AWS"})
CREATE (p)-[:INTEGRATES_WITH {setup_time: "20 mins", api_required: true}]->(i);

MATCH (p:Product {product_id: "PROD010"}), (i:Integration {name: "ServiceNow"})
CREATE (p)-[:INTEGRATES_WITH {setup_time: "30 mins", api_required: true}]->(i);

// Verification Queries
// ====================

// Count products by category
MATCH (p:Product)-[:BELONGS_TO]->(c:Category)
RETURN c.name AS Category, count(p) AS ProductCount
ORDER BY ProductCount DESC;

// List all premium products
MATCH (p:Product {tier: "premium"})
RETURN p.name AS Product, p.vendor AS Vendor, p.starting_price AS Price;

// Products solving ransomware
MATCH (p:Product)-[:SOLVES]->(u:UseCase {name: "Ransomware Protection"})
RETURN p.name AS Product, p.category AS Category, p.rating AS Rating;

// Products with AWS deployment
MATCH (p:Product)-[:DEPLOYED_AS]->(a:AWSConfig)
RETURN p.name AS Product, a.service_type AS DeploymentType, a.instance_type AS InstanceType;

# 🔐 Premium Cybersecurity Products Dataset for Neo4j

## 📋 **Dataset Overview**

This dataset contains premium enterprise-grade cybersecurity products with full deployment configurations for AWS labs.

---

## 🏗️ **Neo4j Graph Schema**

### **Node Types:**

1. **Product** - Main cybersecurity product
2. **Category** - Product category (EDR, SIEM, Firewall, etc.)
3. **Feature** - Product feature
4. **Integration** - Third-party integrations
5. **AWSConfig** - AWS deployment configuration
6. **UseCase** - Security use cases

### **Relationships:**

- `(Product)-[:BELONGS_TO]->(Category)`
- `(Product)-[:HAS_FEATURE]->(Feature)`
- `(Product)-[:INTEGRATES_WITH]->(Integration)`
- `(Product)-[:DEPLOYED_AS]->(AWSConfig)`
- `(Product)-[:SOLVES]->(UseCase)`
- `(Category)-[:SUPPORTS]->(UseCase)`

---

## 📦 **Product Structure**

Each product contains:

```json
{
  "product_id": "unique-id",
  "name": "Product Name",
  "vendor": "Vendor Name",
  "category": "Category",
  "tier": "premium|enterprise|standard",
  "description": "Full description",
  "logo_url": "https://...",
  "website": "https://...",
  "pricing": {
    "model": "per_endpoint|subscription|perpetual",
    "starting_price": 0.00,
    "currency": "USD"
  },
  "features": [...],
  "integrations": [...],
  "use_cases": [...],
  "aws_deployment": {
    "service_types": ["ec2", "eks", "ecs"],
    "ami_id": "ami-xxxxx",
    "instance_requirements": {...},
    "installation_commands": [...],
    "docker_image": "...",
    "helm_chart": "..."
  },
  "metadata": {
    "compliance": ["SOC2", "ISO27001", ...],
    "deployment_time": "15-30 mins",
    "difficulty": "intermediate|advanced",
    "support_level": "24/7|business_hours"
  }
}
```

---

## 🎯 **Premium Products List**

### **Endpoint Detection & Response (EDR)**

1. **CrowdStrike Falcon**
2. **SentinelOne Singularity**
3. **Microsoft Defender for Business**
4. **Carbon Black Cloud**
5. **Cybereason Defense Platform**

### **SIEM Solutions**

1. **Splunk Enterprise Security**
2. **IBM QRadar**
3. **LogRhythm SIEM**
4. **Elastic Security**
5. **Azure Sentinel**

### **Network Security**

1. **Palo Alto Networks Next-Gen Firewall**
2. **Fortinet FortiGate**
3. **Cisco Firepower**
4. **Check Point CloudGuard**
5. **Zscaler Internet Access**

### **Cloud Security**

1. **Wiz**
2. **Prisma Cloud (Palo Alto)**
3. **Aqua Security**
4. **Lacework**
5. **Orca Security**

### **Identity & Access Management**

1. **Okta Workforce Identity**
2. **Microsoft Entra ID (Azure AD)**
3. **Ping Identity**
4. **CyberArk Privileged Access**
5. **BeyondTrust**

---

## 🚀 **AWS Deployment Configurations**

### **EC2 Deployment Template**

```json
{
  "service_type": "ec2",
  "product_name": "Product Name",
  "ami": "ami-xxxxxxxxx",
  "instance_type": "t3.xlarge|m5.2xlarge",
  "security_groups": ["sg-xxxxx"],
  "subnet_id": "subnet-xxxxx",
  "tools_to_install": [
    "product_agent",
    "monitoring_tools"
  ],
  "user_data_script": "#!/bin/bash\\n...",
  "tags": {
    "Product": "Product Name",
    "Environment": "lab",
    "ManagedBy": "SamurAI-Dojo"
  }
}
```

### **EKS Deployment Template**

```json
{
  "service_type": "eks",
  "product_name": "Product Name",
  "cluster_name": "product-cluster",
  "kubernetes_version": "1.29",
  "use_fargate": true,
  "helm_chart": "product/chart",
  "namespace": "security",
  "tools_to_install": [
    "product_controller",
    "monitoring"
  ]
}
```

---

## 📊 **Dataset Statistics**

- Total Premium Products: 25+
- Categories: 5
- Average Features per Product: 8-12
- Integrations Supported: 50+
- AWS Deployment Types: 3 (EC2, EKS, ECS)

---

## 🔗 **Next Steps**

1. Create Neo4j Cypher scripts for data import
2. Set up product relationships
3. Configure AWS deployment pipelines
4. Integrate with AI Pipeline for recommendations
5. Test product search and lab deployment

---

**Note:** This dataset will be populated with real premium products and verified AWS configurations.

# 🚀 Neo4j Premium Products Database Setup Guide

## 📋 **Overview**

This guide will help you set up the Neo4j graph database with premium cybersecurity products for the SamurAI Dojo platform.

---

## 🎯 **What You'll Get**

- ✅ Neo4j graph database with 10+ premium products
- ✅ Full product details (features, pricing, ratings)
- ✅ AWS deployment configurations (EC2, EKS)
- ✅ Product relationships and integrations
- ✅ Search and recommendation capabilities
- ✅ Ready for AI Pipeline integration

---

## 🛠️ **Prerequisites**

1. Docker and Docker Compose installed
2. At least 4GB RAM available
3. Port 7474 (HTTP) and 7687 (Bolt) available
4. Python 3.9+ (for testing)

---

## 📦 **Step 1: Deploy Neo4j Database**

### **On EC2 Server:**

```bash
cd /home/ec2-user/The-SamurAI-Dojo/ProductsDataSet

# Start Neo4j container
docker-compose -f docker-compose.neo4j.yml up -d

# Check container status
docker ps | grep neo4j

# Wait for Neo4j to be healthy (30-60 seconds)
docker logs samurai-dojo-neo4j --follow

# You should see: "Started."
```

### **Access Neo4j Browser:**

Open in browser:
```
http://your-ec2-ip:7474
```

**Login credentials:**
- Username: `neo4j`
- Password: `SamurAIDojo2025!`

---

## 📊 **Step 2: Create Database Schema**

### **Option A: Via Neo4j Browser**

1. Open Neo4j Browser: `http://your-ec2-ip:7474`
2. Login with credentials
3. Copy entire content from `neo4j_schema.cypher`
4. Paste in query editor
5. Click ▶️ Run
6. Wait for "Schema created" confirmation

### **Option B: Via cypher-shell (Recommended)**

```bash
# Copy schema file to container
docker cp neo4j_schema.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/

# Execute schema
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/neo4j_schema.cypher

# Verify schema
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  "SHOW CONSTRAINTS; SHOW INDEXES;"
```

---

## 🎨 **Step 3: Import Premium Products Data**

```bash
# Copy products data to container
docker cp premium_products.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/

# Import data (this may take 1-2 minutes)
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/premium_products.cypher

# Verify data import
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  "MATCH (n) RETURN labels(n) AS Type, count(n) AS Count;"
```

**Expected Output:**
```
Type                Count
Product             10
Category            5
UseCase             5
Feature             30+
Integration         7
AWSConfig           10
```

---

## 🧪 **Step 4: Test Database**

### **Quick Test via cypher-shell:**

```bash
# Test 1: List all products
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN p.name, p.vendor, p.rating ORDER BY p.rating DESC;"

# Test 2: Products by category
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  "MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: 'Endpoint Detection & Response'}) 
   RETURN p.name, p.vendor, p.rating;"

# Test 3: Products with AWS deployment
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  "MATCH (p:Product)-[:DEPLOYED_AS]->(a:AWSConfig) 
   RETURN p.name, a.service_type, a.instance_type;"
```

### **Comprehensive Test with Python:**

```bash
# Install Python dependencies
pip install neo4j python-dotenv

# Set environment variables
export NEO4J_URI="bolt://localhost:7687"
export NEO4J_USER="neo4j"
export NEO4J_PASSWORD="SamurAIDojo2025!"

# Run test script
python test_neo4j.py
```

**Expected Test Output:**
```
✅ Neo4j connection successful!

Database Statistics:
  - Product: 10
  - Category: 5
  - Feature: 30+
  - UseCase: 5
  - Integration: 7
  - AWSConfig: 10

Total Relationships: 100+
Constraints: 4
Indexes: 7

All Premium Products:
  📦 CrowdStrike Falcon (CrowdStrike)
     Rating: 4.9/5.0
     Price: $8.99/month
     Deployment: ec2
  ...
```

---

## 🔗 **Step 5: Verify Graph Relationships**

### **Visualize in Neo4j Browser:**

```cypher
// See all products and their relationships
MATCH p=(product:Product)-[*1..2]-(related)
WHERE product.name = "CrowdStrike Falcon"
RETURN p
LIMIT 50
```

### **Key Queries for Verification:**

```cypher
// 1. Products solving ransomware
MATCH (p:Product)-[:SOLVES]->(u:UseCase {name: "Ransomware Protection"})
RETURN p.name, p.vendor, p.rating
ORDER BY p.rating DESC;

// 2. Products with integrations
MATCH (p:Product)-[:INTEGRATES_WITH]->(i:Integration)
RETURN p.name, collect(i.name) AS integrations;

// 3. EDR products with features
MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: "Endpoint Detection & Response"})
OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
RETURN p.name, p.rating, collect(f.name)[..5] AS top_features;

// 4. Products by price range
MATCH (p:Product)
WHERE p.starting_price < 100
RETURN p.name, p.vendor, p.starting_price AS price
ORDER BY price ASC;

// 5. AWS deployment configurations
MATCH (p:Product)-[:DEPLOYED_AS]->(a:AWSConfig)
RETURN p.name, 
       a.service_type AS type,
       a.instance_type AS instance,
       a.min_cpu AS cpu,
       a.min_ram AS ram;
```

---

## 🎯 **Expected Results Summary**

### **Products Database:**
- ✅ 10+ Premium products
- ✅ 5 Categories (EDR, SIEM, Firewall, CSPM, IAM)
- ✅ 5 Use cases (Ransomware, Threat Hunting, Compliance, Zero Trust, Cloud Protection)
- ✅ 30+ Features
- ✅ 7+ Integrations (Slack, Jira, Teams, ServiceNow, AWS, Azure, GCP)
- ✅ 10+ AWS deployment configs

### **Graph Relationships:**
- ✅ Product → Category
- ✅ Product → Feature
- ✅ Product → UseCase
- ✅ Product → Integration
- ✅ Product → AWSConfig

---

## 📊 **Database Statistics**

After successful setup, you should have:

| Node Type | Count | Description |
|-----------|-------|-------------|
| Product | 10 | Premium cybersecurity products |
| Category | 5 | Product categories |
| UseCase | 5 | Security use cases |
| Feature | 30+ | Product features |
| Integration | 7+ | Third-party integrations |
| AWSConfig | 10 | AWS deployment configurations |
| **Total** | **67+** | **Total nodes** |

**Relationships:** 100+ connections between nodes

---

## 🔐 **Security Notes**

1. **Change default password** in production:
   ```bash
   docker exec samurai-dojo-neo4j cypher-shell \
     -u neo4j \
     -p SamurAIDojo2025! \
     "ALTER CURRENT USER SET PASSWORD FROM 'SamurAIDojo2025!' TO 'your-secure-password';"
   ```

2. **Restrict network access** - Only allow connections from:
   - AI Pipeline container
   - Backend container
   - Your development machine

3. **Enable SSL/TLS** for production deployment

---

## 🚀 **Next Steps**

After successful setup:

1. ✅ **Integrate with AI Pipeline**
   - Update AI Pipeline to use Neo4j for product data
   - Configure connection in `.env` file
   - Test product recommendations

2. ✅ **Update Backend**
   - Add Neo4j queries to backend API
   - Create product search endpoint
   - Implement AWS deployment logic

3. ✅ **Test Product Search**
   - Test search functionality
   - Verify AI recommendations
   - Test lab deployment flow

4. ✅ **Add More Products**
   - Add additional premium products
   - Update categories and use cases
   - Expand AWS deployment configs

---

## 🐛 **Troubleshooting**

### **Problem: Container won't start**

```bash
# Check logs
docker logs samurai-dojo-neo4j

# Check port conflicts
netstat -an | grep 7474
netstat -an | grep 7687

# Restart container
docker restart samurai-dojo-neo4j
```

### **Problem: Cannot connect to Neo4j**

```bash
# Test connection
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "RETURN 1;"

# Check network
docker network inspect samurai-network | grep neo4j

# Verify firewall rules
sudo ufw status
```

### **Problem: Import fails**

```bash
# Check if files are copied
docker exec samurai-dojo-neo4j ls -la /var/lib/neo4j/import/

# Try manual import via Browser UI
# Copy content of .cypher files and paste directly

# Check for syntax errors
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  --fail-at-end \
  -f /var/lib/neo4j/import/premium_products.cypher
```

---

## 📞 **Support**

If you encounter issues:
1. Check container logs
2. Verify all prerequisites
3. Review Neo4j documentation
4. Test with simple queries first

---

**Your Neo4j database is now ready for production use!** 🎉

Next: Integrate with AI Pipeline for intelligent product recommendations.

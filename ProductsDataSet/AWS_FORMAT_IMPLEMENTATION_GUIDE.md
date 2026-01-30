# 🚀 AWS Gateway Format Implementation Guide

## 📋 Overview

This guide covers the complete implementation of the AWS Gateway format for the product dataset, including:

1. **Dataset Transformation** - Convert to simplified AWS format
2. **Neo4j Schema Update** - Import simplified product structure
3. **MongoDB Integration** - Track user product selections
4. **Backend Updates** - New routes and services
5. **AI Pipeline Updates** - Smart recommendations
6. **End-to-End Testing** - Verification

---

## 🎯 What Changed

### **Before** (Old Format)
- Complex nested structures
- Installation commands, hardware specs
- VM platform details
- Long technical feature lists
- Attack scenario lists
- Meta blocks

### **After** (AWS Gateway Format)
```json
{
  "product_id": 1,
  "name": "Wazuh",
  "short_description": "Open-source SIEM...",
  "tags": ["siem", "xdr", "open-source"],
  "use_cases": ["Log collection", "Threat detection"],
  "cost_tier": "low",
  "cost_explanation": "Runs on EC2 Ubuntu...",
  "supported_platforms": ["ec2", "eks"],
  "eks_compatibility": {...},
  "ideal_for": ["SMB", "mid-size"],
  "strengths": ["Full-featured at zero cost"],
  "weaknesses": ["Requires tuning"],
  "keyword_triggers": ["siem", "logs", "monitoring"],
  "alternatives": ["ELK Stack", "Splunk"],
  "decision_rationale": "Best for minimal licensing costs",
  "example_outcome": "Centralized security monitoring"
}
```

---

## 📦 Part 1: Dataset Transformation

### **Step 1: Run Transformation**

```bash
cd /home/ec2-user/The-SamurAI-Dojo/ProductsDataSet

# Transform original dataset.json to AWS format
python3 transform_to_aws_format.py
```

**Output**: `dataset_aws_format.json`

### **What It Does**:
- ✅ Removes installation commands and hardware specs
- ✅ Removes VM platform details
- ✅ Simplifies feature lists to strengths/weaknesses
- ✅ Adds AI-useful fields (tags, keyword_triggers, etc.)
- ✅ Determines cost_tier based on licensing
- ✅ Maps platform support (EC2/EKS)
- ✅ Extracts business-relevant use cases

### **Step 2: Review Transformed Data**

```bash
# Check the output
cat dataset_aws_format.json | jq '.products[0]'

# Count products
cat dataset_aws_format.json | jq '.total_products'

# View cost distribution
cat dataset_aws_format.json | jq '[.products[].cost_tier] | group_by(.) | map({tier: .[0], count: length})'
```

---

## 🗄️ Part 2: Neo4j Schema Update

### **Step 1: Convert to Cypher**

```bash
# Generate Neo4j import script
python3 convert_aws_to_cypher.py
```

**Output**: `dataset_aws_format.cypher`

### **Step 2: Import to Neo4j**

**Option A: Automated (Recommended)**
```bash
chmod +x import-aws-format.sh
./import-aws-format.sh
```

**Option B: Manual Steps**
```bash
# Copy file
docker cp dataset_aws_format.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/

# Import
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/dataset_aws_format.cypher
```

### **Step 3: Verify Neo4j Data**

```bash
# Count products
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN count(p);"

# View sample product
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN p LIMIT 1;"

# Cost tier distribution
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN p.cost_tier AS tier, count(*) AS count ORDER BY count DESC;"

# Platform support
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "UNWIND ['ec2', 'eks'] AS platform
   MATCH (p:Product) WHERE platform IN p.supported_platforms
   RETURN platform, count(p) AS count;"
```

**Expected Results**:
- ✅ 34 products imported
- ✅ Cost tiers: low (~20), medium (~8), high (~6)
- ✅ EC2 support: ~34 products
- ✅ EKS support: ~15 products

---

## 💾 Part 3: MongoDB Integration

### **Architecture**

```
MongoDB (user_product_selections)
    ↓
user_id (ObjectId) → references users collection
workspace_id (ObjectId) → references workspaces collection
product_id (INTEGER) → references Neo4j Product node
    ↓
Neo4j Query → Get full product details
    ↓
Return: {selection, product, integrations}
```

### **Schema**

```javascript
{
  _id: ObjectId,
  user_id: ObjectId,          // User who selected
  workspace_id: ObjectId,     // Workspace context
  product_id: 7,              // Neo4j product ID
  use_case: "SIEM monitoring",
  requirements: "Monitor 100 endpoints",
  budget: "medium",
  deployment_status: "selected",
  deployment_details: {
    deployment_id: "i-123...",
    platform: "ec2",
    region: "us-east-1"
  },
  selected_integrations: [
    { product_id: 2, integration_type: "siem", configured: false }
  ],
  metadata: {
    source: "ai-recommendation",
    confidence_score: 0.85
  },
  selected_at: ISODate,
  is_active: true
}
```

### **Model Location**

File: `backend/models/ProductSelection.js`

**Key Methods**:
- `ProductSelection.getWorkspaceSelections(userId, workspaceId)`
- `ProductSelection.getProductIds(userId, workspaceId)`
- `ProductSelection.isProductSelected(userId, workspaceId, productId)`
- `selection.markAsDeployed(deploymentInfo)`
- `selection.addIntegration(productId, type)`

---

## 🔌 Part 4: Backend API Updates

### **New Routes** (`/api/product-selections`)

File: `backend/routes/productSelection.js`

#### **1. Add Product to Workspace**

```bash
POST /api/product-selections
Authorization: Bearer <token>
Content-Type: application/json

{
  "product_id": 7,
  "workspace_id": "user_workspace_id",
  "use_case": "SIEM monitoring",
  "requirements": "Monitor 100 endpoints",
  "budget": "medium"
}

Response:
{
  "success": true,
  "data": {
    "selection": {...},
    "product": {
      "product_id": 7,
      "name": "Wazuh",
      "category": "SIEM",
      "short_description": "...",
      "tags": ["siem", "xdr"],
      "use_cases": [...],
      "cost_tier": "low",
      "strengths": [...],
      "alternatives": [...]
    }
  }
}
```

#### **2. Get Workspace Selections**

```bash
GET /api/product-selections/workspace/:workspace_id
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": {
    "selections": [
      {
        "selection": {...},
        "product": {...}
      }
    ],
    "count": 3
  }
}
```

#### **3. Add Integration**

```bash
PUT /api/product-selections/:selection_id/integrations
Authorization: Bearer <token>

{
  "integration_product_id": 2,
  "integration_type": "siem"
}
```

#### **4. Update Deployment Status**

```bash
PUT /api/product-selections/:selection_id/deployment

{
  "status": "deployed",
  "deployment_id": "i-1234567890",
  "platform": "ec2",
  "region": "us-east-1"
}
```

#### **5. Get Statistics**

```bash
GET /api/product-selections/workspace/:workspace_id/stats

Response:
{
  "total": 5,
  "by_status": {
    "selected": 2,
    "deployed": 3
  },
  "by_budget": {
    "low": 2,
    "medium": 3
  },
  "platforms": {
    "ec2": 4,
    "eks": 1
  }
}
```

### **Updated Products API**

File: `backend/services/neo4jServiceV2.js`

**New Methods**:
- `getProductById(productId)` - Get single product
- `searchProducts(query, filters)` - Search with filters
- `getRecommendedProducts(requirements)` - AI recommendations
- `getProductsByPlatform(platform)` - Filter by EC2/EKS
- `getProductsByCostTier(tier)` - Filter by cost

---

## 🤖 Part 5: AI Pipeline Updates

### **New Service**

File: `Dojo-Ai-Pipline/services/neo4j_client_v2.py`

**Key Method**: `search_products_ai(prompt, requirements)`

**Scoring Algorithm**:
```python
relevance_score = 
  + 3 points: Use case match
  + 2 points: Budget match
  + 2 points: Platform support
  + 2 points: Keyword match
  + 1 point: Ideal customer profile match

Match Quality:
- excellent: score >= 5
- good: score >= 3
- moderate: score >= 2
- low: score < 2
```

**Example Usage**:

```python
requirements = {
    'use_case': 'endpoint protection',
    'budget': 'medium',
    'platform': 'ec2',
    'keywords': ['edr', 'malware'],
    'ideal_for': 'enterprise'
}

products = neo4j_client_v2.search_products_ai(
    prompt="Need endpoint security",
    requirements=requirements
)

# Returns products with relevance_score and recommendation_reason
```

---

## 🧪 Part 6: Testing

### **Test 1: Neo4j Data**

```bash
# Test product retrieval
curl -X GET http://localhost:5000/api/products/PROD001

# Test search
curl -X POST http://localhost:5000/api/products/search \
  -H "Content-Type: application/json" \
  -d '{"query":"siem","limit":5}'

# Test filters
curl -X POST http://localhost:5000/api/products/search \
  -H "Content-Type: application/json" \
  -d '{"query":"security","filters":{"cost_tier":"low","platform":"ec2"}}'
```

### **Test 2: Product Selection**

```bash
# Get auth token first
TOKEN="your_jwt_token"

# Add product to workspace
curl -X POST http://localhost:5000/api/product-selections \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": 7,
    "workspace_id": "workspace_object_id",
    "use_case": "SIEM monitoring",
    "budget": "low"
  }'

# Get workspace selections
curl -X GET http://localhost:5000/api/product-selections/workspace/workspace_object_id \
  -H "Authorization: Bearer $TOKEN"
```

### **Test 3: AI Recommendations**

```bash
curl -X POST http://localhost:6000/api/neo4j/product-search \
  -H "Content-Type: application/json" \
  -H "secret_key: YOUR_SECRET_KEY" \
  -d '{
    "prompt": "Need endpoint protection for 100 devices",
    "budget": "medium",
    "platform": "ec2"
  }'
```

---

## 🔄 Part 7: Deployment

### **Step 1: Pull Latest Code**

```bash
cd /home/ec2-user/The-SamurAI-Dojo
git pull origin main
```

### **Step 2: Install Dependencies**

```bash
# Backend
cd backend
npm install

# AI Pipeline (if needed)
cd ../Dojo-Ai-Pipline
# Already in Docker
```

### **Step 3: Rebuild Docker Images**

```bash
# Rebuild backend
docker-compose -f docker-compose.yml build backend
docker-compose up -d backend

# Rebuild AI Pipeline
docker-compose -f docker-compose.yml build ai-pipeline
docker-compose up -d ai-pipeline
```

### **Step 4: Import Dataset**

```bash
cd ProductsDataSet
chmod +x import-aws-format.sh
./import-aws-format.sh
```

### **Step 5: Restart Services**

```bash
docker restart samurai-dojo-backend
docker restart dojo-ai-pipeline
docker restart samurai-dojo-neo4j

# Check logs
docker logs samurai-dojo-backend --tail 50
docker logs dojo-ai-pipeline --tail 50
```

### **Step 6: Verify**

```bash
# Check backend
curl http://localhost:5000/health

# Check Neo4j
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN count(p);"

# Check MongoDB
docker exec samurai-dojo-mongo mongosh --eval "db.user_product_selections.countDocuments()"
```

---

## 📊 Part 8: Data Flow Example

### **Complete User Journey**

1. **User Opens Product Search**
   ```
   Frontend → Backend API → Neo4j
   GET /api/products/search?query=siem
   ```

2. **AI Recommends Products**
   ```
   Frontend → AI Pipeline → Neo4j
   POST /api/neo4j/product-search
   {
     "prompt": "Need SIEM for 50 servers",
     "budget": "medium"
   }
   Returns: Wazuh (score: 7), ELK Stack (score: 5)
   ```

3. **User Selects Wazuh**
   ```
   Frontend → Backend API → MongoDB + Neo4j
   POST /api/product-selections
   {
     "product_id": 7,
     "workspace_id": "abc123",
     "use_case": "SIEM monitoring"
   }
   
   MongoDB: Creates selection record
   Neo4j: Fetches Wazuh details + integrations
   Returns: {selection, product, integrations}
   ```

4. **User Adds Integration (ELK Stack)**
   ```
   PUT /api/product-selections/:id/integrations
   {
     "integration_product_id": 2,
     "integration_type": "logging"
   }
   
   MongoDB: Updates selection.selected_integrations
   ```

5. **User Deploys**
   ```
   POST /api/labs/deploy
   {
     "product_id": 7,
     "platform": "ec2"
   }
   
   AWS Gateway: Creates EC2 instance
   MongoDB: Updates deployment_status
   ```

6. **User Views Workspace**
   ```
   GET /api/product-selections/workspace/:id
   
   Returns: All selections with product details
   [
     {selection: {...}, product: Wazuh details},
     {selection: {...}, product: ELK Stack details}
   ]
   ```

---

## ✅ Success Criteria

After implementation:

- [x] **Dataset transformed** to AWS format (34 products)
- [x] **Neo4j updated** with simplified schema
- [x] **MongoDB model** created for selections
- [x] **Backend routes** added for CRUD operations
- [x] **AI Pipeline** updated for smart recommendations
- [x] **End-to-end flow** working:
  - Search products ✅
  - Get recommendations ✅
  - Select products ✅
  - Save to MongoDB ✅
  - Deploy via AWS Gateway ✅
  - Track deployment status ✅

---

## 🐛 Troubleshooting

### **Issue: Transformation fails**
```bash
# Check Python version
python3 --version  # Should be 3.7+

# Check JSON validity
python3 -m json.tool dataset.json > /dev/null

# Run with verbose output
python3 -v transform_to_aws_format.py
```

### **Issue: Neo4j import fails**
```bash
# Check Neo4j is running
docker ps | grep neo4j

# Check logs
docker logs samurai-dojo-neo4j --tail 50

# Test connection
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "RETURN 1;"

# Clear and retry
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (n) DETACH DELETE n;"
```

### **Issue: MongoDB not saving**
```bash
# Check MongoDB
docker ps | grep mongo

# Check database
docker exec samurai-dojo-mongo mongosh --eval "show dbs"

# Check collection
docker exec samurai-dojo-mongo mongosh samurai-dojo --eval \
  "db.user_product_selections.find().pretty()"
```

### **Issue: Backend routes not found**
```bash
# Check server.js loaded routes
docker logs samurai-dojo-backend | grep "Product selection routes"

# Restart backend
docker restart samurai-dojo-backend

# Check model exists
docker exec samurai-dojo-backend ls -la /app/models/ProductSelection.js
```

---

## 📚 Additional Resources

- **Neo4j Browser**: `http://your-server-ip:7474`
- **MongoDB Compass**: Connect to `mongodb://your-server-ip:27017`
- **API Documentation**: `/api/docs` (if Swagger enabled)
- **Product Dataset**: `ProductsDataSet/dataset_aws_format.json`

---

**🎉 Your product system is now AWS Gateway compatible with full MongoDB persistence!**

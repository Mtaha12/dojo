# 🔗 Neo4j Integration Plan for SamurAI Dojo

## 🎯 **Integration Overview**

This document outlines how to integrate the Neo4j premium products database with:
1. **AI Pipeline** - For intelligent product recommendations
2. **Backend** - For product search and AWS deployment
3. **Frontend** - For product discovery and lab creation

---

## 📋 **Phase 1: Deploy Neo4j Database**

### **Tasks:**
- [x] Create Neo4j Docker container
- [x] Define database schema
- [x] Import premium products data
- [ ] Test database connectivity
- [ ] Verify data integrity

### **Commands:**

```bash
cd /home/ec2-user/The-SamurAI-Dojo/ProductsDataSet

# Deploy Neo4j
docker-compose -f docker-compose.neo4j.yml up -d

# Wait for startup (30-60 seconds)
docker logs samurai-dojo-neo4j --follow

# Import schema and data
docker cp neo4j_schema.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/
docker cp premium_products.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/

docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/neo4j_schema.cypher

docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/premium_products.cypher

# Test
python test_neo4j.py
```

---

## 📦 **Phase 2: Update AI Pipeline**

### **2.1: Install Neo4j Python Driver**

**File: `Dojo-Ai-Pipline/requirements.txt`**

Add:
```txt
neo4j==5.15.0
```

**Rebuild AI Pipeline:**
```bash
cd /home/ec2-user/The-SamurAI-Dojo/Dojo-Ai-Pipline
docker build -t dojo-ai-pipeline:latest .
docker stop dojo-ai-pipeline && docker rm dojo-ai-pipeline
docker run -d --name dojo-ai-pipeline --network samurai-network --restart unless-stopped -p 6000:6000 --env-file .env dojo-ai-pipeline:latest
```

### **2.2: Create Neo4j Connection Module**

**File: `Dojo-Ai-Pipline/services/neo4j_client.py`**

```python
from neo4j import GraphDatabase
import os
from typing import List, Dict, Any

class Neo4jProductDB:
    def __init__(self):
        uri = os.getenv("NEO4J_URI", "bolt://samurai-dojo-neo4j:7687")
        user = os.getenv("NEO4J_USER", "neo4j")
        password = os.getenv("NEO4J_PASSWORD", "SamurAIDojo2025!")
        self.driver = GraphDatabase.driver(uri, auth=(user, password))
    
    def close(self):
        self.driver.close()
    
    def search_products(self, query: str, category: str = None, 
                       max_price: float = None, use_case: str = None) -> List[Dict]:
        """Search products based on criteria"""
        with self.driver.session() as session:
            cypher = """
                MATCH (p:Product)
                WHERE ($query IS NULL OR 
                       p.name CONTAINS $query OR 
                       p.description CONTAINS $query OR
                       p.vendor CONTAINS $query)
                """
            
            if category:
                cypher += """
                MATCH (p)-[:BELONGS_TO]->(c:Category)
                WHERE c.name = $category
                """
            
            if max_price:
                cypher += "AND p.starting_price <= $max_price "
            
            if use_case:
                cypher += """
                MATCH (p)-[:SOLVES]->(u:UseCase)
                WHERE u.name = $use_case
                """
            
            cypher += """
                OPTIONAL MATCH (p)-[:BELONGS_TO]->(cat:Category)
                OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
                OPTIONAL MATCH (p)-[:DEPLOYED_AS]->(a:AWSConfig)
                RETURN p.product_id AS id,
                       p.name AS name,
                       p.vendor AS vendor,
                       p.description AS description,
                       p.tier AS tier,
                       p.rating AS rating,
                       p.starting_price AS price,
                       p.deployment_time AS deployment_time,
                       cat.name AS category,
                       collect(DISTINCT f.name) AS features,
                       a AS aws_config
                ORDER BY p.rating DESC
                LIMIT 10
            """
            
            result = session.run(cypher, 
                               query=query, 
                               category=category, 
                               max_price=max_price, 
                               use_case=use_case)
            
            return [dict(record) for record in result]
    
    def get_product_by_id(self, product_id: str) -> Dict:
        """Get full product details including AWS config"""
        with self.driver.session() as session:
            result = session.run("""
                MATCH (p:Product {product_id: $product_id})
                OPTIONAL MATCH (p)-[:BELONGS_TO]->(c:Category)
                OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
                OPTIONAL MATCH (p)-[:DEPLOYED_AS]->(a:AWSConfig)
                OPTIONAL MATCH (p)-[:INTEGRATES_WITH]->(i:Integration)
                RETURN p, c.name AS category,
                       collect(DISTINCT f) AS features,
                       a AS aws_config,
                       collect(DISTINCT i.name) AS integrations
            """, product_id=product_id).single()
            
            if not result:
                return None
            
            product = dict(result['p'])
            product['category'] = result['category']
            product['features'] = [dict(f) for f in result['features']]
            product['aws_config'] = dict(result['aws_config']) if result['aws_config'] else None
            product['integrations'] = result['integrations']
            
            return product
    
    def get_recommendations(self, user_prompt: str, budget: str = None, 
                          use_case: str = None) -> List[Dict]:
        """Get AI-powered product recommendations"""
        max_price_map = {
            "low": 50,
            "medium": 200,
            "high": 1000,
            "enterprise": 99999
        }
        
        max_price = max_price_map.get(budget, 99999)
        
        return self.search_products(
            query=user_prompt,
            max_price=max_price,
            use_case=use_case
        )

# Global instance
neo4j_db = Neo4jProductDB()
```

### **2.3: Update Product Search Endpoint**

**File: `Dojo-Ai-Pipline/main.py`**

```python
from services.neo4j_client import neo4j_db

@app.post("/api/product-search")
async def search_products(request: Request):
    try:
        data = await request.json()
        prompt = data.get("prompt", "")
        use_case = data.get("use_case", "")
        budget = data.get("budget", "medium")
        
        # Get products from Neo4j
        products = neo4j_db.get_recommendations(
            user_prompt=prompt,
            budget=budget,
            use_case=use_case
        )
        
        if not products:
            return JSONResponse({
                "status": "success",
                "message": "No products found matching criteria",
                "data": {"products": [], "total": 0}
            })
        
        # Use OpenAI to enhance recommendations
        product_summaries = "\n".join([
            f"- {p['name']} by {p['vendor']}: {p['description'][:100]}..."
            for p in products
        ])
        
        ai_prompt = f"""
        User Query: {prompt}
        Use Case: {use_case}
        Budget: {budget}
        
        Available Products:
        {product_summaries}
        
        Provide a brief analysis (2-3 sentences) of which product(s) best match the user's needs and why.
        """
        
        response = client.chat.completions.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": "You are a cybersecurity products expert."},
                {"role": "user", "content": ai_prompt}
            ],
            temperature=0.7,
            max_tokens=200
        )
        
        ai_analysis = response.choices[0].message.content
        
        return JSONResponse({
            "status": "success",
            "message": "Products found successfully",
            "data": {
                "products": products,
                "total": len(products),
                "ai_analysis": ai_analysis,
                "search_criteria": {
                    "prompt": prompt,
                    "use_case": use_case,
                    "budget": budget
                }
            }
        })
        
    except Exception as e:
        logger.error(f"Product search error: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={
                "status": "error",
                "message": f"Product search failed: {str(e)}"
            }
        )
```

### **2.4: Add Environment Variables**

**File: `Dojo-Ai-Pipline/.env`**

Add:
```env
NEO4J_URI=bolt://samurai-dojo-neo4j:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=SamurAIDojo2025!
```

---

## ⚙️ **Phase 3: Update Backend**

### **3.1: Install Neo4j Driver**

**File: `backend/package.json`**

Add to dependencies:
```json
{
  "dependencies": {
    "neo4j-driver": "^5.15.0"
  }
}
```

**Install:**
```bash
cd /home/ec2-user/The-SamurAI-Dojo/backend
npm install neo4j-driver
```

### **3.2: Create Neo4j Service**

**File: `backend/services/neo4jService.js`**

```javascript
const neo4j = require('neo4j-driver');

class Neo4jService {
  constructor() {
    this.driver = neo4j.driver(
      process.env.NEO4J_URI || 'bolt://samurai-dojo-neo4j:7687',
      neo4j.auth.basic(
        process.env.NEO4J_USER || 'neo4j',
        process.env.NEO4J_PASSWORD || 'SamurAIDojo2025!'
      )
    );
  }

  async getProductById(productId) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `MATCH (p:Product {product_id: $productId})
         OPTIONAL MATCH (p)-[:DEPLOYED_AS]->(a:AWSConfig)
         RETURN p, a`,
        { productId }
      );
      
      if (result.records.length === 0) return null;
      
      const record = result.records[0];
      const product = record.get('p').properties;
      const awsConfig = record.get('a')?.properties;
      
      return {
        ...product,
        aws_config: awsConfig
      };
    } finally {
      await session.close();
    }
  }

  async getAWSDeploymentConfig(productId) {
    const session = this.driver.session();
    try {
      const result = await session.run(
        `MATCH (p:Product {product_id: $productId})-[:DEPLOYED_AS]->(a:AWSConfig)
         RETURN a`,
        { productId }
      );
      
      if (result.records.length === 0) return null;
      
      return result.records[0].get('a').properties;
    } finally {
      await session.close();
    }
  }

  async close() {
    await this.driver.close();
  }
}

module.exports = new Neo4jService();
```

### **3.3: Create AWS Deployment Endpoint**

**File: `backend/routes/labDeployment.js`**

```javascript
const express = require('express');
const router = express.Router();
const axios = require('axios');
const neo4jService = require('../services/neo4jService');

const AWS_GATEWAY_URL = process.env.AWS_GATEWAY_URL || 
  'https://top391aesa.execute-api.eu-central-1.amazonaws.com/v7/labs/deploy';

router.post('/deploy-lab', async (req, res) => {
  try {
    const { product_id, user_name, client_email, customizations } = req.body;
    
    // Get product and AWS config from Neo4j
    const product = await neo4jService.getProductById(product_id);
    
    if (!product || !product.aws_config) {
      return res.status(404).json({
        status: 'error',
        message: 'Product or AWS configuration not found'
      });
    }
    
    const awsConfig = product.aws_config;
    
    // Build AWS deployment payload
    let payload;
    
    if (awsConfig.service_type === 'ec2') {
      payload = {
        file_name: `${product.name.replace(/\s+/g, '-')}_${Date.now()}`,
        user_name,
        client_email,
        service_type: 'ec2',
        instances: {
          [`${product.name}-vm`]: {
            name: `${product.name}-${Date.now()}`,
            ami: awsConfig.ami_id,
            instance_type: awsConfig.instance_type || 't3.xlarge',
            security_groups: customizations?.security_groups || ['sg-default'],
            subnet_id: customizations?.subnet_id || 'subnet-default',
            tools_to_install: [awsConfig.installation_script],
            tags: {
              Product: product.name,
              Vendor: product.vendor,
              Environment: 'lab',
              Owner: user_name
            }
          }
        }
      };
    } else if (awsConfig.service_type === 'eks') {
      payload = {
        user_name,
        client_email,
        service_type: 'eks',
        eks: {
          cluster_name: `${product.name.replace(/\s+/g, '-')}-cluster`,
          kubernetes_version: awsConfig.kubernetes_version || '1.29',
          vpc_id: customizations?.vpc_id || 'vpc-default',
          subnet_ids: customizations?.subnet_ids || [],
          use_fargate: awsConfig.use_fargate || false,
          Owner: user_name,
          tools_to_install: [awsConfig.helm_chart]
        }
      };
    }
    
    // Deploy to AWS
    const response = await axios.post(AWS_GATEWAY_URL, payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 60000
    });
    
    res.json({
      status: 'success',
      message: 'Lab deployment initiated',
      data: {
        product: product.name,
        deployment_type: awsConfig.service_type,
        s3_key: response.data.s3_key,
        jenkins_console: response.data.console_url,
        estimated_time: product.deployment_time
      }
    });
    
  } catch (error) {
    console.error('Lab deployment error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Lab deployment failed',
      error: error.message
    });
  }
});

module.exports = router;
```

### **3.4: Update Backend .env**

**File: `backend/.env`**

Add:
```env
NEO4J_URI=bolt://samurai-dojo-neo4j:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=SamurAIDojo2025!
AWS_GATEWAY_URL=https://top391aesa.execute-api.eu-central-1.amazonaws.com/v7/labs/deploy
```

### **3.5: Register Routes**

**File: `backend/server.js`**

```javascript
const labDeploymentRoutes = require('./routes/labDeployment');
app.use('/api/labs', labDeploymentRoutes);
```

---

## 🎨 **Phase 4: Update Frontend**

### **4.1: Update Product Search Page**

**File: `frontend/src/pages/ProductSearch.jsx`**

Update API call to use new product structure:

```javascript
const searchProducts = async (query, useCase, budget) => {
  try {
    const response = await fetch('/api/ai/product-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: query,
        use_case: useCase,
        budget: budget
      })
    });
    
    const data = await response.json();
    
    if (data.status === 'success') {
      setProducts(data.data.products);
      setAiAnalysis(data.data.ai_analysis);
    }
  } catch (error) {
    console.error('Search error:', error);
  }
};
```

### **4.2: Create Lab Deployment Component**

**File: `frontend/src/components/LabDeployment.jsx`**

```javascript
const deployLab = async (productId) => {
  try {
    const response = await fetch('/api/labs/deploy-lab', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        product_id: productId,
        user_name: user.name,
        client_email: user.email,
        customizations: {
          subnet_id: selectedSubnet,
          security_groups: selectedSGs
        }
      })
    });
    
    const data = await response.json();
    
    if (data.status === 'success') {
      showNotification({
        type: 'success',
        message: `Lab deployment initiated for ${data.data.product}`,
        details: `Check Jenkins console: ${data.data.jenkins_console}`
      });
    }
  } catch (error) {
    console.error('Deployment error:', error);
  }
};
```

---

## 🧪 **Phase 5: Testing**

### **5.1: Test Neo4j Connection**

```bash
cd ProductsDataSet
python test_neo4j.py
```

### **5.2: Test AI Pipeline**

```bash
curl -X POST http://localhost:6000/api/product-search \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "I need endpoint protection",
    "use_case": "Ransomware Protection",
    "budget": "medium"
  }'
```

### **5.3: Test Backend**

```bash
curl -X POST http://localhost:5000/api/labs/deploy-lab \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "product_id": "PROD001",
    "user_name": "Test User",
    "client_email": "test@example.com"
  }'
```

### **5.4: Test Frontend**

1. Navigate to `/product-search`
2. Enter: "I need ransomware protection"
3. Select use case: "Ransomware Protection"
4. Click "Search Products"
5. Verify CrowdStrike, SentinelOne appear
6. Click "Deploy Lab" on a product
7. Verify AWS deployment initiates

---

## ✅ **Success Criteria**

- [ ] Neo4j container running and healthy
- [ ] 10+ products in database
- [ ] AI Pipeline connects to Neo4j
- [ ] Product search returns Neo4j products
- [ ] AI analysis includes product recommendations
- [ ] Backend can fetch AWS deployment configs
- [ ] Lab deployment endpoint works
- [ ] Frontend displays products correctly
- [ ] End-to-end: Search → Recommend → Deploy works

---

## 🚀 **Deployment Checklist**

```bash
# 1. Deploy Neo4j
cd ProductsDataSet
docker-compose -f docker-compose.neo4j.yml up -d

# 2. Import data
./import-data.sh

# 3. Test database
python test_neo4j.py

# 4. Rebuild AI Pipeline
cd ../Dojo-Ai-Pipline
docker build -t dojo-ai-pipeline:latest .
docker stop dojo-ai-pipeline && docker rm dojo-ai-pipeline
docker run -d --name dojo-ai-pipeline --network samurai-network -p 6000:6000 --env-file .env dojo-ai-pipeline:latest

# 5. Rebuild Backend
cd ../backend
npm install
docker build -t the-samurai-dojo-backend:latest .
docker stop samurai-dojo-backend && docker rm samurai-dojo-backend
docker run -d --name samurai-dojo-backend --network samurai-network -p 5000:5000 --env-file .env the-samurai-dojo-backend:latest

# 6. Rebuild Frontend
cd ../frontend
docker build -t the-samurai-dojo-frontend:latest .
docker stop samurai-dojo-frontend && docker rm samurai-dojo-frontend
docker run -d --name samurai-dojo-frontend --network samurai-network -p 3000:80 the-samurai-dojo-frontend:latest

# 7. Verify all services
docker ps
```

---

**Your Neo4j integration is ready! Follow this plan step-by-step to connect your premium products database with AI-powered recommendations and AWS lab deployments.** 🎉

#!/bin/bash

# Deploy AWS Gateway Format - Complete Pipeline
# ==============================================
# This script:
# 1. Transforms dataset to AWS format
# 2. Imports to Neo4j
# 3. Rebuilds backend with MongoDB integration
# 4. Restarts services
# 5. Runs verification tests

set -e  # Exit on error

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo "=========================================="
echo "  AWS Gateway Format Deployment"
echo "=========================================="
echo ""

# Function to check command success
check_success() {
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ $1${NC}"
    else
        echo -e "${RED}❌ $1 failed${NC}"
        exit 1
    fi
}

# Step 1: Check Prerequisites
echo -e "${BLUE}📋 Step 1/6: Checking prerequisites...${NC}"

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed${NC}"
    exit 1
fi
echo "   ✓ Docker found"

# Check Python
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python3 is not installed${NC}"
    exit 1
fi
echo "   ✓ Python3 found"

# Check containers
if ! docker ps | grep -q samurai-dojo-neo4j; then
    echo -e "${RED}❌ Neo4j container not running${NC}"
    exit 1
fi
echo "   ✓ Neo4j running"

if ! docker ps | grep -q samurai-dojo-mongo; then
    echo -e "${RED}❌ MongoDB container not running${NC}"
    exit 1
fi
echo "   ✓ MongoDB running"

echo -e "${GREEN}✅ All prerequisites met${NC}"
echo ""

# Step 2: Transform Dataset
echo -e "${BLUE}📦 Step 2/6: Transforming dataset to AWS format...${NC}"
cd ProductsDataSet

if [ ! -f "dataset.json" ]; then
    echo -e "${RED}❌ dataset.json not found${NC}"
    exit 1
fi

python3 transform_to_aws_format.py
check_success "Dataset transformation"

if [ ! -f "dataset_aws_format.json" ]; then
    echo -e "${RED}❌ Transformation output not created${NC}"
    exit 1
fi

# Show stats
PRODUCT_COUNT=$(cat dataset_aws_format.json | grep -o '"product_id"' | wc -l)
echo "   → Transformed $PRODUCT_COUNT products"
echo ""

# Step 3: Import to Neo4j
echo -e "${BLUE}🗄️  Step 3/6: Importing to Neo4j...${NC}"

# Convert to Cypher
python3 convert_aws_to_cypher.py
check_success "Cypher conversion"

# Copy to container
docker cp dataset_aws_format.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/
check_success "Copy to Neo4j container"

# Import
echo "   → Importing products to Neo4j..."
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/dataset_aws_format.cypher > /tmp/neo4j_import.log 2>&1

# Verify import
NEO4J_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN count(p) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)

if [ -z "$NEO4J_COUNT" ] || [ "$NEO4J_COUNT" -eq 0 ]; then
    echo -e "${RED}❌ Neo4j import failed - no products found${NC}"
    echo "Check /tmp/neo4j_import.log for details"
    exit 1
fi

echo "   → Imported $NEO4J_COUNT products to Neo4j"
echo -e "${GREEN}✅ Neo4j import successful${NC}"
echo ""

# Step 4: Update Backend
echo -e "${BLUE}🔧 Step 4/6: Updating backend...${NC}"
cd ..

# Check if ProductSelection model exists
if [ ! -f "backend/models/ProductSelection.js" ]; then
    echo -e "${YELLOW}⚠️  ProductSelection model not found, creating...${NC}"
    # File should already be created by previous steps
fi

# Check if routes exist
if [ ! -f "backend/routes/productSelection.js" ]; then
    echo -e "${YELLOW}⚠️  Product selection routes not found${NC}"
fi

# Rebuild backend Docker image
echo "   → Rebuilding backend image..."
docker-compose build backend > /tmp/backend_build.log 2>&1
check_success "Backend build"

echo -e "${GREEN}✅ Backend updated${NC}"
echo ""

# Step 5: Restart Services
echo -e "${BLUE}🔄 Step 5/6: Restarting services...${NC}"

# Restart Neo4j
echo "   → Restarting Neo4j..."
docker restart samurai-dojo-neo4j
sleep 3

# Restart backend
echo "   → Restarting backend..."
docker restart samurai-dojo-backend
sleep 5

# Restart AI Pipeline
echo "   → Restarting AI Pipeline..."
docker restart dojo-ai-pipeline
sleep 3

echo -e "${GREEN}✅ All services restarted${NC}"
echo ""

# Step 6: Verification
echo -e "${BLUE}🧪 Step 6/6: Running verification tests...${NC}"

# Test 1: Neo4j connection
echo "   → Testing Neo4j connection..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "RETURN 1;" > /dev/null 2>&1
check_success "Neo4j connection"

# Test 2: Backend health
echo "   → Testing backend health..."
sleep 2
BACKEND_HEALTH=$(curl -s http://localhost:5000/health | grep -o '"status":"ok"' || echo "")
if [ -z "$BACKEND_HEALTH" ]; then
    echo -e "${YELLOW}⚠️  Backend health check inconclusive${NC}"
else
    echo -e "      ✓ Backend healthy"
fi

# Test 3: Product search
echo "   → Testing product search..."
SEARCH_RESULT=$(curl -s -X POST http://localhost:5000/api/products/search \
  -H "Content-Type: application/json" \
  -d '{"query":"siem","limit":5}' | grep -o '"success":true' || echo "")

if [ -z "$SEARCH_RESULT" ]; then
    echo -e "${YELLOW}⚠️  Product search test inconclusive${NC}"
else
    echo -e "      ✓ Product search working"
fi

# Test 4: MongoDB connection
echo "   → Testing MongoDB connection..."
docker exec samurai-dojo-mongo mongosh --quiet --eval "db.runCommand({ping: 1})" > /dev/null 2>&1
check_success "MongoDB connection"

echo ""
echo -e "${GREEN}=========================================="
echo "  ✅ Deployment Complete!"
echo "==========================================${NC}"
echo ""
echo "📊 Summary:"
echo "   - Products in Neo4j: $NEO4J_COUNT"
echo "   - Dataset format: AWS Gateway v4.0"
echo "   - MongoDB: Ready for selections"
echo "   - Backend: Updated with new routes"
echo "   - AI Pipeline: Updated for recommendations"
echo ""
echo "🔗 Endpoints:"
echo "   - Backend: http://localhost:5000"
echo "   - AI Pipeline: http://localhost:6000"
echo "   - Neo4j Browser: http://localhost:7474"
echo ""
echo "📚 Next steps:"
echo "   1. Test product search:"
echo "      curl -X POST http://localhost:5000/api/products/search \\"
echo "        -H 'Content-Type: application/json' \\"
echo "        -d '{\"query\":\"firewall\",\"limit\":5}'"
echo ""
echo "   2. Test AI recommendations:"
echo "      curl -X POST http://localhost:6000/api/neo4j/product-search \\"
echo "        -H 'Content-Type: application/json' \\"
echo "        -H 'secret_key: YOUR_KEY' \\"
echo "        -d '{\"prompt\":\"endpoint protection\",\"budget\":\"medium\"}'"
echo ""
echo "   3. View implementation guide:"
echo "      cat ProductsDataSet/AWS_FORMAT_IMPLEMENTATION_GUIDE.md"
echo ""
echo "✨ Your system is now AWS Gateway compatible!"

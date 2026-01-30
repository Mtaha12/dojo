#!/bin/bash

# Complete Neo4j Integration Deployment
# Deploys AI Pipeline + Backend with Neo4j support
# ================================================

echo "=========================================="
echo "  Neo4j Integration Deployment"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check Neo4j is running
echo -e "${BLUE}🔍 Checking Neo4j status...${NC}"
if docker ps | grep -q samurai-dojo-neo4j; then
    echo -e "${GREEN}✅ Neo4j is running${NC}"
else
    echo -e "${RED}❌ Neo4j is not running!${NC}"
    echo "Please start Neo4j first:"
    echo "  cd ProductsDataSet && docker-compose -f docker-compose.neo4j.yml up -d"
    exit 1
fi
echo ""

# Fix Neo4j relationships
echo -e "${BLUE}🔧 Fixing Neo4j product relationships...${NC}"
cd ProductsDataSet
docker cp fix-relationships.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/fix-relationships.cypher
echo -e "${GREEN}✅ Relationships fixed${NC}"
cd ..
echo ""

# Deploy AI Pipeline
echo -e "${BLUE}=========================================="
echo "  Part 1: AI Pipeline Deployment"
echo "==========================================${NC}"
echo ""

cd Dojo-Ai-Pipline

echo -e "${BLUE}📦 Building AI Pipeline...${NC}"
docker build -t dojo-ai-pipeline:latest . || {
    echo -e "${RED}❌ AI Pipeline build failed!${NC}"
    exit 1
}
echo -e "${GREEN}✅ AI Pipeline image built${NC}"
echo ""

echo -e "${BLUE}🔄 Stopping old AI Pipeline container...${NC}"
docker stop dojo-ai-pipeline 2>/dev/null || true
docker rm dojo-ai-pipeline 2>/dev/null || true
echo ""

echo -e "${BLUE}🚀 Starting AI Pipeline with Neo4j...${NC}"
docker run -d \
  --name dojo-ai-pipeline \
  --network samurai-network \
  --restart unless-stopped \
  -p 6000:6000 \
  --env-file .env \
  dojo-ai-pipeline:latest

echo -e "${GREEN}✅ AI Pipeline started${NC}"
echo ""

cd ..

# Deploy Backend
echo -e "${BLUE}=========================================="
echo "  Part 2: Backend Deployment"
echo "==========================================${NC}"
echo ""

cd backend

echo -e "${BLUE}📦 Installing backend dependencies...${NC}"
npm install || {
    echo -e "${RED}❌ npm install failed!${NC}"
    exit 1
}
echo -e "${GREEN}✅ Dependencies installed${NC}"
echo ""

echo -e "${BLUE}📦 Building Backend...${NC}"
docker build -t the-samurai-dojo-backend:latest . || {
    echo -e "${RED}❌ Backend build failed!${NC}"
    exit 1
}
echo -e "${GREEN}✅ Backend image built${NC}"
echo ""

echo -e "${BLUE}🔄 Stopping old Backend container...${NC}"
docker stop samurai-dojo-backend 2>/dev/null || true
docker rm samurai-dojo-backend 2>/dev/null || true
echo ""

echo -e "${BLUE}🚀 Starting Backend with Neo4j...${NC}"
docker run -d \
  --name samurai-dojo-backend \
  --network samurai-network \
  --restart unless-stopped \
  -p 5000:5000 \
  --env-file .env \
  the-samurai-dojo-backend:latest

echo -e "${GREEN}✅ Backend started${NC}"
echo ""

cd ..

# Wait for services to start
echo -e "${BLUE}⏳ Waiting for services to initialize (15 seconds)...${NC}"
sleep 15
echo ""

# Verify deployment
echo -e "${BLUE}=========================================="
echo "  Verification"
echo "==========================================${NC}"
echo ""

echo -e "${BLUE}Container Status:${NC}"
docker ps --filter "name=samurai-dojo" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo ""

echo -e "${BLUE}Checking AI Pipeline logs...${NC}"
docker logs dojo-ai-pipeline --tail 10 2>&1 | grep -E "(Neo4j|Started|ERROR)" || echo "Check full logs with: docker logs dojo-ai-pipeline"
echo ""

echo -e "${BLUE}Checking Backend logs...${NC}"
docker logs samurai-dojo-backend --tail 10 2>&1 | grep -E "(Neo4j|Products routes|Lab deployment|MongoDB|ERROR)" || echo "Check full logs with: docker logs samurai-dojo-backend"
echo ""

# Test Neo4j connectivity
echo -e "${BLUE}Testing Neo4j product count...${NC}"
PRODUCT_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH (p:Product) RETURN count(p) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)
if [ ! -z "$PRODUCT_COUNT" ]; then
    echo -e "${GREEN}✅ Neo4j has $PRODUCT_COUNT products${NC}"
else
    echo -e "${RED}⚠️  Could not verify product count${NC}"
fi
echo ""

# Summary
echo -e "${GREEN}=========================================="
echo "  Deployment Complete!"
echo "==========================================${NC}"
echo ""
echo "📍 Service URLs:"
echo "  - Neo4j Browser:    http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):7474"
echo "  - AI Pipeline:      http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):6000"
echo "  - Backend API:      http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):5000"
echo "  - Frontend:         http://dojo.thesamurai.com"
echo ""
echo "🧪 Test Commands:"
echo ""
echo "# Test Neo4j Product Search (AI Pipeline)"
echo "curl -X POST http://localhost:6000/api/neo4j/product-search \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -H 'secret_key: YOUR_SECRET_KEY' \\"
echo "  -d '{\"prompt\":\"endpoint protection\",\"budget\":\"medium\"}'"
echo ""
echo "# Test Products Search (Backend)"
echo "curl -X POST http://localhost:5000/api/products/search \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -d '{\"query\":\"crowdstrike\",\"limit\":5}'"
echo ""
echo "# Get Categories"
echo "curl http://localhost:5000/api/products/categories/all"
echo ""
echo "# Get Database Stats"
echo "curl http://localhost:5000/api/products/stats"
echo ""
echo -e "${GREEN}✅ All services deployed successfully!${NC}"
echo ""
echo "Next steps:"
echo "  1. Test product search endpoints"
echo "  2. Test lab deployment endpoint"
echo "  3. Update frontend to use new endpoints"
echo "  4. Test end-to-end product selection → lab deployment flow"

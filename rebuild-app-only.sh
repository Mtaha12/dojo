#!/bin/bash

# Rebuild ONLY Frontend & Backend (Keep Neo4j Running)
# =====================================================
# Use this for regular deployments when Neo4j is already running

set -e  # Exit on error

echo "🔧 Rebuilding Frontend & Backend (Neo4j untouched)"
echo "=================================================="
echo ""

cd /home/ec2-user/The-SamurAI-Dojo

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check if Neo4j is running
echo -e "${BLUE}🔍 Checking Neo4j status...${NC}"
if docker ps | grep -q samurai-dojo-neo4j; then
  echo -e "${GREEN}✅ Neo4j is running - will keep it running${NC}"
else
  echo -e "${RED}❌ Neo4j is not running!${NC}"
  echo "Please start Neo4j first with: ./start-neo4j.sh"
  echo "Or run: ./restore-production.sh for complete setup"
  exit 1
fi
echo ""

# Detect network name
if docker network inspect samurai-network >/dev/null 2>&1; then
  NETWORK_NAME="samurai-network"
elif docker network inspect samurai-dojo-network >/dev/null 2>&1; then
  NETWORK_NAME="samurai-dojo-network"
else
  echo -e "${RED}❌ No Docker network found!${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Using network: $NETWORK_NAME${NC}"
echo ""

# Stop and remove frontend & backend ONLY
echo -e "${BLUE}🛑 Stopping frontend & backend...${NC}"
docker stop samurai-dojo-frontend samurai-dojo-backend 2>/dev/null || true
docker rm samurai-dojo-frontend samurai-dojo-backend 2>/dev/null || true
echo -e "${GREEN}✅ Stopped${NC}"
echo ""

# Rebuild Frontend
echo -e "${BLUE}🏗️  Rebuilding frontend...${NC}"
docker build --no-cache -t the-samurai-dojo-frontend:latest ./frontend || {
  echo -e "${RED}❌ Frontend build failed!${NC}"
  exit 1
}
echo -e "${GREEN}✅ Frontend built${NC}"
echo ""

# Rebuild Backend
echo -e "${BLUE}🏗️  Rebuilding backend...${NC}"
docker build --no-cache -t samurai-dojo-backend ./backend || {
  echo -e "${RED}❌ Backend build failed!${NC}"
  exit 1
}
echo -e "${GREEN}✅ Backend built${NC}"
echo ""

# Start Frontend
echo -e "${BLUE}🚀 Starting frontend...${NC}"
docker run -d \
  --name samurai-dojo-frontend \
  --network $NETWORK_NAME \
  --restart unless-stopped \
  -p 3000:80 \
  the-samurai-dojo-frontend:latest

echo -e "${GREEN}✅ Frontend started${NC}"
echo ""

# Start Backend
echo -e "${BLUE}🚀 Starting backend...${NC}"
docker run -d \
  --name samurai-dojo-backend \
  --network $NETWORK_NAME \
  --restart unless-stopped \
  -p 5000:5000 \
  --env-file backend/.env \
  samurai-dojo-backend

echo -e "${GREEN}✅ Backend started${NC}"
echo ""

# Wait for backend to connect to Neo4j
echo -e "${BLUE}⏳ Waiting for backend to connect to Neo4j (15 seconds)...${NC}"
sleep 15
echo ""

# Check status
echo -e "${GREEN}================================================"
echo "  Rebuild Complete!"
echo "================================================${NC}"
echo ""

echo -e "${BLUE}📊 Container Status:${NC}"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "NAME|neo4j|backend|frontend"
echo ""

echo -e "${BLUE}🔍 Backend Neo4j Connection:${NC}"
docker logs samurai-dojo-backend --tail 30 | grep -E "Neo4j|MongoDB|Server running|connection" || echo "Check full logs: docker logs samurai-dojo-backend"
echo ""

echo -e "${GREEN}✅ Done!${NC}"
echo ""
echo "🔗 Test: https://dojo.thesamurai.com"
echo ""
echo "📋 If Neo4j connection fails, restart backend:"
echo "   docker restart samurai-dojo-backend"
echo ""

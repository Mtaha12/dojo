#!/bin/bash

# Complete Production Restoration Script
# Restores Neo4j with existing data + Rebuilds all containers
# ==========================================================

set -e  # Exit on error

echo "🔧 Restoring SamurAI Dojo Production Environment"
echo "================================================"
echo ""

cd /home/ec2-user/The-SamurAI-Dojo

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check if network exists, create if not
echo -e "${BLUE}🔍 Checking Docker network...${NC}"
if ! docker network inspect samurai-network >/dev/null 2>&1; then
  if ! docker network inspect samurai-dojo-network >/dev/null 2>&1; then
    echo -e "${YELLOW}Creating samurai-dojo-network...${NC}"
    docker network create samurai-dojo-network
  fi
  NETWORK_NAME="samurai-dojo-network"
else
  NETWORK_NAME="samurai-network"
fi
echo -e "${GREEN}✅ Using network: $NETWORK_NAME${NC}"
echo ""

# Verify Neo4j volumes exist
echo -e "${BLUE}🔍 Checking Neo4j data volumes...${NC}"
if docker volume inspect samurai-dojo-neo4j-data >/dev/null 2>&1; then
  echo -e "${GREEN}✅ Neo4j data volume found - YOUR DATA IS SAFE${NC}"
  VOLUME_SIZE=$(docker volume inspect samurai-dojo-neo4j-data --format '{{.Mountpoint}}' | xargs du -sh 2>/dev/null | cut -f1 || echo "unknown")
  echo -e "${GREEN}   Volume size: $VOLUME_SIZE${NC}"
else
  echo -e "${RED}⚠️  WARNING: Neo4j data volume not found!${NC}"
  echo "   This is a fresh installation - no existing data"
  read -p "Continue? (y/n) " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    exit 1
  fi
fi
echo ""

# Stop all containers
echo -e "${BLUE}🛑 Stopping all containers...${NC}"
docker stop samurai-dojo-neo4j samurai-dojo-backend samurai-dojo-frontend 2>/dev/null || true
docker rm samurai-dojo-neo4j samurai-dojo-backend samurai-dojo-frontend 2>/dev/null || true
echo -e "${GREEN}✅ Containers stopped${NC}"
echo ""

# Start Neo4j FIRST with existing data
echo -e "${BLUE}🚀 Starting Neo4j with existing data...${NC}"
docker run -d \
  --name samurai-dojo-neo4j \
  --network $NETWORK_NAME \
  --restart unless-stopped \
  -p 7474:7474 \
  -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/SamurAIDojo2025! \
  -e NEO4J_PLUGINS='["apoc"]' \
  -e NEO4J_dbms_security_procedures_unrestricted=apoc.* \
  -e NEO4J_dbms_security_procedures_allowlist=apoc.* \
  -e NEO4J_dbms_memory_heap_initial__size=512m \
  -e NEO4J_dbms_memory_heap_max__size=2G \
  -e NEO4J_dbms_memory_pagecache_size=1G \
  -v samurai-dojo-neo4j-data:/data \
  -v samurai-dojo-neo4j-logs:/logs \
  -v samurai-dojo-neo4j-import:/var/lib/neo4j/import \
  -v samurai-dojo-neo4j-plugins:/plugins \
  neo4j:5.15-community

echo -e "${GREEN}✅ Neo4j container started${NC}"
echo ""

# Wait for Neo4j to be ready
echo -e "${BLUE}⏳ Waiting for Neo4j to be ready (60 seconds)...${NC}"
sleep 60

# Verify Neo4j is working
echo -e "${BLUE}🔍 Verifying Neo4j database...${NC}"
PRODUCT_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH (p:Product) RETURN count(p) AS count;" 2>/dev/null | grep -oP '\d+' | tail -1 || echo "0")
if [ "$PRODUCT_COUNT" -gt "0" ]; then
  echo -e "${GREEN}✅ Neo4j database verified - $PRODUCT_COUNT products found!${NC}"
else
  echo -e "${YELLOW}⚠️  Warning: No products found in database (might need to re-import)${NC}"
fi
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

# Wait for services
echo -e "${BLUE}⏳ Waiting for services to initialize (20 seconds)...${NC}"
sleep 20
echo ""

# Verification
echo -e "${GREEN}================================================"
echo "  Production Environment Restored!"
echo "================================================${NC}"
echo ""

echo -e "${BLUE}📊 Container Status:${NC}"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "NAME|neo4j|backend|frontend"
echo ""

echo -e "${BLUE}🔍 Neo4j Status:${NC}"
docker logs samurai-dojo-neo4j --tail 3 | grep -E "Started|Bolt|Remote" || echo "Check logs: docker logs samurai-dojo-neo4j"
echo ""

echo -e "${BLUE}🔍 Backend Status:${NC}"
docker logs samurai-dojo-backend --tail 20 | grep -E "MongoDB|Neo4j|Server running" || echo "Check logs: docker logs samurai-dojo-backend"
echo ""

echo -e "${BLUE}🌐 Testing HTTPS...${NC}"
curl -s -I https://dojo.thesamurai.com | head -5
echo ""

echo -e "${GREEN}✅ Restoration Complete!${NC}"
echo ""
echo "🔗 Access Points:"
echo "   - Frontend:     https://dojo.thesamurai.com"
echo "   - Backend API:  https://dojo.thesamurai.com/api"
echo "   - Neo4j:        http://YOUR_SERVER_IP:7474"
echo "                   Username: neo4j"
echo "                   Password: SamurAIDojo2025!"
echo ""
echo "📋 Useful Commands:"
echo "   docker ps                              # Check all containers"
echo "   docker logs samurai-dojo-backend       # Backend logs"
echo "   docker logs samurai-dojo-neo4j         # Neo4j logs"
echo "   docker exec -it samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025!  # Access Neo4j shell"
echo ""

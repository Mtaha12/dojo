#!/bin/bash

# Start Neo4j ONLY (One-Time Setup)
# ==================================
# Use this to start Neo4j with existing data
# Only needed once, then use rebuild-app-only.sh

set -e  # Exit on error

echo "🚀 Starting Neo4j Database"
echo "=========================="
echo ""

cd /home/ec2-user/The-SamurAI-Dojo

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check if network exists
echo -e "${BLUE}🔍 Checking Docker network...${NC}"
if docker network inspect samurai-network >/dev/null 2>&1; then
  NETWORK_NAME="samurai-network"
elif docker network inspect samurai-dojo-network >/dev/null 2>&1; then
  NETWORK_NAME="samurai-dojo-network"
else
  echo -e "${YELLOW}Creating samurai-dojo-network...${NC}"
  docker network create samurai-dojo-network
  NETWORK_NAME="samurai-dojo-network"
fi
echo -e "${GREEN}✅ Using network: $NETWORK_NAME${NC}"
echo ""

# Check if Neo4j data volume exists
echo -e "${BLUE}🔍 Checking Neo4j data volumes...${NC}"
if docker volume inspect samurai-dojo-neo4j-data >/dev/null 2>&1; then
  echo -e "${GREEN}✅ Neo4j data volume found - YOUR DATA IS SAFE${NC}"
  VOLUME_SIZE=$(docker volume inspect samurai-dojo-neo4j-data --format '{{.Mountpoint}}' | xargs du -sh 2>/dev/null | cut -f1 || echo "unknown")
  echo -e "${GREEN}   Volume size: $VOLUME_SIZE${NC}"
else
  echo -e "${YELLOW}⚠️  Neo4j data volume not found - creating new volumes${NC}"
  docker volume create samurai-dojo-neo4j-data
  docker volume create samurai-dojo-neo4j-logs
  docker volume create samurai-dojo-neo4j-plugins
  docker volume create samurai-dojo-neo4j-import
  echo -e "${YELLOW}   This is a fresh installation - you'll need to import products${NC}"
fi
echo ""

# Stop and remove existing Neo4j container
echo -e "${BLUE}🛑 Removing old Neo4j container...${NC}"
docker stop samurai-dojo-neo4j 2>/dev/null || true
docker rm samurai-dojo-neo4j 2>/dev/null || true
echo ""

# Start Neo4j
echo -e "${BLUE}🚀 Starting Neo4j database...${NC}"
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
echo -e "${BLUE}⏳ Waiting for Neo4j to be fully ready (90 seconds)...${NC}"
echo "   This ensures Neo4j is accepting connections before backend starts"
sleep 90

# Verify Neo4j is working
echo ""
echo -e "${BLUE}🔍 Verifying Neo4j database...${NC}"
PRODUCT_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH (p:Product) RETURN count(p) AS count;" 2>/dev/null | grep -oP '\d+' | tail -1 || echo "0")
if [ "$PRODUCT_COUNT" -gt "0" ]; then
  echo -e "${GREEN}✅ Neo4j database verified - $PRODUCT_COUNT products found!${NC}"
else
  echo -e "${YELLOW}⚠️  Warning: No products found in database${NC}"
  echo "   You may need to import the products dataset"
  echo "   Run: cd ProductsDataSet && ./import-complete-dataset.sh"
fi
echo ""

# Final status
echo -e "${GREEN}================================================"
echo "  Neo4j Started Successfully!"
echo "================================================${NC}"
echo ""

echo -e "${BLUE}📊 Container Status:${NC}"
docker ps --filter "name=samurai-dojo-neo4j" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo ""

echo -e "${GREEN}✅ Neo4j is ready!${NC}"
echo ""
echo "🔗 Neo4j Browser: http://YOUR_SERVER_IP:7474"
echo "   Username: neo4j"
echo "   Password: SamurAIDojo2025!"
echo ""
echo "📋 Next Steps:"
echo "   1. Now run: ./rebuild-app-only.sh (to deploy frontend & backend)"
echo "   2. Or import products if needed"
echo ""

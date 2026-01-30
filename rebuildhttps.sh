#!/bin/bash

# Complete rebuild script with Neo4j support
# Run this after pulling latest changes

set -e  # Exit on error

echo "🔧 Rebuilding SamurAI Dojo with all services..."
echo ""

cd /home/ec2-user/The-SamurAI-Dojo

# Get Neo4j password from .env
echo "📋 Reading configuration..."
NEO4J_PASSWORD=$(grep NEO4J_PASSWORD backend/.env | cut -d '=' -f2 | tr -d '"' | tr -d "'")

if [ -z "$NEO4J_PASSWORD" ]; then
  echo "❌ Error: NEO4J_PASSWORD not found in backend/.env"
  exit 1
fi

# Stop and remove old containers
echo ""
echo "🛑 Stopping containers..."
docker stop samurai-dojo-frontend samurai-dojo-backend samurai-dojo-neo4j 2>/dev/null || true
docker rm samurai-dojo-frontend samurai-dojo-backend samurai-dojo-neo4j 2>/dev/null || true

# Check if Neo4j data volume exists
echo ""
echo "🔍 Checking Neo4j data volume..."
if docker volume inspect samurai-dojo-neo4j-data >/dev/null 2>&1; then
  echo "✅ Neo4j data volume found - existing data will be preserved"
else
  echo "⚠️  Neo4j data volume not found - creating new volumes"
  docker volume create samurai-dojo-neo4j-data
  docker volume create samurai-dojo-neo4j-logs
  docker volume create samurai-dojo-neo4j-plugins
  docker volume create samurai-dojo-neo4j-import
fi

# Rebuild frontend
echo ""
echo "🏗️  Rebuilding frontend..."
docker build --no-cache -t the-samurai-dojo-frontend:latest ./frontend

# Rebuild backend
echo ""
echo "🏗️  Rebuilding backend..."
docker build --no-cache -t samurai-dojo-backend ./backend

# Start Neo4j FIRST
echo ""
echo "🚀 Starting Neo4j database..."
docker run -d \
  --name samurai-dojo-neo4j \
  --network samurai-dojo-network \
  --restart unless-stopped \
  -p 7474:7474 \
  -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/$NEO4J_PASSWORD \
  -e NEO4J_PLUGINS='["apoc"]' \
  -e NEO4J_dbms_security_procedures_unrestricted=apoc.* \
  -e NEO4J_dbms_security_procedures_allowlist=apoc.* \
  -v samurai-dojo-neo4j-data:/data \
  -v samurai-dojo-neo4j-logs:/logs \
  -v samurai-dojo-neo4j-plugins:/plugins \
  -v samurai-dojo-neo4j-import:/import \
  neo4j:5.13.0

# Wait for Neo4j to be ready
echo ""
echo "⏳ Waiting for Neo4j to start (30 seconds)..."
sleep 30

# Start frontend
echo ""
echo "🚀 Starting frontend..."
docker run -d \
  --name samurai-dojo-frontend \
  --network samurai-dojo-network \
  --restart unless-stopped \
  -p 3000:80 \
  the-samurai-dojo-frontend:latest

# Start backend
echo ""
echo "🚀 Starting backend..."
docker run -d \
  --name samurai-dojo-backend \
  --network samurai-dojo-network \
  --restart unless-stopped \
  -p 5000:5000 \
  --env-file backend/.env \
  samurai-dojo-backend

# Wait for services
echo ""
echo "⏳ Waiting for all services to start (20 seconds)..."
sleep 20

# Check status
echo ""
echo "📊 Container Status:"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "NAME|frontend|backend|neo4j"

# Check Neo4j connection
echo ""
echo "🔍 Neo4j Status:"
docker logs samurai-dojo-neo4j --tail 5 | grep -E "Started|Bolt|HTTP" || echo "Starting..."

# Check backend logs
echo ""
echo "🔍 Backend Status:"
docker logs samurai-dojo-backend --tail 15 | grep -E "MongoDB|Neo4j|Server running"

# Check frontend
echo ""
echo "🔍 Frontend Status:"
docker logs samurai-dojo-frontend --tail 3

# Test HTTPS
echo ""
echo "🌐 Testing HTTPS..."
curl -s -I https://dojo.thesamurai.com | head -5

echo ""
echo "✅ Deployment Complete!"
echo ""
echo "🔗 Access Points:"
echo "   - Frontend: https://dojo.thesamurai.com"
echo "   - Backend API: https://dojo.thesamurai.com/api"
echo "   - Neo4j Browser: http://YOUR_SERVER_IP:7474"
echo ""
echo " Verify All Services:"
echo "   docker ps"
echo "   docker logs samurai-dojo-backend --tail 20"
echo ""

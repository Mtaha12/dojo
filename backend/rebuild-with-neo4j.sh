#!/bin/bash

# Rebuild Backend with Neo4j Integration
# =======================================

echo "🚀 Rebuilding Backend with Neo4j Support..."
echo ""

# Install Neo4j driver
echo "1. Installing Neo4j driver..."
npm install neo4j-driver || {
    echo "❌ npm install failed!"
    exit 1
}
echo "✅ Dependencies installed"
echo ""

# Stop existing container
echo "2. Stopping existing backend container..."
docker stop samurai-dojo-backend 2>/dev/null || true
docker rm samurai-dojo-backend 2>/dev/null || true
echo "✅ Container stopped"
echo ""

# Rebuild image
echo "3. Building new Docker image..."
docker build -t the-samurai-dojo-backend:latest . || {
    echo "❌ Build failed!"
    exit 1
}
echo "✅ Image built successfully"
echo ""

# Start new container
echo "4. Starting Backend with Neo4j connection..."
docker run -d \
  --name samurai-dojo-backend \
  --network samurai-network \
  --restart unless-stopped \
  -p 5000:5000 \
  --env-file .env \
  the-samurai-dojo-backend:latest

echo "✅ Container started"
echo ""

# Wait for startup
echo "5. Waiting for service to start (10 seconds)..."
sleep 10

# Check logs
echo "6. Checking logs..."
docker logs samurai-dojo-backend --tail 30

echo ""
echo "7. Testing Neo4j connection..."
docker logs samurai-dojo-backend 2>&1 | grep -E "(Neo4j|neo4j|Products routes|Lab deployment)" || echo "Check logs manually"

echo ""
echo "=========================================="
echo "  Backend Rebuild Complete!"
echo "=========================================="
echo ""
echo "Container Status:"
docker ps --filter name=samurai-dojo-backend --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo ""
echo "Test endpoints:"
echo "  - Health: http://localhost:5000/api/health"
echo "  - Products Search: http://localhost:5000/api/products/search"
echo "  - Categories: http://localhost:5000/api/products/categories/all"
echo "  - Lab Deployment: http://localhost:5000/api/labs/deploy"
echo ""
echo "✅ Ready for testing!"

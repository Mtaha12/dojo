#!/bin/bash

# Rebuild AI Pipeline with Neo4j Integration
# ===========================================

echo "🚀 Rebuilding AI Pipeline with Neo4j Support..."
echo ""

# Stop existing container
echo "1. Stopping existing AI Pipeline container..."
docker stop dojo-ai-pipeline 2>/dev/null || true
docker rm dojo-ai-pipeline 2>/dev/null || true
echo "✅ Container stopped"
echo ""

# Rebuild image
echo "2. Building new Docker image..."
docker build -t dojo-ai-pipeline:latest . || {
    echo "❌ Build failed!"
    exit 1
}
echo "✅ Image built successfully"
echo ""

# Start new container
echo "3. Starting AI Pipeline with Neo4j connection..."
docker run -d \
  --name dojo-ai-pipeline \
  --network samurai-network \
  --restart unless-stopped \
  -p 6000:6000 \
  --env-file .env \
  dojo-ai-pipeline:latest

echo "✅ Container started"
echo ""

# Wait for startup
echo "4. Waiting for service to start (15 seconds)..."
sleep 15

# Check logs
echo "5. Checking logs..."
docker logs dojo-ai-pipeline --tail 20

echo ""
echo "6. Testing Neo4j connection..."
docker logs dojo-ai-pipeline 2>&1 | grep -E "(Neo4j|neo4j)" || echo "Check logs manually"

echo ""
echo "=========================================="
echo "  AI Pipeline Rebuild Complete!"
echo "=========================================="
echo ""
echo "Container Status:"
docker ps --filter name=dojo-ai-pipeline --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo ""
echo "Test endpoints:"
echo "  - Health: http://localhost:6000/api/status"
echo "  - Neo4j Product Search: http://localhost:6000/api/neo4j/product-search"
echo "  - Neo4j Stats: http://localhost:6000/api/neo4j/stats"
echo ""
echo "✅ Ready for testing!"

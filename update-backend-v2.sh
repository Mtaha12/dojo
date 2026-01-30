#!/bin/bash

# Update Backend to Use Neo4j V2 Service
# =======================================

echo "🔄 Updating Backend to AWS Gateway Format (V2)"
echo ""

# Pull latest changes
echo "📥 Pulling latest code..."
git pull origin main

echo ""
echo "🔄 Rebuilding backend Docker image..."
docker-compose build backend

echo ""
echo "🔄 Restarting backend..."
docker restart samurai-dojo-backend

echo ""
echo "⏳ Waiting for backend to start (10 seconds)..."
sleep 10

echo ""
echo "🧪 Testing backend health..."
curl -s http://localhost:5000/health | python3 -m json.tool

echo ""
echo "🧪 Testing product search..."
curl -s -X POST http://localhost:5000/api/products/search \
  -H "Content-Type: application/json" \
  -d '{"query":"","limit":3}' | python3 -m json.tool | head -50

echo ""
echo "✅ Backend update complete!"
echo ""
echo "📝 Test from your browser:"
echo "   http://dojo.thesamurai.com/api/products/search"
echo ""
echo "📋 Sample POST request body:"
echo '   {"query":"siem","limit":5}'

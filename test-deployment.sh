#!/bin/bash

echo "🔍 SamurAI Dojo Production Deployment Test"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: Container Status
echo "📦 Test 1: Container Status"
echo "============================"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo ""

# Test 2: Network Configuration
echo "🌐 Test 2: Network Configuration"
echo "================================"
echo "Checking samurai-network..."
docker network inspect samurai-network --format '{{range .Containers}}{{.Name}} {{end}}' 2>/dev/null
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Network exists${NC}"
else
    echo -e "${RED}❌ Network missing${NC}"
fi
echo ""

# Test 3: AI Pipeline
echo "🤖 Test 3: AI Pipeline Health"
echo "============================="
RESPONSE=$(curl -s http://localhost:6000/api/status)
if echo "$RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✅ AI Pipeline: OK${NC}"
    echo "Response: $RESPONSE"
else
    echo -e "${RED}❌ AI Pipeline: FAILED${NC}"
    echo "Response: $RESPONSE"
fi
echo ""

# Test 4: Backend Health
echo "⚙️  Test 4: Backend Health"
echo "=========================="
RESPONSE=$(curl -s http://localhost:5000/health)
if echo "$RESPONSE" | grep -q "healthy"; then
    echo -e "${GREEN}✅ Backend: OK${NC}"
    echo "Response: $RESPONSE"
else
    echo -e "${RED}❌ Backend: FAILED${NC}"
    echo "Response: $RESPONSE"
fi
echo ""

# Test 5: Frontend Health
echo "🎨 Test 5: Frontend Health"
echo "=========================="
RESPONSE=$(curl -s http://localhost:3000/health)
if echo "$RESPONSE" | grep -q "healthy"; then
    echo -e "${GREEN}✅ Frontend: OK${NC}"
else
    echo -e "${RED}❌ Frontend: FAILED${NC}"
fi
echo ""

# Test 6: Frontend → Backend Proxy
echo "🔗 Test 6: Frontend → Backend Proxy"
echo "===================================="
RESPONSE=$(curl -s http://localhost:3000/api/health)
if echo "$RESPONSE" | grep -q "healthy"; then
    echo -e "${GREEN}✅ Proxy: OK${NC}"
    echo "Response: $RESPONSE"
else
    echo -e "${RED}❌ Proxy: FAILED${NC}"
    echo "Response: $RESPONSE"
fi
echo ""

# Test 7: Backend Environment Variables
echo "🔐 Test 7: Backend Environment Variables"
echo "========================================"
echo "Checking AI_PIPELINE_URL..."
AI_URL=$(docker exec samurai-dojo-backend printenv AI_PIPELINE_URL 2>/dev/null)
if [ -n "$AI_URL" ]; then
    echo -e "${GREEN}✅ AI_PIPELINE_URL: $AI_URL${NC}"
else
    echo -e "${RED}❌ AI_PIPELINE_URL: Not set${NC}"
fi

echo "Checking MONGODB_URI..."
MONGO_URI=$(docker exec samurai-dojo-backend printenv MONGODB_URI 2>/dev/null)
if echo "$MONGO_URI" | grep -q "mongodb"; then
    echo -e "${GREEN}✅ MONGODB_URI: Set (hidden for security)${NC}"
else
    echo -e "${RED}❌ MONGODB_URI: Not set${NC}"
fi

echo "Checking REDIS_URL..."
REDIS_URL=$(docker exec samurai-dojo-backend printenv REDIS_URL 2>/dev/null)
if [ -n "$REDIS_URL" ]; then
    echo -e "${GREEN}✅ REDIS_URL: $REDIS_URL${NC}"
else
    echo -e "${RED}❌ REDIS_URL: Not set${NC}"
fi
echo ""

# Test 8: Frontend Built Environment Variables
echo "🎨 Test 8: Frontend Built Environment (Critical!)"
echo "================================================="
echo "Checking if VITE variables are baked into build..."
docker exec samurai-dojo-frontend cat /usr/share/nginx/html/index.html 2>/dev/null | grep -o "VITE_OKTA" | head -1
if [ $? -eq 0 ]; then
    echo -e "${YELLOW}⚠️  VITE_ variables found in HTML (checking if they're set)${NC}"
else
    echo -e "${RED}❌ VITE_ variables NOT found in build${NC}"
fi

# Check if JS bundle has the values
echo ""
echo "Checking JavaScript bundle for Okta config..."
docker exec samurai-dojo-frontend sh -c "grep -r 'integrator-1868611.okta.com' /usr/share/nginx/html/assets/" 2>/dev/null
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Okta domain found in JS bundle${NC}"
else
    echo -e "${RED}❌ Okta domain NOT found in JS bundle (this is the problem!)${NC}"
fi
echo ""

# Test 9: Backend → AI Pipeline Connection
echo "🔗 Test 9: Backend → AI Pipeline Connection"
echo "==========================================="
echo "Testing from inside backend container..."
RESPONSE=$(docker exec samurai-dojo-backend curl -s http://dojo-ai-pipeline:6000/api/status 2>/dev/null)
if echo "$RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✅ Backend can reach AI Pipeline${NC}"
else
    echo -e "${RED}❌ Backend cannot reach AI Pipeline${NC}"
    echo "Response: $RESPONSE"
fi
echo ""

# Test 10: Container Logs Check
echo "📋 Test 10: Recent Container Errors"
echo "===================================="
echo "Frontend errors (last 5):"
docker logs samurai-dojo-frontend 2>&1 | grep -i "error\|emerg\|fail" | tail -5
if [ ${PIPESTATUS[1]} -ne 0 ]; then
    echo -e "${GREEN}✅ No errors found${NC}"
fi

echo ""
echo "Backend errors (last 5):"
docker logs samurai-dojo-backend 2>&1 | grep -i "error\|fail" | grep -v "Error handling configured" | tail -5
if [ ${PIPESTATUS[1]} -ne 0 ]; then
    echo -e "${GREEN}✅ No errors found${NC}"
fi

echo ""
echo "AI Pipeline errors (last 5):"
docker logs dojo-ai-pipeline 2>&1 | grep -i "error\|fail" | tail -5
if [ ${PIPESTATUS[1]} -ne 0 ]; then
    echo -e "${GREEN}✅ No errors found${NC}"
fi
echo ""

# Test 11: Port Accessibility
echo "🔌 Test 11: Port Accessibility"
echo "=============================="
for port in 3000 5000 6000; do
    nc -z localhost $port 2>/dev/null
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Port $port: Open${NC}"
    else
        echo -e "${RED}❌ Port $port: Closed${NC}"
    fi
done
echo ""

# Summary
echo "📊 SUMMARY"
echo "=========="
echo ""
echo "🎯 Critical Issues to Check:"
echo "1. If 'VITE_ variables NOT found in JS bundle' → Frontend needs rebuild with .env"
echo "2. All containers should be 'Up' and 'healthy'"
echo "3. AI_PIPELINE_URL should be: http://dojo-ai-pipeline:6000"
echo "4. All ports (3000, 5000, 6000) should be open"
echo ""
echo "✅ If all tests pass, your deployment is successful!"
echo "❌ If any test fails, check the specific section above"
echo ""

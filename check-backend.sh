#!/bin/bash

# Backend Diagnostic Script
# Comprehensive check for backend issues

echo "🔍 Backend Diagnostic Report"
echo "============================"
echo ""

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 1. Container Status
echo "📦 1. Backend Container Status"
echo "==============================="
docker ps --filter "name=samurai-dojo-backend" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
echo ""

# 2. Backend Logs
echo "📋 2. Recent Backend Logs (last 30 lines)"
echo "=========================================="
docker logs samurai-dojo-backend --tail 30
echo ""

# 3. Backend Health Check (from host)
echo "🏥 3. Backend Health Check (from host)"
echo "======================================"
echo -n "Direct backend health check (localhost:5000): "
HEALTH=$(curl -s -w "%{http_code}" -o /tmp/backend_health.txt http://localhost:5000/health)
if [ "$HEALTH" = "200" ]; then
    echo -e "${GREEN}✅ OK (HTTP $HEALTH)${NC}"
    cat /tmp/backend_health.txt
else
    echo -e "${RED}❌ FAILED (HTTP $HEALTH)${NC}"
    cat /tmp/backend_health.txt
fi
echo ""

# 4. Backend from inside container
echo "🔍 4. Backend Health (from inside container)"
echo "============================================="
docker exec samurai-dojo-backend curl -s http://localhost:5000/health || echo "Failed to check"
echo ""

# 5. Test validate-email endpoint
echo "📧 5. Test Email Validation Endpoint"
echo "====================================="
echo -n "Testing /api/auth/validate-email: "
RESPONSE=$(curl -s -w "%{http_code}" -o /tmp/validate_test.txt \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}' \
  http://localhost:5000/api/auth/validate-email)

if [ "$RESPONSE" = "200" ] || [ "$RESPONSE" = "400" ] || [ "$RESPONSE" = "409" ]; then
    echo -e "${GREEN}✅ Responding (HTTP $RESPONSE)${NC}"
    cat /tmp/validate_test.txt
else
    echo -e "${RED}❌ Not responding (HTTP $RESPONSE)${NC}"
    cat /tmp/validate_test.txt
fi
echo ""

# 6. Backend Environment Variables
echo "🔐 6. Backend Environment Variables"
echo "==================================="
echo "Checking critical env vars..."
docker exec samurai-dojo-backend printenv | grep -E "NODE_ENV|PORT|MONGODB_URI|AI_PIPELINE_URL|REDIS_URL" | \
  sed 's/MONGODB_URI=.*/MONGODB_URI=***HIDDEN***/' || echo "Failed to check env vars"
echo ""

# 7. Network Connectivity
echo "🌐 7. Network Connectivity"
echo "=========================="
echo "Backend network connections:"
docker inspect samurai-dojo-backend --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}'
echo ""

# 8. MongoDB Connection Test
echo "💾 8. MongoDB Connection Status"
echo "================================"
echo "Checking MongoDB in logs..."
docker logs samurai-dojo-backend 2>&1 | grep -i "mongodb" | tail -5
echo ""

# 9. Port Binding
echo "🔌 9. Port Binding Check"
echo "========================"
echo "Checking if port 5000 is accessible:"
nc -z localhost 5000 2>/dev/null && echo -e "${GREEN}✅ Port 5000 is open${NC}" || echo -e "${RED}❌ Port 5000 is not accessible${NC}"
echo ""

# 10. nginx Proxy Configuration
echo "🔗 10. Nginx Proxy Test (Frontend → Backend)"
echo "=============================================="
echo -n "Testing through nginx proxy (localhost:3000/api/health): "
PROXY_TEST=$(curl -s -w "%{http_code}" -o /tmp/proxy_test.txt http://localhost:3000/api/health)
if [ "$PROXY_TEST" = "200" ]; then
    echo -e "${GREEN}✅ Proxy working (HTTP $PROXY_TEST)${NC}"
    cat /tmp/proxy_test.txt
else
    echo -e "${RED}❌ Proxy failed (HTTP $PROXY_TEST)${NC}"
    cat /tmp/proxy_test.txt
fi
echo ""

# 11. Backend Errors
echo "⚠️  11. Recent Backend Errors"
echo "=============================="
ERRORS=$(docker logs samurai-dojo-backend 2>&1 | grep -i "error\|fail\|exception" | grep -v "Error handling configured" | tail -10)
if [ -z "$ERRORS" ]; then
    echo -e "${GREEN}✅ No errors found${NC}"
else
    echo -e "${RED}Found errors:${NC}"
    echo "$ERRORS"
fi
echo ""

# 12. Resource Usage
echo "💻 12. Container Resource Usage"
echo "================================"
docker stats samurai-dojo-backend --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}"
echo ""

# Summary
echo "═══════════════════════════════════════"
echo "📊 DIAGNOSTIC SUMMARY"
echo "═══════════════════════════════════════"
echo ""

# Check if backend is running
if docker ps --filter "name=samurai-dojo-backend" --format "{{.Names}}" | grep -q "samurai-dojo-backend"; then
    echo -e "${GREEN}✅ Backend container is running${NC}"
else
    echo -e "${RED}❌ Backend container is NOT running${NC}"
    echo "   Run: docker start samurai-dojo-backend"
fi

# Check health endpoint
if curl -s http://localhost:5000/health | grep -q "healthy"; then
    echo -e "${GREEN}✅ Backend health endpoint responding${NC}"
else
    echo -e "${RED}❌ Backend health endpoint not responding${NC}"
    echo "   Check logs: docker logs samurai-dojo-backend"
fi

# Check proxy
if curl -s http://localhost:3000/api/health | grep -q "healthy"; then
    echo -e "${GREEN}✅ Nginx proxy to backend working${NC}"
else
    echo -e "${RED}❌ Nginx proxy to backend NOT working${NC}"
    echo "   Check nginx logs: docker logs samurai-dojo-frontend"
fi

# Check MongoDB
if docker logs samurai-dojo-backend 2>&1 | grep -q "MongoDB Connected"; then
    echo -e "${GREEN}✅ MongoDB connection successful${NC}"
else
    echo -e "${RED}❌ MongoDB connection issue${NC}"
    echo "   Check MONGODB_URI in backend/.env"
fi

echo ""
echo "═══════════════════════════════════════"

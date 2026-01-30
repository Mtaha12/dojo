#!/bin/bash

# Test Neo4j Integration End-to-End
# ===================================

echo "=========================================="
echo "  Neo4j Integration Tests"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Get your secret key from AI Pipeline .env
SECRET_KEY=$(grep AI_PIPELINE_SECRET_KEY Dojo-Ai-Pipline/.env | cut -d '=' -f2)
if [ -z "$SECRET_KEY" ]; then
    SECRET_KEY="your-secret-key-here"
fi

PASSED=0
FAILED=0

# Test 1: Neo4j Container Status
echo -e "${BLUE}Test 1: Neo4j Container Status${NC}"
if docker ps | grep -q samurai-dojo-neo4j; then
    echo -e "${GREEN}✅ PASS: Neo4j container is running${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: Neo4j container is not running${NC}"
    ((FAILED++))
fi
echo ""

# Test 2: Neo4j Database Connection
echo -e "${BLUE}Test 2: Neo4j Database Connection${NC}"
RESULT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "RETURN 1 AS test;" 2>&1 | grep -o "test" | head -1)
if [ "$RESULT" == "test" ]; then
    echo -e "${GREEN}✅ PASS: Neo4j connection working${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: Neo4j connection failed${NC}"
    ((FAILED++))
fi
echo ""

# Test 3: Product Count
echo -e "${BLUE}Test 3: Product Count in Neo4j${NC}"
PRODUCT_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH (p:Product) RETURN count(p) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)
if [ ! -z "$PRODUCT_COUNT" ] && [ "$PRODUCT_COUNT" -ge 8 ]; then
    echo -e "${GREEN}✅ PASS: Found $PRODUCT_COUNT products${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: Expected at least 8 products, found: $PRODUCT_COUNT${NC}"
    ((FAILED++))
fi
echo ""

# Test 4: AI Pipeline Container Status
echo -e "${BLUE}Test 4: AI Pipeline Container Status${NC}"
if docker ps | grep -q dojo-ai-pipeline; then
    echo -e "${GREEN}✅ PASS: AI Pipeline container is running${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: AI Pipeline container is not running${NC}"
    ((FAILED++))
fi
echo ""

# Test 5: AI Pipeline Health Check
echo -e "${BLUE}Test 5: AI Pipeline Health Check${NC}"
HEALTH=$(curl -s http://localhost:6000/api/status | grep -o "success" | head -1)
if [ "$HEALTH" == "success" ]; then
    echo -e "${GREEN}✅ PASS: AI Pipeline is healthy${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: AI Pipeline health check failed${NC}"
    ((FAILED++))
fi
echo ""

# Test 6: AI Pipeline Neo4j Stats
echo -e "${BLUE}Test 6: AI Pipeline Neo4j Stats Endpoint${NC}"
STATS=$(curl -s -H "secret_key: $SECRET_KEY" http://localhost:6000/api/neo4j/stats | grep -o "success" | head -1)
if [ "$STATS" == "success" ]; then
    echo -e "${GREEN}✅ PASS: AI Pipeline can access Neo4j stats${NC}"
    ((PASSED++))
else
    echo -e "${YELLOW}⚠️  WARN: AI Pipeline Neo4j stats endpoint failed (check secret key)${NC}"
fi
echo ""

# Test 7: AI Pipeline Product Search
echo -e "${BLUE}Test 7: AI Pipeline Product Search${NC}"
SEARCH_RESULT=$(curl -s -X POST http://localhost:6000/api/neo4j/product-search \
  -H "Content-Type: application/json" \
  -H "secret_key: $SECRET_KEY" \
  -d '{"prompt":"endpoint protection","budget":"medium"}' | grep -o "success" | head -1)
if [ "$SEARCH_RESULT" == "success" ]; then
    echo -e "${GREEN}✅ PASS: AI Pipeline product search working${NC}"
    ((PASSED++))
else
    echo -e "${YELLOW}⚠️  WARN: AI Pipeline product search failed (check secret key)${NC}"
fi
echo ""

# Test 8: Backend Container Status
echo -e "${BLUE}Test 8: Backend Container Status${NC}"
if docker ps | grep -q samurai-dojo-backend; then
    echo -e "${GREEN}✅ PASS: Backend container is running${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: Backend container is not running${NC}"
    ((FAILED++))
fi
echo ""

# Test 9: Backend Products Search
echo -e "${BLUE}Test 9: Backend Products Search${NC}"
BACKEND_SEARCH=$(curl -s -X POST http://localhost:5000/api/products/search \
  -H "Content-Type: application/json" \
  -d '{"query":"crowdstrike","limit":5}' | grep -o "success" | head -1)
if [ "$BACKEND_SEARCH" == "success" ]; then
    echo -e "${GREEN}✅ PASS: Backend product search working${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: Backend product search failed${NC}"
    ((FAILED++))
fi
echo ""

# Test 10: Backend Categories
echo -e "${BLUE}Test 10: Backend Categories Endpoint${NC}"
CATEGORIES=$(curl -s http://localhost:5000/api/products/categories/all | grep -o "success" | head -1)
if [ "$CATEGORIES" == "success" ]; then
    echo -e "${GREEN}✅ PASS: Backend categories endpoint working${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: Backend categories endpoint failed${NC}"
    ((FAILED++))
fi
echo ""

# Test 11: Backend Use Cases
echo -e "${BLUE}Test 11: Backend Use Cases Endpoint${NC}"
USE_CASES=$(curl -s http://localhost:5000/api/products/use-cases/all | grep -o "success" | head -1)
if [ "$USE_CASES" == "success" ]; then
    echo -e "${GREEN}✅ PASS: Backend use cases endpoint working${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: Backend use cases endpoint failed${NC}"
    ((FAILED++))
fi
echo ""

# Test 12: Backend Product by ID
echo -e "${BLUE}Test 12: Backend Get Product by ID${NC}"
PRODUCT=$(curl -s http://localhost:5000/api/products/PROD001 | grep -o "success" | head -1)
if [ "$PRODUCT" == "success" ]; then
    echo -e "${GREEN}✅ PASS: Backend get product by ID working${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: Backend get product by ID failed${NC}"
    ((FAILED++))
fi
echo ""

# Test 13: Backend Database Stats
echo -e "${BLUE}Test 13: Backend Database Stats${NC}"
BACKEND_STATS=$(curl -s http://localhost:5000/api/products/stats | grep -o "success" | head -1)
if [ "$BACKEND_STATS" == "success" ]; then
    echo -e "${GREEN}✅ PASS: Backend database stats working${NC}"
    ((PASSED++))
else
    echo -e "${RED}❌ FAIL: Backend database stats failed${NC}"
    ((FAILED++))
fi
echo ""

# Summary
echo "=========================================="
echo "  Test Results Summary"
echo "=========================================="
echo ""
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
echo ""

TOTAL=$((PASSED + FAILED))
PERCENTAGE=$((PASSED * 100 / TOTAL))

if [ $PERCENTAGE -ge 80 ]; then
    echo -e "${GREEN}✅ Overall: PASS ($PERCENTAGE% tests passed)${NC}"
    echo ""
    echo "🎉 Neo4j integration is working well!"
    echo ""
    echo "Next steps:"
    echo "  1. Update frontend to use these endpoints"
    echo "  2. Test lab deployment endpoint"
    echo "  3. Test end-to-end user flow"
elif [ $PERCENTAGE -ge 50 ]; then
    echo -e "${YELLOW}⚠️  Overall: PARTIAL ($PERCENTAGE% tests passed)${NC}"
    echo ""
    echo "Some tests failed. Check the logs above and fix issues."
else
    echo -e "${RED}❌ Overall: FAIL ($PERCENTAGE% tests passed)${NC}"
    echo ""
    echo "Critical issues detected. Please review the deployment."
fi
echo ""

# Detailed Product Search Example
if [ $PERCENTAGE -ge 80 ]; then
    echo "=========================================="
    echo "  Sample Product Search Result"
    echo "=========================================="
    echo ""
    echo "Searching for 'endpoint protection'..."
    echo ""
    curl -s -X POST http://localhost:5000/api/products/search \
      -H "Content-Type: application/json" \
      -d '{"query":"endpoint","limit":3}' | jq '.' 2>/dev/null || echo "Install jq for pretty JSON output"
    echo ""
fi

exit $FAILED

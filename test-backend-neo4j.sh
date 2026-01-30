#!/bin/bash

# Test Backend Neo4j Integration
# ================================
# Tests that the backend correctly reads AWS Gateway format from Neo4j

echo "=========================================="
echo "  Backend Neo4j Integration Tests"
echo "=========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

FAILED=0
BACKEND_URL="http://localhost:5000"

# Check if backend is running
echo -e "${BLUE}Checking backend status...${NC}"
if ! docker ps | grep -q "samurai-dojo-backend"; then
    echo -e "${RED}❌ Backend container not running!${NC}"
    echo "Start it with: docker start samurai-dojo-backend"
    exit 1
fi

# Wait for backend to be ready
echo "Waiting for backend to be ready..."
sleep 3

# Test 1: Health check
echo ""
echo -e "${YELLOW}Test 1: Backend Health Check${NC}"
response=$(curl -s "$BACKEND_URL/health")
if echo "$response" | grep -q "healthy"; then
    echo -e "${GREEN}✅ PASS${NC} - Backend is healthy"
else
    echo -e "${RED}❌ FAIL${NC} - Backend health check failed"
    echo "Response: $response"
    FAILED=$((FAILED + 1))
fi

# Test 2: Search all products
echo ""
echo -e "${YELLOW}Test 2: Search All Products${NC}"
response=$(curl -s -X POST "$BACKEND_URL/api/products/search" \
    -H "Content-Type: application/json" \
    -d '{"query":"","limit":5}')

# Check if response has products
product_count=$(echo "$response" | python3 -c "import sys, json; data=json.load(sys.stdin); print(len(data.get('data', {}).get('products', [])))" 2>/dev/null || echo "0")

if [ "$product_count" -gt "0" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Found $product_count products"
else
    echo -e "${RED}❌ FAIL${NC} - No products returned"
    echo "Response: $response"
    FAILED=$((FAILED + 1))
fi

# Test 3: Check AWS Gateway format fields
echo ""
echo -e "${YELLOW}Test 3: AWS Gateway Format Fields${NC}"
response=$(curl -s -X POST "$BACKEND_URL/api/products/search" \
    -H "Content-Type: application/json" \
    -d '{"query":"","limit":1}')

# Check for required AWS Gateway fields
has_short_desc=$(echo "$response" | python3 -c "import sys, json; data=json.load(sys.stdin); products=data.get('data', {}).get('products', []); print('yes' if products and products[0].get('short_description') else 'no')" 2>/dev/null || echo "no")

has_cost_tier=$(echo "$response" | python3 -c "import sys, json; data=json.load(sys.stdin); products=data.get('data', {}).get('products', []); print('yes' if products and products[0].get('cost_tier') else 'no')" 2>/dev/null || echo "no")

has_tags=$(echo "$response" | python3 -c "import sys, json; data=json.load(sys.stdin); products=data.get('data', {}).get('products', []); print('yes' if products and len(products[0].get('tags', [])) > 0 else 'no')" 2>/dev/null || echo "no")

echo -e "${BLUE}Checking required fields:${NC}"

if [ "$has_short_desc" = "yes" ]; then
    echo -e "  ${GREEN}✅ short_description${NC} - Present"
else
    echo -e "  ${RED}❌ short_description${NC} - Missing or null"
    FAILED=$((FAILED + 1))
fi

if [ "$has_cost_tier" = "yes" ]; then
    echo -e "  ${GREEN}✅ cost_tier${NC} - Present"
else
    echo -e "  ${RED}❌ cost_tier${NC} - Missing or null"
    FAILED=$((FAILED + 1))
fi

if [ "$has_tags" = "yes" ]; then
    echo -e "  ${GREEN}✅ tags${NC} - Present"
else
    echo -e "  ${RED}❌ tags${NC} - Missing or empty"
    FAILED=$((FAILED + 1))
fi

# Test 4: Get specific product (Wazuh)
echo ""
echo -e "${YELLOW}Test 4: Get Wazuh by ID${NC}"
response=$(curl -s "$BACKEND_URL/api/products/7")

wazuh_name=$(echo "$response" | python3 -c "import sys, json; data=json.load(sys.stdin); print(data.get('data', {}).get('name', 'NOT_FOUND'))" 2>/dev/null || echo "ERROR")

if [ "$wazuh_name" = "Wazuh" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Wazuh found by ID"
else
    echo -e "${RED}❌ FAIL${NC} - Wazuh not found or wrong name: $wazuh_name"
    FAILED=$((FAILED + 1))
fi

# Test 5: Search by keyword (SIEM)
echo ""
echo -e "${YELLOW}Test 5: Search by Keyword (SIEM)${NC}"
response=$(curl -s -X POST "$BACKEND_URL/api/products/search" \
    -H "Content-Type: application/json" \
    -d '{"query":"siem","limit":5}')

siem_count=$(echo "$response" | python3 -c "import sys, json; data=json.load(sys.stdin); print(len(data.get('data', {}).get('products', [])))" 2>/dev/null || echo "0")

if [ "$siem_count" -gt "0" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Found $siem_count SIEM products"
else
    echo -e "${RED}❌ FAIL${NC} - No SIEM products found"
    FAILED=$((FAILED + 1))
fi

# Test 6: Filter by cost tier
echo ""
echo -e "${YELLOW}Test 6: Filter by Cost Tier (low)${NC}"
response=$(curl -s -X POST "$BACKEND_URL/api/products/search" \
    -H "Content-Type: application/json" \
    -d '{"query":"","filters":{"cost_tier":"low"},"limit":10}')

low_cost_count=$(echo "$response" | python3 -c "import sys, json; data=json.load(sys.stdin); print(len(data.get('data', {}).get('products', [])))" 2>/dev/null || echo "0")

if [ "$low_cost_count" -gt "0" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Found $low_cost_count low-cost products"
else
    echo -e "${RED}❌ FAIL${NC} - No low-cost products found"
    FAILED=$((FAILED + 1))
fi

# Test 7: Filter by platform (EKS)
echo ""
echo -e "${YELLOW}Test 7: Filter by Platform (EKS)${NC}"
response=$(curl -s -X POST "$BACKEND_URL/api/products/search" \
    -H "Content-Type: application/json" \
    -d '{"query":"","filters":{"platform":"eks"},"limit":10}')

eks_count=$(echo "$response" | python3 -c "import sys, json; data=json.load(sys.stdin); print(len(data.get('data', {}).get('products', [])))" 2>/dev/null || echo "0")

if [ "$eks_count" -gt "0" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Found $eks_count EKS-compatible products"
else
    echo -e "${RED}❌ FAIL${NC} - No EKS-compatible products found"
    FAILED=$((FAILED + 1))
fi

# Test 8: Verify eks_compatibility object
echo ""
echo -e "${YELLOW}Test 8: eks_compatibility Object Parsing${NC}"
response=$(curl -s "$BACKEND_URL/api/products/7")

has_eks=$(echo "$response" | python3 -c "import sys, json; data=json.load(sys.stdin); eks=data.get('data', {}).get('eks_compatibility', {}); print('yes' if isinstance(eks, dict) and len(eks) > 0 else 'no')" 2>/dev/null || echo "no")

if [ "$has_eks" = "yes" ]; then
    echo -e "${GREEN}✅ PASS${NC} - eks_compatibility parsed as object"
else
    echo -e "${RED}❌ FAIL${NC} - eks_compatibility missing or not parsed"
    FAILED=$((FAILED + 1))
fi

# Test 9: Display full product example
echo ""
echo -e "${YELLOW}Test 9: Full Product Data Sample${NC}"
echo -e "${BLUE}Fetching Wazuh full details...${NC}"
curl -s "$BACKEND_URL/api/products/7" | python3 -m json.tool | head -50
echo "..."

# Final Summary
echo ""
echo "=========================================="
if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}  ✅ All Backend Tests PASSED!${NC}"
    echo ""
    echo "🎉 Your backend is correctly integrated with Neo4j!"
    echo "   AWS Gateway format is working properly."
else
    echo -e "${RED}  ❌ $FAILED Tests FAILED${NC}"
    echo ""
    echo -e "${YELLOW}🔧 Troubleshooting:${NC}"
    echo ""
    echo "1. Check if backend is using Neo4j V2 service:"
    echo "   docker logs samurai-dojo-backend --tail 30"
    echo "   Look for: '✅ Neo4j V2 service initialized'"
    echo ""
    echo "2. Verify Neo4j has AWS Gateway format:"
    echo "   cd ProductsDataSet && ./test-neo4j-complete.sh"
    echo ""
    echo "3. Rebuild backend with latest code:"
    echo "   docker stop samurai-dojo-backend"
    echo "   docker rm samurai-dojo-backend"
    echo "   docker build --no-cache -t samurai-dojo-backend ./backend"
    echo "   docker run -d --name samurai-dojo-backend \\"
    echo "     --network samurai-dojo-network -p 5000:5000 \\"
    echo "     -e NEO4J_URI=bolt://samurai-dojo-neo4j:7687 \\"
    echo "     -e NEO4J_USER=neo4j \\"
    echo "     -e NEO4J_PASSWORD=SamurAIDojo2025! \\"
    echo "     samurai-dojo-backend"
fi
echo "=========================================="
echo ""

exit $FAILED

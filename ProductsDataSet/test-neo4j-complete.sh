#!/bin/bash

# Complete Neo4j Testing Script
# ==============================
# Tests Neo4j dataset integrity and AWS Gateway format

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=========================================="
echo "  Neo4j Dataset Testing"
echo "=========================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

FAILED=0

# Function to run test
run_test() {
    local test_name="$1"
    local cypher_query="$2"
    local expected="$3"
    
    echo -e "${BLUE}Testing: ${test_name}${NC}"
    
    result=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
        "$cypher_query" --format plain 2>/dev/null | tail -1 | tr -d '"')
    
    if [ "$result" = "$expected" ]; then
        echo -e "${GREEN}✅ PASS${NC} - Result: $result"
    else
        echo -e "${RED}❌ FAIL${NC} - Expected: $expected, Got: $result"
        FAILED=$((FAILED + 1))
    fi
    echo ""
}

# Test 1: Product count
echo -e "${YELLOW}Test 1: Total Product Count${NC}"
run_test "Product Count" \
    "MATCH (p:Product) RETURN count(p);" \
    "34"

# Test 2: Check Wazuh exists
echo -e "${YELLOW}Test 2: Wazuh Product Exists${NC}"
run_test "Wazuh Exists" \
    "MATCH (p:Product {product_id: 7}) RETURN p.name;" \
    "Wazuh"

# Test 3: Check AWS Gateway format - short_description
echo -e "${YELLOW}Test 3: AWS Gateway Format - short_description field${NC}"
echo -e "${BLUE}Testing: short_description not null${NC}"
result=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product {product_id: 7}) RETURN p.short_description;" --format plain 2>/dev/null | tail -1)

if [ "$result" != "null" ] && [ ! -z "$result" ]; then
    echo -e "${GREEN}✅ PASS${NC} - short_description exists"
    echo "   Value: ${result:0:80}..."
else
    echo -e "${RED}❌ FAIL${NC} - short_description is null or empty"
    FAILED=$((FAILED + 1))
fi
echo ""

# Test 4: Check cost_tier field
echo -e "${YELLOW}Test 4: AWS Gateway Format - cost_tier field${NC}"
run_test "Wazuh cost_tier" \
    "MATCH (p:Product {product_id: 7}) RETURN p.cost_tier;" \
    "low"

# Test 5: Check tags array
echo -e "${YELLOW}Test 5: AWS Gateway Format - tags array${NC}"
echo -e "${BLUE}Testing: tags array has items${NC}"
result=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product {product_id: 7}) RETURN size(p.tags);" --format plain 2>/dev/null | tail -1 | tr -d '"')

if [ "$result" -gt "0" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Found $result tags"
else
    echo -e "${RED}❌ FAIL${NC} - No tags found"
    FAILED=$((FAILED + 1))
fi
echo ""

# Test 6: Check use_cases array
echo -e "${YELLOW}Test 6: AWS Gateway Format - use_cases array${NC}"
echo -e "${BLUE}Testing: use_cases array has items${NC}"
result=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product {product_id: 7}) RETURN size(p.use_cases);" --format plain 2>/dev/null | tail -1 | tr -d '"')

if [ "$result" -gt "0" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Found $result use cases"
else
    echo -e "${RED}❌ FAIL${NC} - No use cases found"
    FAILED=$((FAILED + 1))
fi
echo ""

# Test 7: Check eks_compatibility_json field
echo -e "${YELLOW}Test 7: AWS Gateway Format - eks_compatibility_json${NC}"
echo -e "${BLUE}Testing: eks_compatibility_json exists${NC}"
result=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product {product_id: 7}) RETURN p.eks_compatibility_json;" --format plain 2>/dev/null | tail -1)

if [ "$result" != "null" ] && [ ! -z "$result" ]; then
    echo -e "${GREEN}✅ PASS${NC} - eks_compatibility_json exists"
else
    echo -e "${RED}❌ FAIL${NC} - eks_compatibility_json is null or empty"
    FAILED=$((FAILED + 1))
fi
echo ""

# Test 8: Cost tier distribution
echo -e "${YELLOW}Test 8: Cost Tier Distribution${NC}"
echo -e "${BLUE}Checking cost tier counts...${NC}"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product) 
     RETURN p.cost_tier AS tier, count(*) AS count 
     ORDER BY count DESC;" 2>/dev/null | head -8
echo ""

# Test 9: Platform support
echo -e "${YELLOW}Test 9: Platform Support${NC}"
echo -e "${BLUE}Checking platform distribution...${NC}"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "UNWIND ['ec2', 'eks'] AS platform
     MATCH (p:Product) 
     WHERE platform IN p.supported_platforms
     RETURN platform, count(p) AS count;" 2>/dev/null | head -6
echo ""

# Test 10: EKS compatible products count
echo -e "${YELLOW}Test 10: EKS Compatible Products${NC}"
result=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product) WHERE 'eks' IN p.supported_platforms RETURN count(p);" --format plain 2>/dev/null | tail -1 | tr -d '"')
echo -e "${BLUE}Testing: EKS compatible products > 0${NC}"
if [ "$result" -gt "0" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Found $result EKS-compatible products"
else
    echo -e "${RED}❌ FAIL${NC} - No EKS-compatible products found"
    FAILED=$((FAILED + 1))
fi
echo ""

# Test 11: Sample product details
echo -e "${YELLOW}Test 11: Full Product Details (Wazuh)${NC}"
echo -e "${BLUE}Retrieving full product details...${NC}"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product {product_id: 7}) 
     RETURN 
       p.name AS name,
       p.vendor AS vendor,
       p.category AS category,
       p.cost_tier AS cost_tier,
       p.tags AS tags,
       size(p.use_cases) AS use_cases_count,
       size(p.strengths) AS strengths_count,
       size(p.weaknesses) AS weaknesses_count,
       size(p.alternatives) AS alternatives_count,
       size(p.keyword_triggers) AS keyword_count;" 2>/dev/null
echo ""

# Test 12: Check all products have required fields
echo -e "${YELLOW}Test 12: All Products Have Required Fields${NC}"
echo -e "${BLUE}Testing: All products have short_description${NC}"
result=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product) 
     WHERE p.short_description IS NULL OR p.short_description = ''
     RETURN count(p);" --format plain 2>/dev/null | tail -1 | tr -d '"')

if [ "$result" = "0" ]; then
    echo -e "${GREEN}✅ PASS${NC} - All products have short_description"
else
    echo -e "${RED}❌ FAIL${NC} - $result products missing short_description"
    FAILED=$((FAILED + 1))
fi
echo ""

# Test 13: Check low-cost products
echo -e "${YELLOW}Test 13: Low-Cost Products Count${NC}"
result=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product {cost_tier: 'low'}) RETURN count(p);" --format plain 2>/dev/null | tail -1 | tr -d '"')
echo -e "${BLUE}Testing: Low-cost products > 20${NC}"
if [ "$result" -gt "20" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Found $result low-cost products"
else
    echo -e "${RED}❌ FAIL${NC} - Expected > 20, found $result"
    FAILED=$((FAILED + 1))
fi
echo ""

# Test 14: Search by keyword
echo -e "${YELLOW}Test 14: Keyword Search (SIEM)${NC}"
echo -e "${BLUE}Testing: Search for 'siem' keyword...${NC}"
result=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product) 
     WHERE 'siem' IN p.keyword_triggers 
        OR toLower(p.category) CONTAINS 'siem'
     RETURN count(p);" --format plain 2>/dev/null | tail -1 | tr -d '"')

if [ "$result" -gt "0" ]; then
    echo -e "${GREEN}✅ PASS${NC} - Found $result SIEM products"
else
    echo -e "${RED}❌ FAIL${NC} - No SIEM products found"
    FAILED=$((FAILED + 1))
fi
echo ""

# Final Summary
echo "=========================================="
if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}  ✅ All Tests PASSED!${NC}"
else
    echo -e "${RED}  ❌ $FAILED Tests FAILED${NC}"
fi
echo "=========================================="
echo ""

# Recommendations
if [ $FAILED -gt 0 ]; then
    echo -e "${YELLOW}🔧 Recommended Actions:${NC}"
    echo "   1. Re-run the setup script:"
    echo "      ./setup-neo4j-complete.sh"
    echo ""
    echo "   2. Check the dataset transformation:"
    echo "      python3 transform_to_aws_format.py"
    echo ""
    echo "   3. Verify the Cypher generation:"
    echo "      python3 convert_aws_to_cypher.py"
    echo ""
fi

exit $FAILED

#!/bin/bash

# Complete Neo4j Setup Script for AWS Gateway Format
# ====================================================
# This script does EVERYTHING needed to set up Neo4j with the correct dataset

set -e  # Exit on error

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=========================================="
echo "  Complete Neo4j Setup - AWS Gateway"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Step 1: Check prerequisites
echo -e "${YELLOW}📋 Step 1/7: Checking prerequisites...${NC}"
echo ""

if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python3 not found. Please install Python 3.${NC}"
    exit 1
fi

if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker not found. Please install Docker.${NC}"
    exit 1
fi

if ! docker ps | grep -q "samurai-dojo-neo4j"; then
    echo -e "${RED}❌ Neo4j container not running. Please start it first.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ All prerequisites met${NC}"
echo ""

# Step 2: Transform dataset to AWS Gateway format
echo -e "${YELLOW}📦 Step 2/7: Transforming dataset to AWS Gateway format...${NC}"
echo ""

if [ ! -f "dataset.json" ]; then
    echo -e "${RED}❌ dataset.json not found!${NC}"
    exit 1
fi

python3 transform_to_aws_format.py
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Dataset transformed successfully${NC}"
    echo "   Output: dataset_aws_format.json"
else
    echo -e "${RED}❌ Dataset transformation failed${NC}"
    exit 1
fi
echo ""

# Step 3: Verify AWS format
echo -e "${YELLOW}🔍 Step 3/7: Verifying AWS format...${NC}"
echo ""

if [ -f "verify-aws-format.py" ]; then
    python3 verify-aws-format.py
    echo -e "${GREEN}✅ AWS format verified${NC}"
else
    echo -e "${YELLOW}⚠️  Verification script not found, skipping...${NC}"
fi
echo ""

# Step 4: Convert to Neo4j Cypher
echo -e "${YELLOW}🔄 Step 4/7: Converting to Neo4j Cypher format...${NC}"
echo ""

python3 convert_aws_to_cypher.py
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Cypher script generated${NC}"
    echo "   Output: dataset_aws_format.cypher"
    
    # Show file size
    CYPHER_SIZE=$(wc -l < dataset_aws_format.cypher)
    echo "   Lines: $CYPHER_SIZE"
else
    echo -e "${RED}❌ Cypher conversion failed${NC}"
    exit 1
fi
echo ""

# Step 5: Clear existing Neo4j data
echo -e "${YELLOW}🗑️  Step 5/7: Clearing existing Neo4j data...${NC}"
echo ""
echo -e "${RED}⚠️  WARNING: This will DELETE all existing data in Neo4j!${NC}"
read -p "Continue? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "❌ Aborted by user"
    exit 1
fi

echo "Clearing database..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (n) DETACH DELETE n;" 2>/dev/null || true

echo "Dropping constraints..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "DROP CONSTRAINT product_id_unique IF EXISTS;" 2>/dev/null || true

echo -e "${GREEN}✅ Database cleared${NC}"
echo ""

# Step 6: Import to Neo4j
echo -e "${YELLOW}📥 Step 6/7: Importing to Neo4j...${NC}"
echo ""

# Copy Cypher file to container
docker cp dataset_aws_format.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/
echo "   → File copied to container"

# Import the data
echo "   → Importing data (this may take 1-2 minutes)..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    -f /var/lib/neo4j/import/dataset_aws_format.cypher

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Data imported successfully${NC}"
else
    echo -e "${RED}❌ Import failed${NC}"
    exit 1
fi
echo ""

# Step 7: Verify import
echo -e "${YELLOW}🔍 Step 7/7: Verifying import...${NC}"
echo ""

# Count products
PRODUCT_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product) RETURN count(p) AS total;" --format plain 2>/dev/null | tail -1 | tr -d '"')

echo "📊 Total Products: $PRODUCT_COUNT"

if [ "$PRODUCT_COUNT" != "34" ]; then
    echo -e "${RED}⚠️  Warning: Expected 34 products, found $PRODUCT_COUNT${NC}"
fi

# Check cost distribution
echo ""
echo "💰 Cost Tier Distribution:"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product) 
     RETURN p.cost_tier AS tier, count(*) AS count 
     ORDER BY count DESC;" 2>/dev/null | head -8

# Check platform support
echo ""
echo "☁️  Platform Support:"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "UNWIND ['ec2', 'eks'] AS platform
     MATCH (p:Product) 
     WHERE platform IN p.supported_platforms
     RETURN platform, count(p) AS count;" 2>/dev/null | head -6

# Check sample product (Wazuh)
echo ""
echo "🔍 Sample Product (Wazuh):"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product {product_id: 7}) 
     RETURN 
       p.name AS name,
       p.category AS category,
       p.cost_tier AS cost_tier,
       p.short_description AS description,
       size(p.tags) AS tag_count,
       size(p.use_cases) AS use_case_count,
       size(p.strengths) AS strength_count;" 2>/dev/null

# Verify AWS Gateway fields are present
echo ""
echo "🔍 Verifying AWS Gateway format fields..."
HAS_SHORT_DESC=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
    "MATCH (p:Product {product_id: 7}) 
     RETURN p.short_description;" --format plain 2>/dev/null | tail -1)

if [ "$HAS_SHORT_DESC" = "null" ] || [ -z "$HAS_SHORT_DESC" ]; then
    echo -e "${RED}❌ Error: Products missing AWS Gateway format fields!${NC}"
    echo "   The import may have used the wrong format."
    exit 1
else
    echo -e "${GREEN}✅ AWS Gateway format fields present${NC}"
fi

echo ""
echo "=========================================="
echo -e "${GREEN}  ✅ Neo4j Setup Complete!${NC}"
echo "=========================================="
echo ""
echo "📊 Summary:"
echo "   - Products imported: $PRODUCT_COUNT"
echo "   - Format: AWS Gateway v4.0"
echo "   - Dataset file: dataset_aws_format.json"
echo "   - Cypher file: dataset_aws_format.cypher"
echo ""
echo "🧪 Next steps:"
echo "   1. Test backend API:"
echo "      curl -X POST http://localhost:5000/api/products/search \\"
echo "        -H 'Content-Type: application/json' \\"
echo "        -d '{\"query\":\"siem\",\"limit\":3}' | python3 -m json.tool"
echo ""
echo "   2. Or run the backend verification:"
echo "      cd .. && ./test-backend-neo4j.sh"
echo ""
echo "✅ Neo4j is ready!"

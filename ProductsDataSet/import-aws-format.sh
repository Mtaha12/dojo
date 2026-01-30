#!/bin/bash

# Import AWS Gateway Format Dataset to Neo4j
# Complete pipeline: Transform → Convert → Import
# ================================================

echo "=========================================="
echo "  AWS Gateway Format Import"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Step 1: Check Neo4j
echo -e "${BLUE}🔍 Checking Neo4j status...${NC}"
if ! docker ps | grep -q samurai-dojo-neo4j; then
    echo -e "${RED}❌ Neo4j container is not running!${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Neo4j is running${NC}"
echo ""

# Step 2: Transform dataset to AWS format
echo -e "${BLUE}🔄 Step 1/3: Transforming dataset to AWS format...${NC}"
python3 transform_to_aws_format.py

if [ ! -f "dataset_aws_format.json" ]; then
    echo -e "${RED}❌ Transformation failed!${NC}"
    exit 1
fi
echo -e "${GREEN}✅ AWS format created${NC}"
echo ""

# Step 3: Convert to Cypher
echo -e "${BLUE}🔄 Step 2/3: Converting to Neo4j Cypher...${NC}"
python3 convert_aws_to_cypher.py

if [ ! -f "dataset_aws_format.cypher" ]; then
    echo -e "${RED}❌ Conversion failed!${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Cypher script generated${NC}"
echo ""

# Show stats
LINES=$(wc -l < dataset_aws_format.cypher)
SIZE=$(du -h dataset_aws_format.cypher | cut -f1)
echo -e "${BLUE}📄 Generated files:${NC}"
echo "   - dataset_aws_format.json"
echo "   - dataset_aws_format.cypher ($LINES lines, $SIZE)"
echo ""

# Step 4: Copy to Neo4j
echo -e "${BLUE}🔄 Step 3/3: Importing to Neo4j...${NC}"
docker cp dataset_aws_format.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/ || {
    echo -e "${RED}❌ Failed to copy file${NC}"
    exit 1
}
echo -e "${GREEN}✅ File copied to container${NC}"
echo ""

# Confirm import
echo -e "${YELLOW}⚠️  This will DELETE all existing Neo4j data${NC}"
read -p "Continue with import? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Import cancelled."
    exit 0
fi
echo ""

# Import
echo -e "${BLUE}🚀 Importing products...${NC}"
docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/dataset_aws_format.cypher 2>&1 | tail -20

echo ""
echo -e "${GREEN}✅ Import complete!${NC}"
echo ""

# Verify
echo -e "${BLUE}🔍 Verifying import...${NC}"
echo ""

PRODUCT_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN count(p) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)

echo -e "${GREEN}✅ Products imported: $PRODUCT_COUNT${NC}"
echo ""

# Show distribution
echo "Cost Tier Distribution:"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN p.cost_tier AS tier, count(*) AS count ORDER BY count DESC;" 2>/dev/null | head -10

echo ""
echo "Platform Support:"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "UNWIND ['ec2', 'eks'] AS platform
   MATCH (p:Product) WHERE platform IN p.supported_platforms
   RETURN platform, count(p) AS count;" 2>/dev/null | head -10

echo ""
echo -e "${GREEN}=========================================="
echo "  Import Complete!"
echo "==========================================${NC}"
echo ""
echo "📍 Next steps:"
echo "   1. Restart backend: docker restart samurai-dojo-backend"
echo "   2. Restart AI Pipeline: docker restart dojo-ai-pipeline"
echo "   3. Test search:"
echo "      curl -X POST http://localhost:5000/api/products/search \\"
echo "        -H 'Content-Type: application/json' \\"
echo "        -d '{\"query\":\"siem\",\"limit\":5}'"
echo ""
echo "✅ Dataset is now in AWS Gateway format!"

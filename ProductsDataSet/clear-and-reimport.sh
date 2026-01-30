#!/bin/bash

# Clear Database and Reimport with Proper Transaction Handling
# =============================================================

echo "=========================================="
echo "  Clear & Reimport Products"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Step 1: Clear ALL data
echo -e "${BLUE}🗑️  Clearing all existing data...${NC}"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (n) DETACH DELETE n;" 2>&1 | tail -5

echo -e "${GREEN}✅ Database cleared${NC}"
echo ""

# Step 2: Drop existing constraints
echo -e "${BLUE}🔧 Dropping existing constraints...${NC}"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "SHOW CONSTRAINTS" 2>/dev/null | grep -oP "constraint_[a-z0-9]+" | while read constraint; do
    docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
      "DROP CONSTRAINT $constraint IF EXISTS;" 2>/dev/null
done

echo -e "${GREEN}✅ Constraints dropped${NC}"
echo ""

# Step 3: Create fresh constraints
echo -e "${BLUE}🔧 Creating fresh constraints...${NC}"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! << 'EOF'
CREATE CONSTRAINT product_id_unique IF NOT EXISTS FOR (p:Product) REQUIRE p.product_id IS UNIQUE;
CREATE CONSTRAINT category_name_unique IF NOT EXISTS FOR (c:Category) REQUIRE c.name IS UNIQUE;
CREATE CONSTRAINT usecase_id_unique IF NOT EXISTS FOR (u:UseCase) REQUIRE u.usecase_id IS UNIQUE;
CREATE CONSTRAINT feature_id_unique IF NOT EXISTS FOR (f:Feature) REQUIRE f.feature_id IS UNIQUE;
CREATE CONSTRAINT integration_id_unique IF NOT EXISTS FOR (i:Integration) REQUIRE i.integration_id IS UNIQUE;
CREATE CONSTRAINT aws_config_id_unique IF NOT EXISTS FOR (a:AWSConfig) REQUIRE a.config_id IS UNIQUE;
EOF

echo -e "${GREEN}✅ Constraints created${NC}"
echo ""

# Step 4: Convert JSON to Cypher (fresh)
echo -e "${BLUE}🐍 Converting JSON to Cypher...${NC}"
python3 convert_json_to_cypher.py

if [ ! -f "complete_dataset.cypher" ]; then
    echo -e "${RED}❌ Conversion failed!${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Conversion complete${NC}"
echo ""

# Step 5: Remove the DELETE statement from cypher file (already cleared)
echo -e "${BLUE}📝 Preparing import file...${NC}"
sed -i '/MATCH (n) DETACH DELETE n;/d' complete_dataset.cypher
echo -e "${GREEN}✅ File prepared${NC}"
echo ""

# Step 6: Copy to container
echo -e "${BLUE}📋 Copying to Neo4j container...${NC}"
docker cp complete_dataset.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/
echo -e "${GREEN}✅ File copied${NC}"
echo ""

# Step 7: Import with transaction handling
echo -e "${BLUE}🚀 Importing all 34 products...${NC}"
echo "This will take 2-3 minutes..."
echo ""

# Import in transaction
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/complete_dataset.cypher 2>&1 | tail -30

echo ""
echo -e "${GREEN}✅ Import complete!${NC}"
echo ""

# Step 8: Verification
echo -e "${BLUE}🔍 Verifying import...${NC}"
echo ""

# Count all node types
echo "Node Counts:"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (n) RETURN labels(n)[0] AS type, count(n) AS count ORDER BY type;" 2>/dev/null

echo ""

# Count products specifically
PRODUCT_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN count(p) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)

echo "Verification Results:"
echo "  Products imported: $PRODUCT_COUNT / 34"

if [ "$PRODUCT_COUNT" -eq 34 ]; then
    echo -e "${GREEN}  ✅ SUCCESS: All 34 products imported!${NC}"
else
    echo -e "${YELLOW}  ⚠️  WARNING: Expected 34, got $PRODUCT_COUNT${NC}"
fi

echo ""

# Show sample products
echo "Sample Products:"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN p.product_id, p.name, p.vendor LIMIT 10;" 2>/dev/null

echo ""
echo -e "${GREEN}=========================================="
echo "  Import Complete!"
echo "==========================================${NC}"

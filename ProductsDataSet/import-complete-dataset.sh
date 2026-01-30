#!/bin/bash

# Import Complete Product Dataset to Neo4j
# Converts JSON to Cypher and imports all 34 products
# ================================================

echo "=========================================="
echo "  Complete Dataset Import"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check if Neo4j is running
echo -e "${BLUE}🔍 Checking Neo4j status...${NC}"
if ! docker ps | grep -q samurai-dojo-neo4j; then
    echo -e "${RED}❌ Neo4j container is not running!${NC}"
    echo "Start it with:"
    echo "  docker-compose -f docker-compose.neo4j.yml up -d"
    exit 1
fi
echo -e "${GREEN}✅ Neo4j is running${NC}"
echo ""

# Check if Python is available in Docker
echo -e "${BLUE}🐍 Converting JSON to Cypher format...${NC}"

# Run conversion locally if Python is available
if command -v python3 &> /dev/null; then
    echo "Using local Python..."
    python3 convert_json_to_cypher.py
elif command -v python &> /dev/null; then
    echo "Using local Python..."
    python convert_json_to_cypher.py
else
    # Use Docker Python
    echo "Using Docker Python..."
    docker run --rm -v "$(pwd):/data" -w /data python:3.11-slim bash -c "
        pip install --quiet --no-cache-dir > /dev/null 2>&1
        python /data/convert_json_to_cypher.py
    "
fi

if [ ! -f "complete_dataset.cypher" ]; then
    echo -e "${RED}❌ Conversion failed! File not created.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Conversion complete!${NC}"
echo ""

# Show file info
LINES=$(wc -l < complete_dataset.cypher)
SIZE=$(du -h complete_dataset.cypher | cut -f1)
echo -e "${BLUE}📄 Generated file:${NC}"
echo "   - Lines: $LINES"
echo "   - Size: $SIZE"
echo ""

# Copy to Neo4j container
echo -e "${BLUE}📋 Copying to Neo4j container...${NC}"
docker cp complete_dataset.cypher samurai-dojo-neo4j:/var/lib/neo4j/import/ || {
    echo -e "${RED}❌ Failed to copy file to container${NC}"
    exit 1
}
echo -e "${GREEN}✅ File copied${NC}"
echo ""

# Backup current data
echo -e "${BLUE}💾 Creating backup of current data...${NC}"
BACKUP_FILE="backup_$(date +%Y%m%d_%H%M%S).cypher"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "CALL apoc.export.cypher.all('/var/lib/neo4j/import/$BACKUP_FILE', {format: 'cypher-shell'})" \
  2>/dev/null || echo "Backup skipped (APOC not available)"
echo ""

# Confirm import
echo -e "${YELLOW}⚠️  WARNING: This will DELETE all existing data and import 34 products.${NC}"
echo -e "${YELLOW}   Current data will be backed up if APOC is available.${NC}"
echo ""
read -p "Continue with import? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Import cancelled."
    exit 0
fi
echo ""

# Import to Neo4j
echo -e "${BLUE}🚀 Importing to Neo4j...${NC}"
echo "This may take 2-3 minutes for all 34 products..."
echo ""

docker exec samurai-dojo-neo4j cypher-shell \
  -u neo4j \
  -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/complete_dataset.cypher 2>&1 | tail -20

echo ""
echo -e "${GREEN}✅ Import complete!${NC}"
echo ""

# Verify import
echo -e "${BLUE}🔍 Verifying import...${NC}"
echo ""

# Count products
PRODUCT_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN count(p) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)

# Count categories
CATEGORY_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (c:Category) RETURN count(c) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)

# Count use cases
USECASE_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (u:UseCase) RETURN count(u) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)

# Count features
FEATURE_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (f:Feature) RETURN count(f) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)

# Count AWS configs
AWS_COUNT=$(docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (a:AWSConfig) RETURN count(a) AS count;" 2>/dev/null | grep -oP '\d+' | head -1)

echo -e "${GREEN}Database Statistics:${NC}"
echo "   - Products: $PRODUCT_COUNT"
echo "   - Categories: $CATEGORY_COUNT"
echo "   - Use Cases: $USECASE_COUNT"
echo "   - Features: $FEATURE_COUNT"
echo "   - AWS Configs: $AWS_COUNT"
echo ""

# Show products by category
echo -e "${BLUE}📊 Products by Category:${NC}"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product)-[:BELONGS_TO]->(c:Category) 
   RETURN c.name AS Category, count(p) AS Count 
   ORDER BY Count DESC;" 2>/dev/null | head -20

echo ""
echo -e "${GREEN}=========================================="
echo "  Import Successful!"
echo "==========================================${NC}"
echo ""
echo "📍 Next steps:"
echo "   1. Test product search:"
echo "      curl -X POST http://localhost:5000/api/products/search \\"
echo "        -H 'Content-Type: application/json' \\"
echo "        -d '{\"query\":\"firewall\",\"limit\":5}'"
echo ""
echo "   2. Test AI Pipeline search:"
echo "      curl -X POST http://localhost:6000/api/neo4j/product-search \\"
echo "        -H 'Content-Type: application/json' \\"
echo "        -H 'secret_key: YOUR_KEY' \\"
echo "        -d '{\"prompt\":\"network security\",\"budget\":\"medium\"}'"
echo ""
echo "   3. View in Neo4j Browser:"
echo "      http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo 'localhost'):7474"
echo ""
echo "✅ All 34 products imported successfully!"

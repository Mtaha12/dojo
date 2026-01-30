#!/bin/bash

# Import Enhanced Dataset - 25+ Products
# ======================================

echo "🚀 Importing Enhanced Product Dataset..."
echo ""

# Clear existing data (CAUTION!)
echo "⚠️  Clearing existing data..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (n) DETACH DELETE n;"

echo "✅ Database cleared"
echo ""

# Import schema
echo "📊 Creating schema..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/neo4j_schema.cypher

echo "✅ Schema created"
echo ""

# Import main products
echo "📦 Importing products..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  -f /var/lib/neo4j/import/premium_products.cypher

echo "✅ Products imported"
echo ""

# Verify
echo "🔍 Verifying data..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) RETURN count(p) AS TotalProducts;"

docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product)-[:BELONGS_TO]->(c:Category) 
   RETURN c.name AS Category, count(p) AS Products 
   ORDER BY Products DESC;"

echo ""
echo "✅ Enhanced dataset imported successfully!"

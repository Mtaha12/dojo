#!/bin/bash

# Fetch Products from Neo4j - Shell Script
# This script directly queries Neo4j and displays all products

echo "🔍 Fetching products from Neo4j..."
echo ""

# Neo4j connection details
NEO4J_HOST="${NEO4J_HOST:-samurai-dojo-neo4j}"
NEO4J_PORT="${NEO4J_PORT:-7687}"
NEO4J_USER="${NEO4J_USER:-neo4j}"
NEO4J_PASSWORD="${NEO4J_PASSWORD:-SamurAIDojo2025!}"

# Check if cypher-shell is available
if command -v cypher-shell &> /dev/null; then
    echo "✅ Using cypher-shell"
    
    cypher-shell -a "bolt://${NEO4J_HOST}:${NEO4J_PORT}" \
                 -u "${NEO4J_USER}" \
                 -p "${NEO4J_PASSWORD}" \
                 "MATCH (p:Product) RETURN p.product_id AS id, p.name AS name, p.vendor AS vendor, p.category AS category, p.deployment_type AS deployment, p.aws_config AS aws_config ORDER BY p.product_id"
else
    echo "⚠️  cypher-shell not found, using Docker exec..."
    
    # Alternative: Use docker exec if cypher-shell not available
    docker exec -it samurai-dojo-neo4j cypher-shell -u "${NEO4J_USER}" -p "${NEO4J_PASSWORD}" \
        "MATCH (p:Product) RETURN p.product_id AS id, p.name AS name, p.vendor AS vendor, p.category AS category, p.deployment_type AS deployment, p.aws_config AS aws_config ORDER BY p.product_id"
fi

echo ""
echo "✅ Done!"

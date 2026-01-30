#!/bin/bash

# Update Neo4j Products with AWS Config
# Executes Cypher queries to add aws_config to all products

echo "🔄 Updating Neo4j products with aws_config..."
echo ""

# Neo4j connection details
NEO4J_USER="${NEO4J_USER:-neo4j}"
NEO4J_PASSWORD="${NEO4J_PASSWORD:-SamurAIDojo2025!}"

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
CYPHER_FILE="$SCRIPT_DIR/updateNeo4j.cypher"

if [ ! -f "$CYPHER_FILE" ]; then
    echo "❌ Error: Cypher file not found at $CYPHER_FILE"
    exit 1
fi

echo "📁 Using Cypher file: $CYPHER_FILE"
echo "🔌 Executing updates via Docker..."
echo ""

# Execute the Cypher file via Docker
docker exec -i samurai-dojo-neo4j cypher-shell -u "${NEO4J_USER}" -p "${NEO4J_PASSWORD}" < "$CYPHER_FILE"

if [ $? -eq 0 ]; then
    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
    echo "🔍 Verifying update..."
    echo ""
    
    # Verify the update
    docker exec samurai-dojo-neo4j cypher-shell -u "${NEO4J_USER}" -p "${NEO4J_PASSWORD}" \
        "MATCH (p:Product) RETURN count(p) AS total, count(p.aws_config) AS with_config"
    
    echo ""
    echo "✅ Update complete!"
    echo ""
    echo "🚀 Next steps:"
    echo "   1. Test product deployment from frontend"
    echo "   2. Verify AWS config is showing in ProductDeploymentDialog"
    echo ""
else
    echo ""
    echo "❌ Update failed!"
    exit 1
fi

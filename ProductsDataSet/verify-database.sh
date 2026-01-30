#!/bin/bash

echo "=========================================="
echo "  Neo4j Database Verification"
echo "=========================================="
echo ""

echo "1. Testing Connection..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "RETURN 1 AS test;" 2>&1 | grep -q "test" && echo "✅ Connection successful" || echo "❌ Connection failed"
echo ""

echo "2. Counting Nodes by Type..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH (n) RETURN labels(n)[0] AS Type, count(n) AS Count ORDER BY Count DESC;"
echo ""

echo "3. Listing All Products..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH (p:Product) RETURN p.name AS Product, p.vendor AS Vendor, p.tier AS Tier, p.rating AS Rating ORDER BY p.rating DESC;"
echo ""

echo "4. Products by Category..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH (p:Product)-[:BELONGS_TO]->(c:Category) RETURN c.name AS Category, count(p) AS Products ORDER BY Products DESC;"
echo ""

echo "5. Products with AWS Deployment..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH (p:Product)-[:DEPLOYED_AS]->(a:AWSConfig) RETURN p.name AS Product, a.service_type AS Type, a.instance_type AS Instance LIMIT 10;"
echo ""

echo "6. Use Cases Coverage..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH (u:UseCase)<-[:SOLVES]-(p:Product) RETURN u.name AS UseCase, count(p) AS ProductCount ORDER BY ProductCount DESC;"
echo ""

echo "7. Total Relationships..."
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "MATCH ()-[r]->() RETURN type(r) AS RelationType, count(r) AS Count ORDER BY Count DESC;"
echo ""

echo "=========================================="
echo "  Verification Complete!"
echo "=========================================="

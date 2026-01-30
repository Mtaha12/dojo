#!/bin/bash

# Quick test queries for Neo4j database

echo "=========================================="
echo "  Neo4j Quick Tests"
echo "=========================================="
echo ""

echo "TEST 1: Get CrowdStrike Falcon Full Details"
echo "============================================"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product {name: 'CrowdStrike Falcon'})
   OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
   OPTIONAL MATCH (p)-[:DEPLOYED_AS]->(a:AWSConfig)
   RETURN p.name AS Product,
          p.description AS Description,
          p.rating AS Rating,
          p.starting_price AS Price,
          collect(DISTINCT f.name) AS Features,
          a.service_type AS DeploymentType,
          a.instance_type AS InstanceType;"
echo ""

echo "TEST 2: Products for Ransomware Protection"
echo "==========================================="
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product)-[:SOLVES]->(u:UseCase {name: 'Ransomware Protection'})
   RETURN p.name AS Product, p.vendor AS Vendor, p.rating AS Rating
   ORDER BY p.rating DESC;"
echo ""

echo "TEST 3: All EDR Products"
echo "========================"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: 'Endpoint Detection & Response'})
   RETURN p.name AS Product, p.vendor AS Vendor, p.starting_price AS Price
   ORDER BY p.rating DESC;"
echo ""

echo "TEST 4: Products Under $100/month"
echo "=================================="
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product)
   WHERE p.starting_price < 100
   RETURN p.name AS Product, p.starting_price AS Price, p.category AS Category
   ORDER BY p.starting_price ASC;"
echo ""

echo "TEST 5: Products with EKS Deployment"
echo "====================================="
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product)-[:DEPLOYED_AS]->(a:AWSConfig {service_type: 'eks'})
   RETURN p.name AS Product, a.helm_chart AS HelmChart;"
echo ""

echo "TEST 6: Search for 'security'"
echo "=============================="
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product)
   WHERE p.name CONTAINS 'Security' OR p.description CONTAINS 'security'
   RETURN p.name AS Product, p.vendor AS Vendor
   LIMIT 5;"
echo ""

echo "=========================================="
echo "  Tests Complete!"
echo "=========================================="

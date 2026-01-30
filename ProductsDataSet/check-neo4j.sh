#!/bin/bash

# Quick Neo4j health check

echo "🔍 Neo4j Health Check"
echo "====================="
echo ""

# Check container status
echo "Container Status:"
docker ps --filter name=samurai-dojo-neo4j --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" || echo "❌ Container not running"
echo ""

# Check connection
echo "Database Connection:"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! "RETURN 'Connected' AS status;" 2>/dev/null && echo "✅ Connection successful" || echo "❌ Cannot connect"
echo ""

# Quick stats
echo "Database Stats:"
docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (n) 
   RETURN count(n) AS TotalNodes;" 2>/dev/null

docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH ()-[r]->() 
   RETURN count(r) AS TotalRelationships;" 2>/dev/null

docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! \
  "MATCH (p:Product) 
   RETURN count(p) AS TotalProducts;" 2>/dev/null
echo ""

# Check logs for errors
echo "Recent Logs (last 10 lines):"
docker logs samurai-dojo-neo4j --tail 10 2>&1 | grep -E "(ERROR|WARN|Started)" || docker logs samurai-dojo-neo4j --tail 10
echo ""

echo "✅ Health check complete!"
echo ""
echo "Access Neo4j Browser at: http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):7474"
echo "Username: neo4j"
echo "Password: SamurAIDojo2025!"

#!/bin/bash

# Script to verify Neo4j connection and data

echo "🔍 Verifying Neo4j Setup..."
echo ""

cd /home/ec2-user/The-SamurAI-Dojo

# Check if Neo4j container is running
echo "📋 Container Status:"
if docker ps | grep -q "samurai-dojo-neo4j"; then
  echo "✅ Neo4j container is running"
  docker ps | grep neo4j | awk '{print "   Container:", $NF, "- Status:", $5, $6, $7}'
else
  echo "❌ Neo4j container is NOT running"
  echo ""
  echo "Start it with:"
  echo "  cd /home/ec2-user/The-SamurAI-Dojo"
  echo "  ./rebuildhttps.sh"
  exit 1
fi

echo ""

# Check volumes
echo "💾 Data Volumes:"
docker volume ls | grep neo4j | while read line; do
  echo "   ✅ $line"
done

echo ""

# Check Neo4j logs
echo "📝 Neo4j Logs (last 10 lines):"
docker logs samurai-dojo-neo4j --tail 10 2>&1 | grep -E "Started|Bolt|HTTP|Error|WARNING" || echo "   No critical messages"

echo ""

# Get Neo4j connection info
echo "🔗 Connection Information:"
NEO4J_URI=$(grep NEO4J_URI backend/.env | cut -d '=' -f2 | tr -d '"' | tr -d "'")
NEO4J_USER=$(grep NEO4J_USER backend/.env | cut -d '=' -f2 | tr -d '"' | tr -d "'")
NEO4J_PASSWORD=$(grep NEO4J_PASSWORD backend/.env | cut -d '=' -f2 | tr -d '"' | tr -d "'")

echo "   URI: $NEO4J_URI"
echo "   User: $NEO4J_USER"
echo "   Password: ${NEO4J_PASSWORD:0:3}***${NEO4J_PASSWORD: -3}"

echo ""

# Test connection from backend
echo "🧪 Testing Backend Connection:"
docker exec samurai-dojo-backend node -e "
const neo4j = require('neo4j-driver');
const uri = process.env.NEO4J_URI;
const user = process.env.NEO4J_USER;
const password = process.env.NEO4J_PASSWORD;

const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

(async () => {
  try {
    const session = driver.session();
    const result = await session.run('MATCH (n) RETURN count(n) as count');
    const count = result.records[0].get('count').toNumber();
    console.log('   ✅ Connection successful');
    console.log('   📊 Total nodes in database:', count);
    
    // Count products
    const productResult = await session.run('MATCH (p:Product) RETURN count(p) as count');
    const productCount = productResult.records[0].get('count').toNumber();
    console.log('   🛡️  Products in database:', productCount);
    
    await session.close();
    await driver.close();
  } catch (error) {
    console.log('   ❌ Connection failed:', error.message);
    process.exit(1);
  }
})();
" 2>&1

echo ""

# Check backend logs
echo "📋 Backend Neo4j Connection Status:"
docker logs samurai-dojo-backend --tail 30 | grep -E "Neo4j|neo4j" || echo "   No Neo4j messages in recent logs"

echo ""
echo "✅ Verification complete!"
echo ""
echo "🌐 Access Neo4j Browser:"
echo "   http://$(curl -s ifconfig.me):7474"
echo "   Username: $NEO4J_USER"
echo "   Password: $NEO4J_PASSWORD"
echo ""

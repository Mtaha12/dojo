"""
Neo4j Database Test Script
Tests connection, schema, and premium products data
"""

from neo4j import GraphDatabase
import os
import json
from typing import List, Dict, Any

class Neo4jTester:
    def __init__(self, uri: str, user: str, password: str):
        """Initialize Neo4j connection"""
        self.driver = GraphDatabase.driver(uri, auth=(user, password))
        
    def close(self):
        """Close the connection"""
        self.driver.close()
    
    def test_connection(self) -> bool:
        """Test if Neo4j connection is working"""
        try:
            with self.driver.session() as session:
                result = session.run("RETURN 1 AS num")
                record = result.single()
                if record and record["num"] == 1:
                    print("✅ Neo4j connection successful!")
                    return True
                else:
                    print("❌ Neo4j connection failed")
                    return False
        except Exception as e:
            print(f"❌ Connection error: {e}")
            return False
    
    def get_database_info(self) -> Dict[str, Any]:
        """Get database statistics"""
        with self.driver.session() as session:
            # Count nodes by label
            node_counts = session.run("""
                CALL db.labels() YIELD label
                CALL apoc.cypher.run('MATCH (n:' + label + ') RETURN count(n) as count', {})
                YIELD value
                RETURN label, value.count as count
            """).data()
            
            # Count relationships
            rel_count = session.run("MATCH ()-[r]->() RETURN count(r) AS count").single()["count"]
            
            # List constraints
            constraints = session.run("SHOW CONSTRAINTS").data()
            
            # List indexes
            indexes = session.run("SHOW INDEXES").data()
            
            return {
                "node_counts": node_counts,
                "relationship_count": rel_count,
                "constraints": len(constraints),
                "indexes": len(indexes)
            }
    
    def get_all_products(self) -> List[Dict[str, Any]]:
        """Get all products from database"""
        with self.driver.session() as session:
            result = session.run("""
                MATCH (p:Product)
                OPTIONAL MATCH (p)-[:BELONGS_TO]->(c:Category)
                OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
                OPTIONAL MATCH (p)-[:DEPLOYED_AS]->(a:AWSConfig)
                RETURN p.product_id AS id,
                       p.name AS name,
                       p.vendor AS vendor,
                       p.tier AS tier,
                       p.rating AS rating,
                       p.starting_price AS price,
                       c.name AS category,
                       collect(DISTINCT f.name) AS features,
                       a.service_type AS deployment_type
                ORDER BY p.rating DESC
            """)
            return [dict(record) for record in result]
    
    def get_products_by_category(self, category: str) -> List[Dict[str, Any]]:
        """Get products by category"""
        with self.driver.session() as session:
            result = session.run("""
                MATCH (p:Product)-[:BELONGS_TO]->(c:Category {name: $category})
                RETURN p.name AS name,
                       p.vendor AS vendor,
                       p.description AS description,
                       p.rating AS rating
                ORDER BY p.rating DESC
            """, category=category)
            return [dict(record) for record in result]
    
    def get_products_for_usecase(self, usecase: str) -> List[Dict[str, Any]]:
        """Get products that solve a specific use case"""
        with self.driver.session() as session:
            result = session.run("""
                MATCH (p:Product)-[:SOLVES]->(u:UseCase {name: $usecase})
                OPTIONAL MATCH (p)-[:BELONGS_TO]->(c:Category)
                RETURN p.name AS name,
                       p.vendor AS vendor,
                       c.name AS category,
                       p.rating AS rating,
                       p.starting_price AS price
                ORDER BY p.rating DESC
            """, usecase=usecase)
            return [dict(record) for record in result]
    
    def search_products(self, query: str) -> List[Dict[str, Any]]:
        """Full-text search for products"""
        with self.driver.session() as session:
            try:
                result = session.run("""
                    CALL db.index.fulltext.queryNodes("product_search", $query)
                    YIELD node, score
                    OPTIONAL MATCH (node)-[:BELONGS_TO]->(c:Category)
                    RETURN node.name AS name,
                           node.vendor AS vendor,
                           node.description AS description,
                           c.name AS category,
                           score
                    ORDER BY score DESC
                    LIMIT 10
                """, query=query)
                return [dict(record) for record in result]
            except Exception as e:
                print(f"⚠️  Full-text search not available: {e}")
                # Fallback to CONTAINS search
                result = session.run("""
                    MATCH (p:Product)
                    WHERE p.name CONTAINS $query 
                       OR p.description CONTAINS $query
                       OR p.vendor CONTAINS $query
                    OPTIONAL MATCH (p)-[:BELONGS_TO]->(c:Category)
                    RETURN p.name AS name,
                           p.vendor AS vendor,
                           p.description AS description,
                           c.name AS category
                    LIMIT 10
                """, query=query)
                return [dict(record) for record in result]
    
    def get_product_with_deployment(self, product_name: str) -> Dict[str, Any]:
        """Get product with AWS deployment configuration"""
        with self.driver.session() as session:
            result = session.run("""
                MATCH (p:Product {name: $product_name})
                OPTIONAL MATCH (p)-[:DEPLOYED_AS]->(a:AWSConfig)
                OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
                RETURN p.product_id AS id,
                       p.name AS name,
                       p.vendor AS vendor,
                       p.description AS description,
                       p.tier AS tier,
                       p.rating AS rating,
                       p.starting_price AS price,
                       p.deployment_time AS deployment_time,
                       collect(DISTINCT {
                           name: f.name,
                           description: f.description,
                           category: f.category
                       }) AS features,
                       {
                           service_type: a.service_type,
                           ami_id: a.ami_id,
                           instance_type: a.instance_type,
                           min_cpu: a.min_cpu,
                           min_ram: a.min_ram,
                           min_storage: a.min_storage,
                           installation_script: a.installation_script,
                           docker_image: a.docker_image,
                           k8s_support: a.k8s_support,
                           helm_chart: a.helm_chart
                       } AS aws_deployment
            """, product_name=product_name).single()
            
            return dict(result) if result else None


def print_section(title: str):
    """Print a section header"""
    print(f"\n{'='*60}")
    print(f"  {title}")
    print(f"{'='*60}\n")


def main():
    """Main test function"""
    # Load configuration from environment
    NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
    NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
    NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "password")
    
    print("🔍 Neo4j Database Test")
    print(f"URI: {NEO4J_URI}")
    print(f"User: {NEO4J_USER}")
    
    # Initialize tester
    tester = Neo4jTester(NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD)
    
    try:
        # Test connection
        print_section("1. Connection Test")
        if not tester.test_connection():
            print("❌ Cannot proceed without connection")
            return
        
        # Get database info
        print_section("2. Database Statistics")
        info = tester.get_database_info()
        print(f"Node Counts:")
        for item in info["node_counts"]:
            print(f"  - {item['label']}: {item['count']}")
        print(f"\nTotal Relationships: {info['relationship_count']}")
        print(f"Constraints: {info['constraints']}")
        print(f"Indexes: {info['indexes']}")
        
        # Get all products
        print_section("3. All Premium Products")
        products = tester.get_all_products()
        print(f"Found {len(products)} products:\n")
        for p in products:
            features_str = ", ".join(p['features'][:3]) if p['features'] else "N/A"
            print(f"  📦 {p['name']} ({p['vendor']})")
            print(f"     Category: {p['category']}")
            print(f"     Tier: {p['tier']} | Rating: {p['rating']}/5.0")
            print(f"     Price: ${p['price']}/month")
            print(f"     Deployment: {p['deployment_type']}")
            print(f"     Top Features: {features_str}")
            print()
        
        # Get products by category
        print_section("4. EDR Products")
        edr_products = tester.get_products_by_category("Endpoint Detection & Response")
        for p in edr_products:
            print(f"  ✓ {p['name']} by {p['vendor']} - Rating: {p['rating']}/5.0")
        
        # Get products for use case
        print_section("5. Ransomware Protection Solutions")
        ransomware_products = tester.get_products_for_usecase("Ransomware Protection")
        for p in ransomware_products:
            print(f"  🛡️  {p['name']} ({p['category']}) - ${p['price']}/month")
        
        # Search products
        print_section("6. Search Test: 'endpoint security'")
        search_results = tester.search_products("endpoint security")
        for r in search_results:
            print(f"  🔍 {r['name']} - {r['category']}")
            print(f"     {r['description'][:100]}...")
            print()
        
        # Get product with deployment config
        print_section("7. CrowdStrike Falcon - Full Details")
        crowdstrike = tester.get_product_with_deployment("CrowdStrike Falcon")
        if crowdstrike:
            print(f"Product: {crowdstrike['name']}")
            print(f"Vendor: {crowdstrike['vendor']}")
            print(f"Description: {crowdstrike['description']}")
            print(f"Rating: {crowdstrike['rating']}/5.0")
            print(f"Deployment Time: {crowdstrike['deployment_time']}")
            print(f"\nFeatures:")
            for f in crowdstrike['features'][:5]:
                if f['name']:
                    print(f"  - {f['name']}: {f['description']}")
            print(f"\nAWS Deployment:")
            aws = crowdstrike['aws_deployment']
            print(f"  Service Type: {aws['service_type']}")
            print(f"  Instance Type: {aws['instance_type']}")
            print(f"  CPU: {aws['min_cpu']} cores")
            print(f"  RAM: {aws['min_ram']} GB")
            print(f"  Storage: {aws['min_storage']} GB")
            print(f"  Docker Image: {aws['docker_image']}")
            print(f"  K8s Support: {aws['k8s_support']}")
        
        print_section("✅ All Tests Complete")
        print("Neo4j database is ready for production use!")
        
    except Exception as e:
        print(f"\n❌ Error during testing: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        tester.close()


if __name__ == "__main__":
    main()

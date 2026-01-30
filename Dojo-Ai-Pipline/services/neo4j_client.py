"""
Neo4j Product Database Client
Handles all product data queries for AI recommendations
"""

from neo4j import GraphDatabase
import os
from typing import List, Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)


class Neo4jProductDB:
    """Neo4j database client for premium product management"""
    
    def __init__(self):
        """Initialize Neo4j connection"""
        self.uri = os.getenv("NEO4J_URI", "bolt://samurai-dojo-neo4j:7687")
        self.user = os.getenv("NEO4J_USER", "neo4j")
        self.password = os.getenv("NEO4J_PASSWORD", "SamurAIDojo2025!")
        
        try:
            self.driver = GraphDatabase.driver(
                self.uri,
                auth=(self.user, self.password),
                max_connection_lifetime=3600,
                max_connection_pool_size=50,
                connection_acquisition_timeout=60
            )
            logger.info(f"✅ Connected to Neo4j at {self.uri}")
        except Exception as e:
            logger.error(f"❌ Neo4j connection failed: {e}")
            raise
    
    def close(self):
        """Close the Neo4j connection"""
        if self.driver:
            self.driver.close()
            logger.info("Neo4j connection closed")
    
    def test_connection(self) -> bool:
        """Test if Neo4j connection is working"""
        try:
            with self.driver.session() as session:
                result = session.run("RETURN 1 AS num")
                return result.single()["num"] == 1
        except Exception as e:
            logger.error(f"Connection test failed: {e}")
            return False
    
    def search_products(
        self,
        query: str = None,
        category: str = None,
        max_price: float = None,
        use_case: str = None,
        tier: str = None,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        """
        Search products based on multiple criteria
        
        Args:
            query: Search query (matches name, description, vendor)
            category: Product category filter
            max_price: Maximum price filter
            use_case: Use case filter
            tier: Product tier (premium, enterprise, standard)
            limit: Maximum results to return
            
        Returns:
            List of product dictionaries with full details
        """
        with self.driver.session() as session:
            cypher = """
                MATCH (p:Product)
                WHERE ($query IS NULL OR 
                       toLower(p.name) CONTAINS toLower($query) OR 
                       toLower(p.description) CONTAINS toLower($query) OR
                       toLower(p.vendor) CONTAINS toLower($query))
            """
            
            params = {
                "query": query,
                "category": category,
                "max_price": max_price,
                "use_case": use_case,
                "tier": tier,
                "limit": limit
            }
            
            # Add category filter
            if category:
                cypher += """
                    AND EXISTS {
                        MATCH (p)-[:BELONGS_TO]->(c:Category)
                        WHERE c.name = $category OR c.type = $category
                    }
                """
            
            # Add price filter
            if max_price:
                cypher += " AND p.starting_price <= $max_price "
            
            # Add use case filter
            if use_case:
                cypher += """
                    AND EXISTS {
                        MATCH (p)-[:SOLVES]->(u:UseCase)
                        WHERE u.name = $use_case
                    }
                """
            
            # Add tier filter
            if tier:
                cypher += " AND p.tier = $tier "
            
            # Get related data
            cypher += """
                OPTIONAL MATCH (p)-[:BELONGS_TO]->(cat:Category)
                OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
                OPTIONAL MATCH (p)-[:DEPLOYED_AS]->(a:AWSConfig)
                OPTIONAL MATCH (p)-[:SOLVES]->(u:UseCase)
                RETURN p.product_id AS id,
                       p.name AS name,
                       p.vendor AS vendor,
                       p.description AS description,
                       p.tier AS tier,
                       p.category AS category_type,
                       p.rating AS rating,
                       p.starting_price AS price,
                       p.pricing_model AS pricing_model,
                       p.deployment_time AS deployment_time,
                       p.difficulty AS difficulty,
                       p.support_level AS support_level,
                       cat.name AS category,
                       collect(DISTINCT {
                           name: f.name,
                           description: f.description,
                           category: f.category
                       }) AS features,
                       collect(DISTINCT u.name) AS use_cases,
                       a AS aws_config
                ORDER BY p.rating DESC, p.name ASC
                LIMIT $limit
            """
            
            try:
                result = session.run(cypher, **params)
                products = []
                
                for record in result:
                    product = {
                        "id": record["id"],
                        "name": record["name"],
                        "vendor": record["vendor"],
                        "description": record["description"],
                        "tier": record["tier"],
                        "category": record["category"] or record["category_type"],
                        "rating": float(record["rating"]) if record["rating"] else 0.0,
                        "price": float(record["price"]) if record["price"] else 0.0,
                        "pricing_model": record["pricing_model"],
                        "deployment_time": record["deployment_time"],
                        "difficulty": record["difficulty"],
                        "support_level": record["support_level"],
                        "features": [f for f in record["features"] if f.get("name")],
                        "use_cases": [u for u in record["use_cases"] if u],
                        "aws_config": dict(record["aws_config"]) if record["aws_config"] else None
                    }
                    products.append(product)
                
                logger.info(f"Found {len(products)} products for query: {query}")
                return products
                
            except Exception as e:
                logger.error(f"Product search error: {e}")
                return []
    
    def get_product_by_id(self, product_id: str) -> Optional[Dict[str, Any]]:
        """Get full product details by ID"""
        with self.driver.session() as session:
            cypher = """
                MATCH (p:Product {product_id: $product_id})
                OPTIONAL MATCH (p)-[:BELONGS_TO]->(c:Category)
                OPTIONAL MATCH (p)-[:HAS_FEATURE]->(f:Feature)
                OPTIONAL MATCH (p)-[:DEPLOYED_AS]->(a:AWSConfig)
                OPTIONAL MATCH (p)-[:INTEGRATES_WITH]->(i:Integration)
                OPTIONAL MATCH (p)-[:SOLVES]->(u:UseCase)
                RETURN p,
                       c.name AS category,
                       collect(DISTINCT f) AS features,
                       a AS aws_config,
                       collect(DISTINCT i.name) AS integrations,
                       collect(DISTINCT u.name) AS use_cases
            """
            
            try:
                result = session.run(cypher, product_id=product_id).single()
                
                if not result:
                    return None
                
                product_node = dict(result["p"])
                product = {
                    **product_node,
                    "category": result["category"],
                    "features": [dict(f) for f in result["features"] if f],
                    "aws_config": dict(result["aws_config"]) if result["aws_config"] else None,
                    "integrations": [i for i in result["integrations"] if i],
                    "use_cases": [u for u in result["use_cases"] if u]
                }
                
                return product
                
            except Exception as e:
                logger.error(f"Get product by ID error: {e}")
                return None
    
    def get_all_categories(self) -> List[Dict[str, Any]]:
        """Get all product categories"""
        with self.driver.session() as session:
            cypher = """
                MATCH (c:Category)
                OPTIONAL MATCH (c)<-[:BELONGS_TO]-(p:Product)
                RETURN c.name AS name,
                       c.type AS type,
                       c.description AS description,
                       c.icon AS icon,
                       count(p) AS product_count
                ORDER BY product_count DESC
            """
            
            try:
                result = session.run(cypher)
                return [dict(record) for record in result]
            except Exception as e:
                logger.error(f"Get categories error: {e}")
                return []
    
    def get_all_use_cases(self) -> List[Dict[str, Any]]:
        """Get all security use cases"""
        with self.driver.session() as session:
            cypher = """
                MATCH (u:UseCase)
                OPTIONAL MATCH (u)<-[:SOLVES]-(p:Product)
                RETURN u.usecase_id AS id,
                       u.name AS name,
                       u.description AS description,
                       u.severity AS severity,
                       count(p) AS product_count
                ORDER BY product_count DESC
            """
            
            try:
                result = session.run(cypher)
                return [dict(record) for record in result]
            except Exception as e:
                logger.error(f"Get use cases error: {e}")
                return []
    
    def get_recommendations(
        self,
        user_prompt: str,
        budget: str = "medium",
        use_case: str = None,
        limit: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Get AI-powered product recommendations based on user needs
        
        Args:
            user_prompt: User's search query or requirements
            budget: Budget category (low, medium, high, enterprise)
            use_case: Specific security use case
            limit: Maximum products to return
            
        Returns:
            List of recommended products
        """
        # Budget to price mapping
        budget_map = {
            "low": 50.0,
            "medium": 500.0,
            "high": 2000.0,
            "enterprise": 10000.0
        }
        
        max_price = budget_map.get(budget.lower(), 10000.0)
        
        # Extract category from prompt if possible
        category = None
        prompt_lower = user_prompt.lower()
        
        if any(word in prompt_lower for word in ["endpoint", "edr", "antivirus", "malware"]):
            category = "EDR"
        elif any(word in prompt_lower for word in ["siem", "log", "event", "monitoring"]):
            category = "SIEM"
        elif any(word in prompt_lower for word in ["firewall", "network", "ngfw"]):
            category = "Firewall"
        elif any(word in prompt_lower for word in ["cloud", "cspm", "container"]):
            category = "CSPM"
        elif any(word in prompt_lower for word in ["identity", "iam", "access", "sso"]):
            category = "IAM"
        
        return self.search_products(
            query=user_prompt,
            category=category,
            max_price=max_price,
            use_case=use_case,
            limit=limit
        )
    
    def get_database_stats(self) -> Dict[str, Any]:
        """Get database statistics"""
        with self.driver.session() as session:
            try:
                # Total nodes
                total_nodes = session.run("MATCH (n) RETURN count(n) AS count").single()["count"]
                
                # Nodes by type
                node_types = session.run("""
                    MATCH (n)
                    RETURN labels(n)[0] AS type, count(n) AS count
                    ORDER BY count DESC
                """).data()
                
                # Total products
                total_products = session.run("""
                    MATCH (p:Product)
                    RETURN count(p) AS count
                """).single()["count"]
                
                # Products by category
                products_by_category = session.run("""
                    MATCH (p:Product)-[:BELONGS_TO]->(c:Category)
                    RETURN c.name AS category, count(p) AS count
                    ORDER BY count DESC
                """).data()
                
                return {
                    "total_nodes": total_nodes,
                    "total_products": total_products,
                    "node_types": node_types,
                    "products_by_category": products_by_category,
                    "status": "healthy"
                }
                
            except Exception as e:
                logger.error(f"Get stats error: {e}")
                return {"status": "error", "error": str(e)}


# Global instance
_neo4j_db = None

def get_neo4j_db() -> Neo4jProductDB:
    """Get or create Neo4j database instance"""
    global _neo4j_db
    if _neo4j_db is None:
        _neo4j_db = Neo4jProductDB()
    return _neo4j_db

def close_neo4j_db():
    """Close Neo4j database connection"""
    global _neo4j_db
    if _neo4j_db:
        _neo4j_db.close()
        _neo4j_db = None

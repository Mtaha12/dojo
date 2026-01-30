"""
Neo4j Client V2 for AI Pipeline
Updated for AWS Gateway format
"""

import os
from typing import List, Dict, Any, Optional
from neo4j import GraphDatabase, basic_auth
import logging

logger = logging.getLogger(__name__)


class Neo4jClientV2:
    """Neo4j client for AWS Gateway format products"""
    
    def __init__(self):
        self.driver = None
        self.connected = False
        
    def connect(self):
        """Connect to Neo4j"""
        try:
            uri = os.getenv('NEO4J_URI', 'bolt://localhost:7687')
            user = os.getenv('NEO4J_USER', 'neo4j')
            password = os.getenv('NEO4J_PASSWORD', 'password')
            
            self.driver = GraphDatabase.driver(uri, auth=basic_auth(user, password))
            
            # Test connection
            with self.driver.session() as session:
                session.run("RETURN 1")
            
            self.connected = True
            logger.info("✅ Neo4j V2 connected successfully")
            return True
            
        except Exception as e:
            logger.error(f"❌ Neo4j V2 connection failed: {str(e)}")
            self.connected = False
            raise
    
    def close(self):
        """Close connection"""
        if self.driver:
            self.driver.close()
            self.connected = False
            logger.info("Neo4j V2 connection closed")
    
    def search_products_ai(self, prompt: str, requirements: Dict[str, Any]) -> List[Dict]:
        """
        AI-powered product search using requirements
        
        Args:
            prompt: User's natural language prompt
            requirements: Extracted requirements (use_case, budget, platform, etc.)
        
        Returns:
            List of recommended products with relevance scores
        """
        with self.driver.session() as session:
            # Extract requirements
            use_case = requirements.get('use_case', '')
            budget = requirements.get('budget', 'medium')
            platform = requirements.get('platform', 'ec2')
            keywords = requirements.get('keywords', [])
            ideal_for = requirements.get('ideal_for', '')
            
            # Build scoring query
            query = """
            MATCH (p:Product)
            WITH p,
              // Score based on use case match
              CASE
                WHEN $use_case <> '' AND ANY(uc IN p.use_cases WHERE toLower(uc) CONTAINS toLower($use_case)) THEN 3
                ELSE 0
              END +
              // Score based on budget/cost tier
              CASE
                WHEN $budget = p.cost_tier THEN 2
                WHEN $budget = 'low' AND p.cost_tier IN ['low', 'medium'] THEN 1
                WHEN $budget = 'high' AND p.cost_tier IN ['medium', 'high'] THEN 1
                ELSE 0
              END +
              // Score based on platform support
              CASE
                WHEN $platform IN p.supported_platforms THEN 2
                ELSE 0
              END +
              // Score based on keyword matches
              CASE
                WHEN SIZE($keywords) > 0 AND ANY(kw IN $keywords WHERE kw IN p.keyword_triggers) THEN 2
                WHEN SIZE($keywords) > 0 AND ANY(kw IN $keywords WHERE kw IN p.tags) THEN 1
                ELSE 0
              END +
              // Score based on ideal customer profile
              CASE
                WHEN $ideal_for <> '' AND $ideal_for IN p.ideal_for THEN 1
                ELSE 0
              END AS relevance_score
            WHERE relevance_score > 0
            RETURN p, relevance_score
            ORDER BY relevance_score DESC, p.name
            LIMIT 10
            """
            
            result = session.run(query, {
                'use_case': use_case,
                'budget': budget,
                'platform': platform,
                'keywords': keywords,
                'ideal_for': ideal_for
            })
            
            products = []
            for record in result:
                product = dict(record['p'])
                relevance_score = record['relevance_score']
                
                products.append({
                    **self._format_product(product),
                    'relevance_score': relevance_score,
                    'match_quality': self._get_match_quality(relevance_score),
                    'recommendation_reason': self._generate_reason(product, requirements)
                })
            
            return products
    
    def get_product_by_id(self, product_id: int) -> Optional[Dict]:
        """Get product by ID"""
        with self.driver.session() as session:
            result = session.run(
                "MATCH (p:Product {product_id: $product_id}) RETURN p",
                {'product_id': product_id}
            )
            
            record = result.single()
            if not record:
                return None
            
            return self._format_product(dict(record['p']))
    
    def get_products_by_category(self, category: str, limit: int = 20) -> List[Dict]:
        """Get products by category"""
        with self.driver.session() as session:
            result = session.run(
                """
                MATCH (p:Product)
                WHERE toLower(p.category) CONTAINS toLower($category)
                RETURN p
                ORDER BY p.name
                LIMIT $limit
                """,
                {'category': category, 'limit': limit}
            )
            
            return [self._format_product(dict(record['p'])) for record in result]
    
    def get_products_by_cost_tier(self, cost_tier: str, limit: int = 20) -> List[Dict]:
        """Get products by cost tier"""
        with self.driver.session() as session:
            result = session.run(
                """
                MATCH (p:Product {cost_tier: $cost_tier})
                RETURN p
                ORDER BY p.name
                LIMIT $limit
                """,
                {'cost_tier': cost_tier, 'limit': limit}
            )
            
            return [self._format_product(dict(record['p'])) for record in result]
    
    def get_products_by_platform(self, platform: str, limit: int = 20) -> List[Dict]:
        """Get products supporting specific platform"""
        with self.driver.session() as session:
            result = session.run(
                """
                MATCH (p:Product)
                WHERE $platform IN p.supported_platforms
                RETURN p
                ORDER BY p.name
                LIMIT $limit
                """,
                {'platform': platform, 'limit': limit}
            )
            
            return [self._format_product(dict(record['p'])) for record in result]
    
    def get_alternatives(self, product_id: int) -> List[Dict]:
        """Get alternative products"""
        with self.driver.session() as session:
            # Get the product's alternatives list
            result = session.run(
                """
                MATCH (p:Product {product_id: $product_id})
                RETURN p.alternatives AS alternatives
                """,
                {'product_id': product_id}
            )
            
            record = result.single()
            if not record or not record['alternatives']:
                return []
            
            alternative_names = record['alternatives']
            
            # Find products matching those names
            result = session.run(
                """
                MATCH (p:Product)
                WHERE p.name IN $names
                RETURN p
                ORDER BY p.name
                """,
                {'names': alternative_names}
            )
            
            return [self._format_product(dict(record['p'])) for record in result]
    
    def get_database_stats(self) -> Dict:
        """Get database statistics"""
        with self.driver.session() as session:
            result = session.run("""
                MATCH (p:Product)
                RETURN 
                  count(p) AS total_products,
                  count(DISTINCT p.category) AS total_categories,
                  count(DISTINCT p.vendor) AS total_vendors,
                  count(DISTINCT p.cost_tier) AS total_cost_tiers
            """)
            
            record = result.single()
            return {
                'total_products': record['total_products'],
                'total_categories': record['total_categories'],
                'total_vendors': record['total_vendors'],
                'total_cost_tiers': record['total_cost_tiers']
            }
    
    def _format_product(self, product: Dict) -> Dict:
        """Format product for API response"""
        # Parse eks_compatibility from JSON string
        eks_compatibility = {}
        if 'eks_compatibility_json' in product:
            try:
                import json
                eks_compatibility = json.loads(product['eks_compatibility_json'])
            except (ValueError, TypeError) as e:
                print(f"Warning: Failed to parse eks_compatibility_json: {e}")
        
        return {
            'product_id': product.get('product_id'),
            'name': product.get('name'),
            'vendor': product.get('vendor'),
            'category': product.get('category'),
            'short_description': product.get('short_description'),
            'tags': product.get('tags', []),
            'use_cases': product.get('use_cases', []),
            'cost_tier': product.get('cost_tier'),
            'cost_explanation': product.get('cost_explanation'),
            'supported_platforms': product.get('supported_platforms', []),
            'eks_compatibility': eks_compatibility,
            'ideal_for': product.get('ideal_for', []),
            'strengths': product.get('strengths', []),
            'weaknesses': product.get('weaknesses', []),
            'keyword_triggers': product.get('keyword_triggers', []),
            'alternatives': product.get('alternatives', []),
            'decision_rationale': product.get('decision_rationale'),
            'example_outcome': product.get('example_outcome'),
            'logo': product.get('logo'),
            'official_website': product.get('official_website'),
            'documentation_url': product.get('documentation_url')
        }
    
    def _get_match_quality(self, score: int) -> str:
        """Get match quality label"""
        if score >= 5:
            return 'excellent'
        elif score >= 3:
            return 'good'
        elif score >= 2:
            return 'moderate'
        else:
            return 'low'
    
    def _generate_reason(self, product: Dict, requirements: Dict) -> str:
        """Generate recommendation reason"""
        reasons = []
        
        use_case = requirements.get('use_case', '')
        if use_case and any(use_case.lower() in uc.lower() for uc in product.get('use_cases', [])):
            reasons.append(f"matches your {use_case} requirement")
        
        budget = requirements.get('budget', '')
        if budget and budget == product.get('cost_tier'):
            reasons.append(f"fits your {budget} budget")
        
        platform = requirements.get('platform', '')
        if platform and platform in product.get('supported_platforms', []):
            reasons.append(f"supports {platform} deployment")
        
        if not reasons:
            reasons.append("matches your requirements")
        
        return f"Recommended because it {', '.join(reasons)}"


# Singleton instance
neo4j_client_v2 = Neo4jClientV2()

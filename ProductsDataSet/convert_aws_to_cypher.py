#!/usr/bin/env python3
"""
Convert AWS-formatted dataset to Neo4j Cypher
Simplified schema matching AWS Gateway requirements
"""

import json
import re


def escape_string(s):
    """Escape strings for Cypher"""
    if not s:
        return ""
    s = str(s).replace("\\", "\\\\").replace("'", "\\'").replace('"', '\\"')
    s = re.sub(r'[\n\r\t]', ' ', s)
    return s


def escape_list(lst):
    """Convert Python list to Cypher list"""
    if not lst:
        return "[]"
    escaped = [f"'{escape_string(item)}'" for item in lst]
    return "[" + ", ".join(escaped) + "]"


def dict_to_json_string(d):
    """Convert Python dict to JSON string for Neo4j storage"""
    if not d:
        return ""
    # Convert to JSON string and escape for Cypher
    json_str = json.dumps(d, ensure_ascii=False)
    return escape_string(json_str)


def create_product_node(product):
    """Create product node in simplified format"""
    product_id = product['product_id']
    
    # Build property string
    props = []
    props.append(f"product_id: {product_id}")
    props.append(f"name: '{escape_string(product['name'])}'")
    props.append(f"vendor: '{escape_string(product['vendor'])}'")
    props.append(f"category: '{escape_string(product['category'])}'")
    props.append(f"short_description: '{escape_string(product['short_description'])}'")
    props.append(f"tags: {escape_list(product.get('tags', []))}")
    props.append(f"use_cases: {escape_list(product.get('use_cases', []))}")
    props.append(f"cost_tier: '{product['cost_tier']}'")
    props.append(f"cost_explanation: '{escape_string(product['cost_explanation'])}'")
    props.append(f"supported_platforms: {escape_list(product.get('supported_platforms', []))}")
    
    # EKS compatibility as JSON string (Neo4j doesn't support nested maps)
    eks = product.get('eks_compatibility', {})
    if eks:
        props.append(f"eks_compatibility_json: '{dict_to_json_string(eks)}'")
    
    props.append(f"ideal_for: {escape_list(product.get('ideal_for', []))}")
    props.append(f"strengths: {escape_list(product.get('strengths', []))}")
    props.append(f"weaknesses: {escape_list(product.get('weaknesses', []))}")
    props.append(f"keyword_triggers: {escape_list(product.get('keyword_triggers', []))}")
    props.append(f"alternatives: {escape_list(product.get('alternatives', []))}")
    props.append(f"decision_rationale: '{escape_string(product['decision_rationale'])}'")
    props.append(f"example_outcome: '{escape_string(product['example_outcome'])}'")
    
    # URLs
    if product.get('logo'):
        props.append(f"logo: '{escape_string(product['logo'])}'")
    if product.get('official_website'):
        props.append(f"official_website: '{escape_string(product['official_website'])}'")
    if product.get('documentation_url'):
        props.append(f"documentation_url: '{escape_string(product['documentation_url'])}'")
    
    # Join properties with newlines
    props_joined = ',\n  '.join(props)
    
    cypher = f"""
CREATE (p_{product_id}:Product {{
  {props_joined}
}});
"""
    return cypher


def main():
    """Main conversion"""
    print("🔄 Converting AWS-formatted dataset to Neo4j...")
    
    # Read AWS-formatted dataset
    try:
        with open('dataset_aws_format.json', 'r', encoding='utf-8') as f:
            data = json.load(f)
    except FileNotFoundError:
        print("❌ dataset_aws_format.json not found!")
        print("Run transform_to_aws_format.py first")
        return
    
    products = data.get('products', [])
    print(f"📦 Found {len(products)} products")
    
    # Output file
    output_file = 'dataset_aws_format.cypher'
    
    with open(output_file, 'w', encoding='utf-8') as f:
        # Header
        f.write("// ============================================\n")
        f.write("// AWS Gateway Format - Neo4j Import\n")
        f.write(f"// Dataset Version: {data.get('dataset_version')}\n")
        f.write(f"// Total Products: {len(products)}\n")
        f.write("// ============================================\n\n")
        
        # Clear existing
        f.write("// Clear existing data\n")
        f.write("MATCH (n) DETACH DELETE n;\n\n")
        
        # Create constraint
        f.write("// Create unique constraint\n")
        f.write("CREATE CONSTRAINT product_id_unique IF NOT EXISTS FOR (p:Product) REQUIRE p.product_id IS UNIQUE;\n\n")
        
        # Create products
        for i, product in enumerate(products, 1):
            f.write(f"// ============================================\n")
            f.write(f"// Product {i}/{len(products)}: {product['name']}\n")
            f.write(f"// ============================================\n\n")
            f.write(create_product_node(product))
            f.write("\n")
        
        # Verification queries
        f.write("// ============================================\n")
        f.write("// Verification\n")
        f.write("// ============================================\n\n")
        f.write("// Count products\n")
        f.write("MATCH (p:Product) RETURN count(p) AS total;\n\n")
        f.write("// Products by cost tier\n")
        f.write("MATCH (p:Product) RETURN p.cost_tier AS tier, count(*) AS count ORDER BY count DESC;\n\n")
        f.write("// Products by platform\n")
        f.write("UNWIND ['ec2', 'eks'] AS platform\n")
        f.write("MATCH (p:Product) WHERE platform IN p.supported_platforms\n")
        f.write("RETURN platform, count(p) AS count;\n")
    
    print(f"✅ Conversion complete!")
    print(f"📄 Output: {output_file}")
    print(f"\n📊 Ready to import:")
    print(f"   docker cp {output_file} samurai-dojo-neo4j:/var/lib/neo4j/import/")
    print(f"   docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! -f /var/lib/neo4j/import/{output_file}")


if __name__ == '__main__':
    main()

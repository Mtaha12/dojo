#!/usr/bin/env python3
"""
Convert JSON Product Dataset to Neo4j Cypher Import Script
Handles all 34 products with complete metadata
"""

import json
import re
from typing import Dict, List, Any


def escape_string(s: str) -> str:
    """Escape strings for Cypher queries"""
    if not s:
        return ""
    # Escape single quotes and backslashes
    s = s.replace("\\", "\\\\").replace("'", "\\'").replace('"', '\\"')
    # Remove problematic characters
    s = re.sub(r'[\n\r\t]', ' ', s)
    return s


def generate_product_id(product_id: int) -> str:
    """Generate consistent product ID"""
    return f"PROD{product_id:03d}"


def create_category_node(category: str) -> str:
    """Create category node"""
    category_id = re.sub(r'[^a-zA-Z0-9]', '_', category).upper()
    return f"""
MERGE (cat_{category_id}:Category {{
  name: '{escape_string(category)}',
  type: '{escape_string(category)}',
  description: 'Products in {escape_string(category)} category'
}});
"""


def create_use_case_nodes(use_cases: List[str]) -> str:
    """Create use case nodes"""
    cypher = ""
    for i, use_case in enumerate(use_cases):
        use_case_id = re.sub(r'[^a-zA-Z0-9]', '_', use_case).upper()
        cypher += f"""
MERGE (uc_{use_case_id}:UseCase {{
  usecase_id: 'UC{i+1:03d}_{use_case_id}',
  name: '{escape_string(use_case)}',
  description: '{escape_string(use_case)} use case'
}});
"""
    return cypher


def create_feature_nodes(product_id: str, features: List[Dict]) -> str:
    """Create feature nodes"""
    cypher = ""
    for i, feature in enumerate(features):
        if not isinstance(feature, dict):
            continue
        
        feature_name = feature.get('name', '')
        feature_desc = feature.get('description', '')
        config_req = feature.get('configuration_required', '')
        
        if not feature_name:
            continue
        
        feature_id = f"{product_id}_F{i+1:03d}"
        cypher += f"""
CREATE (f_{feature_id}:Feature {{
  feature_id: '{feature_id}',
  name: '{escape_string(feature_name)}',
  description: '{escape_string(feature_desc)}',
  configuration_required: '{escape_string(config_req)}',
  category: 'core'
}});
"""
    return cypher


def create_integration_nodes(product_id: str, integrations: Dict) -> str:
    """Create integration nodes"""
    cypher = ""
    all_integrations = []
    
    # Collect all integrations
    for category, items in integrations.items():
        if isinstance(items, list):
            all_integrations.extend(items)
    
    # Remove duplicates
    all_integrations = list(set(all_integrations))
    
    for i, integration in enumerate(all_integrations):
        if not integration:
            continue
        
        integration_id = f"{product_id}_INT{i+1:03d}"
        integration_name = escape_string(integration)
        
        # Use unique integration_id but allow duplicate names across products
        cypher += f"""
CREATE (int_{integration_id}:Integration {{
  integration_id: '{integration_id}',
  name: '{integration_name}',
  type: 'compatible_product'
}});
"""
    return cypher


def create_aws_config_node(product_id: str, product: Dict) -> str:
    """Create AWS deployment configuration node"""
    tech_req = product.get('technical_requirements', {})
    deployment_type = tech_req.get('deployment_type', 'unknown')
    victim_vm = tech_req.get('victim_vm', {})
    
    # Determine service type
    if deployment_type == 'cloud_managed' or deployment_type == 'saas':
        service_type = 'saas'
    elif deployment_type == 'agent_based':
        service_type = 'agent'
    elif deployment_type == 'virtual_appliance':
        service_type = 'ec2'
    else:
        service_type = 'ec2'
    
    # Get installation commands
    install_commands = victim_vm.get('installation_commands', {})
    install_script = ""
    
    if isinstance(install_commands, dict):
        # Get first available installation method
        for method, cmd in install_commands.items():
            if cmd:
                install_script = cmd
                break
    
    # Get OS options
    os_options = victim_vm.get('os_options', [])
    if isinstance(os_options, list) and os_options:
        os = os_options[0]
    else:
        os = 'Linux'
    
    # Get resource requirements
    ram_gb = victim_vm.get('min_ram_gb', 4)
    storage_gb = victim_vm.get('min_storage_gb', 20)
    cpu_cores = victim_vm.get('min_cpu_cores', 2)
    
    # Determine instance type based on requirements
    if ram_gb >= 8:
        instance_type = 't3.xlarge'
    elif ram_gb >= 4:
        instance_type = 't3.large'
    else:
        instance_type = 't3.medium'
    
    cypher = f"""
CREATE (aws_{product_id}:AWSConfig {{
  config_id: '{product_id}_AWS',
  service_type: '{service_type}',
  region: 'us-east-1',
  instance_type: '{instance_type}',
  ami_id: 'ami-0c55b159cbfafe1f0',
  min_ram_gb: {ram_gb},
  min_storage_gb: {storage_gb},
  min_cpu_cores: {cpu_cores},
  deployment_template: 'terraform',
  installation_script: '{escape_string(install_script[:500])}',
  estimated_cost_monthly: {ram_gb * 50},
  auto_scaling_enabled: false
}});
"""
    return cypher


def create_product_node(product: Dict) -> str:
    """Create product node with all properties"""
    product_id = generate_product_id(product['product_id'])
    
    # Extract basic info
    name = product.get('name', '')
    vendor = product.get('vendor', '')
    category = product.get('category', '')
    description = product.get('description', '')
    
    # Licensing info
    licensing = product.get('licensing', {})
    license_type = licensing.get('license_type', 'unknown')
    trial_days = licensing.get('trial_duration_days', 0)
    
    # Technical requirements
    tech_req = product.get('technical_requirements', {})
    deployment_type = tech_req.get('deployment_type', 'virtual_appliance')
    victim_vm = tech_req.get('victim_vm', {})
    
    # Determine pricing
    if license_type == 'free':
        price = 0
        pricing_model = 'free'
        tier = 'open_source'
    elif license_type == 'commercial':
        # Estimate based on category
        if 'Firewall' in category or 'NGFW' in category:
            price = 500
            pricing_model = 'per_device'
        elif 'EDR' in category or 'XDR' in category:
            price = 50
            pricing_model = 'per_endpoint'
        elif 'SIEM' in category:
            price = 2000
            pricing_model = 'per_month'
        else:
            price = 100
            pricing_model = 'per_month'
        tier = 'premium'
    else:
        price = 0
        pricing_model = 'contact_sales'
        tier = 'enterprise'
    
    # Deployment time based on deployment type
    if deployment_type == 'cloud_managed':
        deploy_time = '5-10 mins'
        difficulty = 'beginner'
    elif deployment_type == 'agent_based':
        deploy_time = '10-20 mins'
        difficulty = 'beginner'
    else:
        deploy_time = '30-60 mins'
        difficulty = 'intermediate'
    
    # Support level
    if tier == 'premium':
        support = '24/7'
    elif tier == 'enterprise':
        support = 'business_hours'
    else:
        support = 'community'
    
    # Rating (default good rating for all)
    rating = 4.5
    
    # URLs
    website = product.get('official_website', '')
    docs_url = product.get('documentation_url', '')
    github = product.get('github_url', '')
    logo = product.get('logo', '')
    
    cypher = f"""
CREATE (p_{product_id}:Product {{
  product_id: '{product_id}',
  name: '{escape_string(name)}',
  vendor: '{escape_string(vendor)}',
  category: '{escape_string(category)}',
  description: '{escape_string(description[:500])}',
  tier: '{tier}',
  rating: {rating},
  starting_price: {price},
  pricing_model: '{pricing_model}',
  deployment_time: '{deploy_time}',
  difficulty: '{difficulty}',
  support_level: '{support}',
  trial_days: {trial_days},
  license_type: '{license_type}',
  deployment_type: '{deployment_type}',
  website: '{escape_string(website)}',
  documentation: '{escape_string(docs_url)}',
  github: '{escape_string(github)}',
  logo_url: '{escape_string(logo)}'
}});
"""
    return cypher


def create_relationships(product: Dict) -> str:
    """Create all relationships for a product"""
    product_id = generate_product_id(product['product_id'])
    cypher = ""
    
    # Category relationship
    category = product.get('category', '')
    if category:
        category_id = re.sub(r'[^a-zA-Z0-9]', '_', category).upper()
        cypher += f"""
MATCH (p:Product {{product_id: '{product_id}'}}), (c:Category {{name: '{escape_string(category)}'}})
MERGE (p)-[:BELONGS_TO]->(c);
"""
    
    # Use case relationships
    categorization = product.get('categorization', {})
    use_cases = categorization.get('use_cases', [])
    
    for use_case in use_cases:
        use_case_id = re.sub(r'[^a-zA-Z0-9]', '_', use_case).upper()
        cypher += f"""
MATCH (p:Product {{product_id: '{product_id}'}}), (uc:UseCase {{name: '{escape_string(use_case)}'}})
MERGE (p)-[:SOLVES]->(uc);
"""
    
    # Feature relationships
    features = product.get('features', {}).get('core_features', [])
    for i, feature in enumerate(features):
        if not isinstance(feature, dict):
            continue
        feature_id = f"{product_id}_F{i+1:03d}"
        cypher += f"""
MATCH (p:Product {{product_id: '{product_id}'}}), (f:Feature {{feature_id: '{feature_id}'}})
MERGE (p)-[:HAS_FEATURE]->(f);
"""
    
    # Integration relationships
    integrations = product.get('integrations', {})
    all_integrations = []
    for category, items in integrations.items():
        if isinstance(items, list):
            all_integrations.extend(items)
    
    for i, integration in enumerate(all_integrations):
        if not integration:
            continue
        integration_id = f"{product_id}_INT{i+1:03d}"
        cypher += f"""
MATCH (p:Product {{product_id: '{product_id}'}}), (int:Integration {{integration_id: '{integration_id}'}})
MERGE (p)-[:INTEGRATES_WITH]->(int);
"""
    
    # AWS Config relationship
    cypher += f"""
MATCH (p:Product {{product_id: '{product_id}'}}), (aws:AWSConfig {{config_id: '{product_id}_AWS'}})
MERGE (p)-[:DEPLOYED_AS]->(aws);
"""
    
    return cypher


def main():
    """Main conversion function"""
    print("🔄 Converting JSON dataset to Neo4j Cypher format...")
    
    # Read JSON file
    with open('dataset.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    products = data.get('products', [])
    print(f"📦 Found {len(products)} products")
    
    # Output file
    output_file = 'complete_dataset.cypher'
    
    with open(output_file, 'w', encoding='utf-8') as f:
        # Write header
        f.write("// ============================================\n")
        f.write("// Complete Product Dataset for Neo4j\n")
        f.write(f"// Generated from dataset.json\n")
        f.write(f"// Total Products: {len(products)}\n")
        f.write("// ============================================\n\n")
        
        # Note: Database should be cleared BEFORE running this script
        f.write("// NOTE: Ensure database is cleared before import\n")
        f.write("// Run: MATCH (n) DETACH DELETE n;\n\n")
        
        # Collect unique categories and use cases
        categories = set()
        all_use_cases = set()
        
        for product in products:
            category = product.get('category', '')
            if category:
                categories.add(category)
            
            use_cases = product.get('categorization', {}).get('use_cases', [])
            all_use_cases.update(use_cases)
        
        # Create categories
        f.write("// ============================================\n")
        f.write("// Categories\n")
        f.write("// ============================================\n\n")
        for category in sorted(categories):
            f.write(create_category_node(category))
        
        # Create use cases
        f.write("\n// ============================================\n")
        f.write("// Use Cases\n")
        f.write("// ============================================\n\n")
        f.write(create_use_case_nodes(sorted(all_use_cases)))
        
        # Process each product
        for i, product in enumerate(products, 1):
            product_id = generate_product_id(product['product_id'])
            product_name = product.get('name', f'Product {product_id}')
            
            f.write(f"\n// ============================================\n")
            f.write(f"// Product {i}/{len(products)}: {product_name}\n")
            f.write(f"// ============================================\n\n")
            
            # Create product node
            f.write("// Product Node\n")
            f.write(create_product_node(product))
            
            # Create features
            features = product.get('features', {}).get('core_features', [])
            if features:
                f.write("\n// Features\n")
                f.write(create_feature_nodes(product_id, features))
            
            # Create integrations
            integrations = product.get('integrations', {})
            if integrations:
                f.write("\n// Integrations\n")
                f.write(create_integration_nodes(product_id, integrations))
            
            # Create AWS config
            f.write("\n// AWS Configuration\n")
            f.write(create_aws_config_node(product_id, product))
            
            # Create relationships
            f.write("\n// Relationships\n")
            f.write(create_relationships(product))
        
        # Add verification queries
        f.write("\n// ============================================\n")
        f.write("// Verification Queries\n")
        f.write("// ============================================\n\n")
        f.write("// Count products\n")
        f.write("MATCH (p:Product) RETURN count(p) AS total_products;\n\n")
        f.write("// Count by category\n")
        f.write("MATCH (p:Product)-[:BELONGS_TO]->(c:Category)\n")
        f.write("RETURN c.name AS category, count(p) AS product_count\n")
        f.write("ORDER BY product_count DESC;\n\n")
        f.write("// Products with AWS configs\n")
        f.write("MATCH (p:Product)-[:DEPLOYED_AS]->(aws:AWSConfig)\n")
        f.write("RETURN p.name AS product, aws.service_type AS deployment_type;\n")
    
    print(f"✅ Conversion complete!")
    print(f"📄 Output file: {output_file}")
    print(f"\n📊 Stats:")
    print(f"   - Products: {len(products)}")
    print(f"   - Categories: {len(categories)}")
    print(f"   - Use Cases: {len(all_use_cases)}")
    print(f"\n🚀 Next steps:")
    print(f"   1. Copy to Docker: docker cp {output_file} samurai-dojo-neo4j:/var/lib/neo4j/import/")
    print(f"   2. Import: docker exec samurai-dojo-neo4j cypher-shell -u neo4j -p SamurAIDojo2025! -f /var/lib/neo4j/import/{output_file}")


if __name__ == '__main__':
    main()

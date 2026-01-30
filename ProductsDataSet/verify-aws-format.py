#!/usr/bin/env python3
"""
Verify AWS format transformation
Quick validation of dataset_aws_format.json
"""

import json
import sys

def verify_aws_format():
    """Verify the AWS format dataset"""
    
    print("🔍 Verifying AWS Gateway Format Dataset...")
    print()
    
    # Load the transformed dataset
    try:
        with open('dataset_aws_format.json', 'r', encoding='utf-8') as f:
            data = json.load(f)
    except FileNotFoundError:
        print("❌ dataset_aws_format.json not found!")
        print("Run: python3 transform_to_aws_format.py first")
        return False
    
    products = data.get('products', [])
    print(f"📦 Found {len(products)} products")
    print()
    
    # Required fields per AWS Gateway spec
    required_fields = [
        'product_id',
        'name',
        'vendor',
        'category',
        'short_description',
        'tags',
        'use_cases',
        'cost_tier',
        'cost_explanation',
        'supported_platforms',
        'eks_compatibility',
        'ideal_for',
        'strengths',
        'weaknesses',
        'keyword_triggers',
        'alternatives',
        'decision_rationale',
        'example_outcome'
    ]
    
    # Check each product
    errors = []
    warnings = []
    
    for i, product in enumerate(products, 1):
        product_name = product.get('name', f'Product {i}')
        product_id = product.get('product_id', i)
        
        # Check required fields
        missing_fields = []
        for field in required_fields:
            if field not in product:
                missing_fields.append(field)
        
        if missing_fields:
            errors.append(f"Product {product_id} ({product_name}): Missing fields: {', '.join(missing_fields)}")
        
        # Check field types
        if 'tags' in product and not isinstance(product['tags'], list):
            errors.append(f"Product {product_id}: 'tags' should be a list")
        
        if 'use_cases' in product and not isinstance(product['use_cases'], list):
            errors.append(f"Product {product_id}: 'use_cases' should be a list")
        
        if 'cost_tier' in product and product['cost_tier'] not in ['low', 'medium', 'high']:
            warnings.append(f"Product {product_id}: cost_tier is '{product['cost_tier']}' (expected: low/medium/high)")
        
        if 'supported_platforms' in product and not isinstance(product['supported_platforms'], list):
            errors.append(f"Product {product_id}: 'supported_platforms' should be a list")
        
        if 'eks_compatibility' in product and not isinstance(product['eks_compatibility'], dict):
            errors.append(f"Product {product_id}: 'eks_compatibility' should be a dict")
    
    # Print results
    if errors:
        print("❌ Validation Errors:")
        for error in errors[:10]:  # Show first 10
            print(f"   {error}")
        if len(errors) > 10:
            print(f"   ... and {len(errors) - 10} more errors")
        print()
    
    if warnings:
        print("⚠️  Warnings:")
        for warning in warnings[:10]:
            print(f"   {warning}")
        if len(warnings) > 10:
            print(f"   ... and {len(warnings) - 10} more warnings")
        print()
    
    if not errors:
        print("✅ All products have required fields!")
        print()
    
    # Statistics
    cost_tiers = {}
    platforms = {'ec2': 0, 'eks': 0}
    
    for product in products:
        tier = product.get('cost_tier', 'unknown')
        cost_tiers[tier] = cost_tiers.get(tier, 0) + 1
        
        for platform in product.get('supported_platforms', []):
            if platform in platforms:
                platforms[platform] += 1
    
    print("📊 Statistics:")
    print(f"   Total products: {len(products)}")
    print()
    print("   Cost Tier Distribution:")
    for tier, count in sorted(cost_tiers.items()):
        print(f"      {tier}: {count}")
    print()
    print("   Platform Support:")
    for platform, count in platforms.items():
        print(f"      {platform}: {count}")
    print()
    
    # Sample products
    print("📝 Sample Products:")
    for product in products[:3]:
        print(f"\n   {product['product_id']}. {product['name']}")
        print(f"      Category: {product['category']}")
        print(f"      Cost Tier: {product['cost_tier']}")
        print(f"      Tags: {', '.join(product['tags'][:5])}")
        print(f"      Platforms: {', '.join(product['supported_platforms'])}")
        print(f"      Description: {product['short_description'][:80]}...")
    
    print()
    
    if errors:
        print("❌ Validation failed with errors")
        return False
    else:
        print("✅ AWS Gateway format validation successful!")
        return True


if __name__ == '__main__':
    success = verify_aws_format()
    sys.exit(0 if success else 1)

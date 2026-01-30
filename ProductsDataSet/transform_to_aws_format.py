#!/usr/bin/env python3
"""
Transform existing dataset.json to AWS Gateway expected format
Removes unnecessary fields and adds AI-useful fields
"""

import json
from typing import Dict, List, Any


def determine_cost_tier(product: Dict) -> tuple:
    """Determine cost tier based on product type and deployment"""
    license_type = product.get('licensing', {}).get('license_type', 'unknown')
    category = product.get('category', '').lower()
    
    if license_type == 'free':
        return 'low', 'Open-source; cost limited to AWS compute resources (EC2/EKS).'
    elif 'edr' in category or 'xdr' in category or 'endpoint' in category:
        return 'high', 'Commercial license + EC2 cost for agents.'
    elif 'firewall' in category or 'ngfw' in category:
        return 'high', 'Commercial license + dedicated EC2 instances.'
    elif 'siem' in category or 'logging' in category:
        return 'medium', 'Storage-heavy; cost determined by EC2 + EBS + data retention.'
    elif 'cloud' in category or 'saas' in category:
        return 'low', 'Cloud-managed SaaS; minimal AWS infrastructure required.'
    else:
        return 'medium', 'Cost depends on EC2 instance size + EBS storage.'


def extract_tags(product: Dict) -> List[str]:
    """Extract simple tags from product"""
    tags = []
    category = product.get('category', '').lower()
    
    # Category-based tags
    if 'siem' in category:
        tags.append('siem')
    if 'edr' in category or 'xdr' in category:
        tags.extend(['edr', 'endpoint-protection'])
    if 'firewall' in category or 'ngfw' in category:
        tags.extend(['firewall', 'network-security'])
    if 'ids' in category or 'ips' in category:
        tags.extend(['ids', 'ips', 'intrusion-detection'])
    if 'logging' in category:
        tags.extend(['logging', 'observability'])
    if 'cloud' in category:
        tags.append('cloud-security')
    if 'ai' in category:
        tags.append('ai-security')
    if 'iam' in category:
        tags.extend(['iam', 'identity'])
    if 'vulnerability' in category:
        tags.append('vulnerability-scanning')
    
    # License type
    license_type = product.get('licensing', {}).get('license_type', 'unknown')
    if license_type == 'free':
        tags.append('open-source')
    
    # Add from product name
    name = product.get('name', '').lower()
    if 'wazuh' in name:
        tags.extend(['xdr', 'compliance'])
    if 'elk' in name or 'elastic' in name:
        tags.extend(['dashboards', 'analytics'])
    if 'suricata' in name:
        tags.extend(['network-monitoring'])
        
    return list(set(tags))[:7]  # Limit to 7 most relevant


def extract_use_cases(product: Dict) -> List[str]:
    """Extract 3-5 business-relevant use cases"""
    categorization = product.get('categorization', {})
    use_cases = categorization.get('use_cases', [])
    
    # Clean and limit use cases
    cleaned = []
    for uc in use_cases[:5]:
        # Simplify overly technical use cases
        if len(uc) > 60:
            continue
        cleaned.append(uc)
    
    # If no use cases, generate from category
    if not cleaned:
        category = product.get('category', '').lower()
        if 'siem' in category:
            cleaned = ['Log collection and correlation', 'Threat detection', 'Compliance monitoring']
        elif 'edr' in category:
            cleaned = ['Endpoint protection', 'Ransomware mitigation', 'Threat hunting']
        elif 'firewall' in category:
            cleaned = ['Network perimeter security', 'Traffic inspection', 'Threat prevention']
        else:
            cleaned = ['Security monitoring', 'Threat detection', 'Compliance']
    
    return cleaned[:5]


def determine_platform_support(product: Dict) -> Dict:
    """Determine AWS platform support"""
    tech_req = product.get('technical_requirements', {})
    deployment_type = tech_req.get('deployment_type', 'virtual_appliance')
    category = product.get('category', '').lower()
    
    platforms = []
    eks_compat = {
        'daemonset': False,
        'ebpf': False,
        'privileged': False,
        'notes': ''
    }
    
    if deployment_type == 'cloud_managed' or deployment_type == 'saas':
        platforms = ['ec2']
        eks_compat['notes'] = 'Cloud-based SaaS; no Kubernetes deployment needed.'
    elif deployment_type == 'agent_based':
        platforms = ['ec2', 'eks']
        eks_compat['daemonset'] = True
        eks_compat['privileged'] = True
        eks_compat['notes'] = 'Agent runs as DaemonSet on EKS nodes.'
    elif 'logging' in category or 'siem' in category:
        platforms = ['ec2', 'eks']
        eks_compat['daemonset'] = True
        eks_compat['notes'] = 'Log collectors run as DaemonSets to collect from pods.'
    elif 'firewall' in category or 'ngfw' in category:
        platforms = ['ec2']
        eks_compat['notes'] = 'Requires dedicated EC2 instances; not suitable for EKS.'
    elif 'network' in category:
        platforms = ['ec2', 'eks']
        eks_compat['daemonset'] = True
        eks_compat['ebpf'] = True
        eks_compat['notes'] = 'Network monitoring via eBPF on EKS nodes.'
    else:
        platforms = ['ec2']
        eks_compat['notes'] = 'Runs on EC2 Ubuntu instances.'
    
    return {
        'platforms': platforms,
        'eks_compatibility': eks_compat
    }


def determine_ideal_for(product: Dict) -> List[str]:
    """Determine ideal customer profile"""
    license_type = product.get('licensing', {}).get('license_type', 'unknown')
    category = product.get('category', '').lower()
    
    if license_type == 'free':
        return ['SMB', 'mid-size companies', 'cost-sensitive clients']
    elif 'edr' in category or 'xdr' in category:
        return ['enterprise', 'high-security environments', 'regulated sectors']
    elif 'firewall' in category:
        return ['mid-size', 'enterprise', 'security-focused organizations']
    elif 'cloud' in category:
        return ['cloud-native', 'DevOps teams', 'multi-cloud environments']
    else:
        return ['mid-size', 'enterprise']


def extract_strengths(product: Dict) -> List[str]:
    """Extract 3 concise strengths"""
    features = product.get('features', {}).get('core_features', [])
    license_type = product.get('licensing', {}).get('license_type', 'unknown')
    category = product.get('category', '').lower()
    
    strengths = []
    
    # License-based strength
    if license_type == 'free':
        strengths.append('Full-featured at zero license cost')
    else:
        strengths.append('Enterprise-grade with vendor support')
    
    # Feature-based strengths
    if len(features) > 3:
        for feat in features[:2]:
            if isinstance(feat, dict):
                name = feat.get('name', '')
                if len(name) < 50:
                    strengths.append(name)
    
    # Category-based strengths
    if 'ai' in category:
        strengths.append('AI-powered threat detection')
    if 'cloud' in category:
        strengths.append('Cloud-native architecture')
    if 'open' in license_type.lower():
        strengths.append('Large open-source ecosystem')
    
    # Fill with generic if needed
    while len(strengths) < 3:
        if 'siem' in category:
            strengths.append('Comprehensive security monitoring')
        elif 'edr' in category:
            strengths.append('Real-time threat response')
        else:
            strengths.append('Proven security solution')
    
    return strengths[:3]


def extract_weaknesses(product: Dict) -> List[str]:
    """Extract 2-3 concise weaknesses"""
    license_type = product.get('licensing', {}).get('license_type', 'unknown')
    category = product.get('category', '').lower()
    
    weaknesses = []
    
    if license_type == 'free':
        weaknesses.append('Requires tuning and maintenance')
        weaknesses.append('Community support only')
    elif license_type == 'commercial':
        weaknesses.append('High licensing cost')
        weaknesses.append('Vendor lock-in')
    
    if 'siem' in category or 'logging' in category:
        weaknesses.append('Storage costs at scale')
    
    if 'firewall' in category:
        weaknesses.append('Complex initial configuration')
    
    return weaknesses[:3]


def extract_keyword_triggers(product: Dict, tags: List[str]) -> List[str]:
    """Extract keywords client might say"""
    keywords = list(tags)
    
    name = product.get('name', '').lower()
    category = product.get('category', '').lower()
    
    # Add category keywords
    if 'siem' in category:
        keywords.extend(['logs', 'monitoring', 'compliance'])
    if 'edr' in category:
        keywords.extend(['antivirus', 'malware', 'endpoint'])
    if 'firewall' in category:
        keywords.extend(['network security', 'perimeter', 'traffic'])
    if 'logging' in category:
        keywords.extend(['centralized logging', 'dashboard'])
    if 'cloud' in category:
        keywords.extend(['cloud security', 'cspm'])
    if 'vulnerability' in category:
        keywords.extend(['scanning', 'patches', 'vulnerabilities'])
    
    # Add product name
    keywords.append(product.get('name', '').lower())
    
    return list(set(keywords))[:10]


def find_alternatives(product: Dict, all_products: List[Dict]) -> List[str]:
    """Find alternative products"""
    category = product.get('category', '')
    alternatives = []
    
    # Find products in same category
    for p in all_products:
        if p.get('product_id') != product.get('product_id'):
            if p.get('category') == category:
                alternatives.append(p.get('name'))
    
    # Add common alternatives based on category
    category_lower = category.lower()
    if 'siem' in category_lower:
        alternatives.extend(['Splunk', 'ELK Stack', 'Wazuh'])
    if 'edr' in category_lower:
        alternatives.extend(['CrowdStrike', 'SentinelOne', 'Microsoft Defender'])
    if 'firewall' in category_lower:
        alternatives.extend(['Palo Alto', 'Fortinet', 'pfSense'])
    
    return list(set(alternatives))[:5]


def generate_decision_rationale(product: Dict, cost_tier: str) -> str:
    """Generate decision rationale"""
    license_type = product.get('licensing', {}).get('license_type', 'unknown')
    category = product.get('category', '').lower()
    
    if license_type == 'free':
        if 'siem' in category:
            return 'Best option for clients needing SIEM capabilities with minimal licensing costs.'
        elif 'firewall' in category:
            return 'Ideal for cost-effective network security without licensing fees.'
        else:
            return 'Recommended for clients prioritizing open-source solutions.'
    elif cost_tier == 'high':
        return 'Ideal for companies that need enterprise-grade protection with vendor support.'
    else:
        return f'Suitable for organizations requiring {category} capabilities.'


def generate_example_outcome(product: Dict) -> str:
    """Generate example outcome"""
    category = product.get('category', '').lower()
    
    if 'siem' in category:
        return 'Provides centralized security monitoring across servers and workloads.'
    elif 'edr' in category:
        return 'Provides AI-driven endpoint protection with rapid response and rollback.'
    elif 'firewall' in category:
        return 'Secures network perimeter with advanced threat prevention.'
    elif 'logging' in category:
        return 'Creates a unified dashboard for infrastructure and security telemetry.'
    elif 'cloud' in category:
        return 'Provides continuous cloud security posture monitoring and remediation.'
    else:
        return 'Enhances security posture with comprehensive monitoring and protection.'


def transform_product(product: Dict, all_products: List[Dict]) -> Dict:
    """Transform a single product to AWS format"""
    cost_tier, cost_explanation = determine_cost_tier(product)
    tags = extract_tags(product)
    use_cases = extract_use_cases(product)
    platform_support = determine_platform_support(product)
    ideal_for = determine_ideal_for(product)
    strengths = extract_strengths(product)
    weaknesses = extract_weaknesses(product)
    keyword_triggers = extract_keyword_triggers(product, tags)
    alternatives = find_alternatives(product, all_products)
    decision_rationale = generate_decision_rationale(product, cost_tier)
    example_outcome = generate_example_outcome(product)
    
    # Create short description from full description
    full_desc = product.get('description', '')
    short_desc = full_desc[:200] + '...' if len(full_desc) > 200 else full_desc
    
    return {
        'product_id': product.get('product_id'),
        'name': product.get('name'),
        'vendor': product.get('vendor'),
        'category': product.get('category'),
        'short_description': short_desc,
        'tags': tags,
        'use_cases': use_cases,
        'cost_tier': cost_tier,
        'cost_explanation': cost_explanation,
        'supported_platforms': platform_support['platforms'],
        'eks_compatibility': platform_support['eks_compatibility'],
        'ideal_for': ideal_for,
        'strengths': strengths,
        'weaknesses': weaknesses,
        'keyword_triggers': keyword_triggers,
        'alternatives': alternatives,
        'decision_rationale': decision_rationale,
        'example_outcome': example_outcome,
        'logo': product.get('logo', ''),
        'official_website': product.get('official_website', ''),
        'documentation_url': product.get('documentation_url', '')
    }


def main():
    """Main transformation function"""
    print("🔄 Transforming dataset to AWS Gateway format...")
    
    # Read original dataset
    with open('dataset.json', 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    products = data.get('products', [])
    print(f"📦 Found {len(products)} products")
    
    # Transform all products
    transformed_products = []
    for i, product in enumerate(products, 1):
        print(f"  Processing {i}/{len(products)}: {product.get('name', 'Unknown')}")
        transformed = transform_product(product, products)
        transformed_products.append(transformed)
    
    # Create new dataset
    new_dataset = {
        'dataset_version': '4.0',
        'last_updated': '2025-01-17',
        'total_products': len(transformed_products),
        'products': transformed_products
    }
    
    # Save transformed dataset
    output_file = 'dataset_aws_format.json'
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(new_dataset, f, indent=2, ensure_ascii=False)
    
    print(f"\n✅ Transformation complete!")
    print(f"📄 Output: {output_file}")
    print(f"📊 Stats:")
    print(f"   - Products: {len(transformed_products)}")
    print(f"   - Average tags per product: {sum(len(p['tags']) for p in transformed_products) / len(transformed_products):.1f}")
    print(f"   - Average use cases per product: {sum(len(p['use_cases']) for p in transformed_products) / len(transformed_products):.1f}")
    
    # Count by cost tier
    cost_tiers = {}
    for p in transformed_products:
        tier = p['cost_tier']
        cost_tiers[tier] = cost_tiers.get(tier, 0) + 1
    
    print(f"\n💰 Cost Distribution:")
    for tier, count in sorted(cost_tiers.items()):
        print(f"   - {tier}: {count} products")
    
    # Platform support
    ec2_count = sum(1 for p in transformed_products if 'ec2' in p['supported_platforms'])
    eks_count = sum(1 for p in transformed_products if 'eks' in p['supported_platforms'])
    
    print(f"\n☁️ Platform Support:")
    print(f"   - EC2: {ec2_count} products")
    print(f"   - EKS: {eks_count} products")


if __name__ == '__main__':
    main()

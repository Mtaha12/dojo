// Fix Product Relationships
// =========================

// Fix CrowdStrike Falcon
MATCH (p:Product {name: "CrowdStrike Falcon"})
MATCH (edr:Category {name: "Endpoint Detection & Response"})
MERGE (p)-[:BELONGS_TO]->(edr);

// Fix SentinelOne
MATCH (p:Product {name: "SentinelOne Singularity"})
MATCH (edr:Category {name: "Endpoint Detection & Response"})
MERGE (p)-[:BELONGS_TO]->(edr);

// Fix Microsoft Defender
MATCH (p:Product {name: "Microsoft Defender for Business"})
MATCH (edr:Category {name: "Endpoint Detection & Response"})
MERGE (p)-[:BELONGS_TO]->(edr);

// Fix Splunk
MATCH (p:Product {name: "Splunk Enterprise Security"})
MATCH (siem:Category {name: "SIEM Solutions"})
MERGE (p)-[:BELONGS_TO]->(siem);

// Fix Elastic
MATCH (p:Product {name: "Elastic Security"})
MATCH (siem:Category {name: "SIEM Solutions"})
MERGE (p)-[:BELONGS_TO]->(siem);

// Fix Palo Alto
MATCH (p:Product {name: "Palo Alto Networks Next-Gen Firewall"})
MATCH (network:Category {name: "Network Security"})
MERGE (p)-[:BELONGS_TO]->(network);

// Fix Wiz
MATCH (p:Product {name: "Wiz"})
MATCH (cloud:Category {name: "Cloud Security"})
MERGE (p)-[:BELONGS_TO]->(cloud);

// Fix Okta
MATCH (p:Product {name: "Okta Workforce Identity"})
MATCH (iam:Category {name: "Identity & Access Management"})
MERGE (p)-[:BELONGS_TO]->(iam);

// Verify
MATCH (p:Product)-[:BELONGS_TO]->(c:Category)
RETURN c.name AS Category, count(p) AS ProductCount
ORDER BY ProductCount DESC;

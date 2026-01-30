User Story 2
The SamurAI Dojo
Product Schema Field Reference

Page 1: Executive Summary & Current State (1 page)
Overview
● User Story 2 Status: What's completed vs. what's pending
● AWS Translation Layer: Brief mention (completed separately, 11 pages)
● Core Issue: Establishing MongoDB + Neo4j architecture for product discovery
Quick Stats
● 34 products total: 8 licensed + 26 open-source
● Product dataset: Vendor-neutral, complete and validated
● Blocking Issues: Data architecture unclear, integration points undefined
Document Purpose
● Define MongoDB + Neo4j data split
● Explain how databases interact
● Identify gaps and missing implementations
● Provide clear path to completion

Page 2-3: User Story 2 Implementation Status (2 pages)
✅ What's Been Completed
1. Product Dataset (Vendor-Neutral)
● 34 products with full technical specifications
● Installation commands, verification commands
● Required ports (TCP/UDP)
● OS options, RAM/CPU requirements
● Attack scenario mappings (25 total scenarios)
● Compliance standards

1

2. AWS Translation Layer
● Documented separately (11 pages)
● Converts vendor-neutral specs to AWS-specific parameters
● Runtime translation (AMI IDs, instance types, security groups)
● Not repeated in this document (mention only)
3. Database Schema Definition
● Product field structure documented (20-page guide)
● Core identification, licensing, categorization, compliance
● Technical requirements, features, analytics, integrations
❌ What's Missing / Needs Fixing
Frontend Issues:
Visual Reference - Uploaded Screenshots:
● Workspace configuration UI showing:
○ Resource Management section (Storage Limit, Compute Resources, Max
Lab Duration, Concurrent Labs)
○ Security & Access Control section (MFA requirements, Guest Access
toggle, Session Timeout, IP Whitelist)
○ Integration Settings section
○ Issue: Resource Management should be in Admin Panel (User Story 4), not
workspace settings
○ Issue: "Configuration" section should be renamed to "Security" for clarity
● Profile Settings pages (Light/Dark mode mockups) showing:
○ Three main tabs: Profile Settings, Notification Settings, Integration Settings
○ Left sidebar navigation
○ Issue: Current implementation doesn't match this pagination style
○ Gap: Backend integration for profile updates not fully connected
1. Settings Page: Doesn't match prototype pagination style
○ Current: Tab-based UI (implemented)
○ Expected: Figma-specified design (screenshot comparison needed)
○ Gap: Backend integration incomplete
2. Workspace Focus Areas: Missing from implementation
○ Current: Basic focus areas shown
○ Expected: Full list from Figma prototype
○ Gap: Data source undefined
3. Product Discovery UI: Static, needs conversational AI
○ Current: Simple search interface with basic keyword matching
○ Expected: ChatGPT/Claude-like NLP interaction with natural conversation
flow

2

○ Gap: RAG (Retrieval-Augmented Generation) implementation missing
○ AI Maintenance Requirements:
■ Requires ongoing prompt engineering as product catalog grows
■ Needs periodic retraining/fine-tuning for better context
understanding
■ Must adapt to new security terminology and product categories
■ Regular updates to embedding models for improved search
accuracy

○ Technical Debt: AI models degrade over time without maintenance
4. Product Discovery Artifact (Visual Component): Not implemented
○ Current: No visual product discovery interface
○ Expected: Purely visual, eye-candy interface for product exploration
○ Gap: Frontend visualization component missing
○ Purpose: Profile-based product exploration
■ Automatically displays products based on user profile (compliance,
focus areas, role)
■ Visual podium for top 3 recommended products
■ Interactive product cards with key features highlighted
■ Zero manual search required - products appear based on who you
are

○ Design Reference: See uploaded Figma prototypes (Image 1 and Image 2)
○ User Experience: "Netflix for security tools" - personalized
recommendations on landing page
5. Mind Map Visualization: Not implemented
○ Current: Completely missing - no visual graph interface exists
○ Expected: Neo4j-powered dynamic interactive graph showing product
relationships
○ Gap: Frontend component + Neo4j integration missing entirely
○ Design Reference: Figma mind map (link will be provided in email)
■ Full Figma workspace:
https://www.figma.com/design/pnQtkPSbVeQNpyNHAQxr1G/

○ Technical Implementation Needed:
■ Frontend library: Cytoscape.js, D3.js, or vis.js
■ Neo4j graph query endpoint
■ Real-time node expansion on click
■ Relationship visualization (integrations, compatibility, scenarios)
○ User Interaction: Click product → expand related products → add to
selection

Backend/Database Issues: 5. Neo4j Migration: Not started
● Current: 34 products in MongoDB only
● Expected: Products in Neo4j with relationships
● Gap: Migration script, relationship data, integration queries

3

6. User Product Selection Table: Not implemented
○ Current: No association between users and selected products
○ Expected: MongoDB collection linking users → products (Neo4j IDs)
○ Gap: Schema undefined, API endpoints missing
7. Integration IDs: Using names instead of IDs
○ Current: "integrations": ["ELK Stack", "TheHive"] (string
names)
○ Expected: "integrations": [2, 15] (product_ids referencing Neo4j
nodes)
○ Gap: Relationship data structure
○ Critical Behavior: When user clicks an integration, it should automatically
add that product to their selection
○ Context-Aware: Integration suggestions vary based on use case
■ Example: Wazuh for "SIEM monitoring" → suggests ELK Stack,
Grafana
■ Example: Wazuh for "Incident Response" → suggests TheHive, MISP,
Cortex
■ Neo4j relationships must support multiple integration paths based
on context

8. Dynamic Integrations: Not content-aware
○ Current: Static integration lists per product
○ Expected: Context-based integration suggestions powered by Neo4j graph
queries
○ Gap: Neo4j relationship queries that understand user context
○ How It Should Work:
■ User searches: "SIEM for security monitoring" → selects Wazuh
■ Neo4j query finds integrations tagged with use_case:
"monitoring"
■ Returns: ELK Stack (log aggregation), Grafana (visualization),
Prometheus (metrics)
○ Different Use Case:
■ User searches: "SIEM for incident response" → selects Wazuh
■ Neo4j query finds integrations tagged with use_case:
"incident_response"
■ Returns: TheHive (case management), MISP (threat intelligence),
Cortex (analysis)

○ Technical Implementation: Neo4j relationships need use_case tags:

cypher
(Wazuh)-[:INTEGRATES_WITH {use_case: "monitoring"}]->(ELK)
(Wazuh)-[:INTEGRATES_WITH {use_case: "incident_response"}]->(TheHive)

4

Workflow Issues: 9. Team Workspace Inheritance: Personal settings don't transfer
● Gap: Data flow from personal → team workspace
10. Email Functionality: Not working
○ Gap: Integration with existing email service
○ Gap: Guest access for users without accounts
11. Resource Management: In wrong place
○ Current: Workspace-level settings
○ Expected: Admin dashboard only
○ Gap: Move to User Story 4 (Admin Panel)
12. Security Configuration: Naming + export missing
○ Gap: Rename "Configuration" to "Security"
○ Gap: Export security measures to PDF
○ Gap: VPN encryption like Tailscale

Page 4-5: MongoDB + Neo4j Architecture Decision (2 pages)
Why Hybrid? (Boss-Approved Architecture)
Neo4j Strengths & Behavior:
● Product relationships: (integrations, compatibility) stored as first-class graph edges
○ Example behavior: "Find all products that integrate with Wazuh" = 1 Cypher
query, O(1) relationship traversal

● Attack scenario connections: Products → Scenarios as graph relationships
○ Example behavior: "Which products detect SQL injection?" = instant graph
lookup, no table joins

● Compliance mappings: Products → Standards as bidirectional relationships
○ Example behavior: "Show me HIPAA-compliant SIEM tools" = graph pattern
matching in <50ms

● Recommendation engine: Graph traversal algorithms (shortest path, collaborative
filtering)
○ Example behavior: "Users who picked Wazuh also picked..." = graph-native
query, follows WORKS_BEST_WITH edges

● Dynamic expansion: Click product → Neo4j traverses relationships → returns
connected products in real-time
MongoDB Strengths & Behavior:
● User accounts, profiles, authentication: Document-based storage with flexible
schema
○ Example behavior: Add new profile field (e.g., "security_certifications")
without migrations

5

● Workspace data (personal + team): Nested documents with embedded arrays
○ Example behavior: Load workspace + all members + settings in 1 MongoDB
query (no joins)

● License keys (user-product associations): Encrypted documents with TTL
(time-to-live)
○ Example behavior: Trial license expires after 30 days → MongoDB
automatically removes expired keys

● High write throughput: Handles deployment events, analytics, logs without
blocking
○ Example behavior: 1000 users deploying labs simultaneously = MongoDB
handles writes without Neo4j slowdown

● Flexible schema: Add new fields to collections without downtime
○ Example behavior: Add "deployment_cost" field to lab_deployments → no
schema migration needed

Data Split Strategy
What Where Why / How It Behaves
Product
catalog (34
products)

Neo4j Behavior: Graph database optimized for relationship
traversal. Products stored as nodes with properties. Queries
use Cypher language to traverse relationships
(INTEGRATES_WITH, DETECTS, SUPPORTS). Enables "find
products 3 hops away from Wazuh" in milliseconds.

User
accounts

Mongo
DB
Behavior: Document store with flexible schema. Each user is
a JSON document. Fast lookups by user_id or email.
Supports authentication tokens, profile updates without
schema migrations.

Workspaces
(personal +
team)

Mongo
DB
Behavior: Nested documents with arrays of members.
Workspace settings inherit from user profile. Fast context
switching (< 100ms to load workspace).

User product
selections

Mongo
DB
Behavior: Association table linking users → Neo4j
product_ids. Stores license keys, selection metadata. Fast
writes (thousands of selections/sec). Bridge between
MongoDB (user context) and Neo4j (product catalog).

6

License keys Mongo
DB
Behavior: Encrypted at rest. Per-user credentials stored in
user_product_selections. MongoDB handles encryption, TTL
(time-to-live) for trial expirations.

Lab
deployments

Mongo
DB
Behavior: Deployment records with status tracking. High
write throughput (deployment events, status updates).
MongoDB handles real-time updates without blocking Neo4j.

Analytics
events

Mongo
DB
Behavior: Time-series data (search queries, clicks,
deployments). MongoDB's flexible schema handles varying
event types. Aggregation pipelines for analytics.

Why Not Just MongoDB?
● Complex relationships hard to query (integrations, compatibility)
● Graph traversal inefficient (recursive queries)
● Recommendation engine weak (limited relationship logic)
Why Not Just Neo4j?
● User data better in document store (flexible schema)
● High write throughput for deployments (MongoDB faster)
● License key management easier in MongoDB
● Existing MERN stack experience

Page 6-7: Neo4j Product Catalog Schema (2 pages)
Product Nodes
Node Structure:
cypher
CREATE (wazuh:Product {
product_id: 7,
name: "Wazuh",
vendor: "Wazuh, Inc.",

7

category: "SIEM/XDR Platform",
version: "4.7",
license_type: "free",
license_key_required: false,
dojo_availability: "lab_ready",

// Technical requirements (flattened from dataset)
os_options: ["Ubuntu 22.04", "CentOS 7"],
min_ram_gb: 4,
min_storage_gb: 50,
min_cpu_cores: 2,
deployment_type: "server-agent",

// Metadata
logo: "https://raw.githubusercontent.com/.../wazuh-logo.png",
official_website: "https://wazuh.com/",
documentation_url: "https://documentation.wazuh.com/",
github_url: "https://github.com/wazuh/wazuh"
})
Relationship Types
1. INTEGRATES_WITH (Product ↔ Product)
cypher
(Wazuh)-[:INTEGRATES_WITH {type: "native", bidirectional: true}]->(ELK)

8

(Wazuh)-[:INTEGRATES_WITH {type: "api", setup_required: true}]->(TheHive)
2. DETECTS (Product → Attack Scenario)
cypher
(Wazuh)-[:DETECTS {confidence: 0.95}]->(Malware:AttackScenario {scenario_id:
"malware_deployment"})
(Wazuh)-[:DETECTS {confidence: 0.88}]->(PrivEsc:AttackScenario {scenario_id:
"privilege_escalation"})
3. SUPPORTS (Product → Compliance Standard)
cypher
(Wazuh)-[:SUPPORTS]->(HIPAA:Compliance {standard: "HIPAA"})
(Wazuh)-[:SUPPORTS]->(PCI:Compliance {standard: "PCI DSS"})
4. WORKS_BEST_WITH (Product → Product)
cypher
(Wazuh)-[:WORKS_BEST_WITH {reason: "SIEM integration"}]->(ELK)
(Wazuh)-[:WORKS_BEST_WITH {reason: "Incident response"}]->(TheHive)
5. COMPETES_WITH (Product → Product)
cypher
(Wazuh)-[:COMPETES_WITH {category: "SIEM/XDR"}]->(Splunk)
Attack Scenario Nodes
cypher
CREATE (malware:AttackScenario {
scenario_id: "malware_deployment",
name: "Malware Deployment",

9

category: "Endpoint",
severity: "high",
mitre_tactics: ["Initial Access", "Execution"],
description: "Simulates malware deployment on endpoints"
})
25 Attack Scenarios Total:
● AI: bert-adversarial-unicode, bert-membership-inference, etc. (6 scenarios)
● OS: ssh-bruteforce, lazagne-dump, persistence-ssh-cron (3 scenarios)
● Network: port_scanning, network_intrusion, dns_tunneling, mitm (4 scenarios)
● Endpoint: malware_deployment, privilege_escalation, persistence,
credential_harvesting (4 scenarios)
● Web: sql_injection, xss_attack, api_exploitation, auth_bypass (4 scenarios)
● Recon: os-detection-nmap, full-tcp-sweep, quick-top-ports,
service-version-detection (4 scenarios)
Compliance Nodes
cypher
CREATE (hipaa:Compliance {
standard: "HIPAA",
full_name: "Health Insurance Portability and Accountability Act",
category: "Healthcare",
requirements: ["audit_logs", "encryption", "access_control"]
})
Compliance Standards:
● PCI DSS, HIPAA, GDPR, SOX, NIST 800-53, ISO 27001
Key Queries for Product Discovery
Query 1: Find products that integrate with Wazuh

10

cypher
MATCH (wazuh:Product {name: "Wazuh"})-[:INTEGRATES_WITH]-(p:Product)
RETURN p.name, p.category
Query 2: Find products that detect SQL injection
cypher
MATCH (p:Product)-[:DETECTS]->(scenario:AttackScenario {scenario_id: "sql_injection"})
RETURN p.name, p.category
ORDER BY p.adoption_rate DESC
Query 3: Find products for HIPAA compliance
cypher
MATCH (p:Product)-[:SUPPORTS]->(compliance:Compliance {standard: "HIPAA"})
RETURN p.name, p.license_type
Query 4: Find complete product stack for SIEM + HIPAA
cypher
MATCH (p:Product)-[:SUPPORTS]->(hipaa:Compliance {standard: "HIPAA"})
WHERE p.category CONTAINS "SIEM"
OPTIONAL MATCH (p)-[:INTEGRATES_WITH]-(integration:Product)
RETURN p, COLLECT(integration.name) AS integrations
Query 5: Recommendation engine (users who picked X also picked Y)
cypher
// This requires user selection data from MongoDB (see Page 8)
// Neo4j would receive product_ids from MongoDB and suggest related products

11

MATCH
(selected:Product)-[:WORKS_BEST_WITH|INTEGRATES_WITH]-(recommended:Product)
WHERE selected.product_id IN [7, 15, 22] // IDs from MongoDB user selections
RETURN DISTINCT recommended.product_id, recommended.name, COUNT(*) AS
relevance
ORDER BY relevance DESC
LIMIT 5

Page 8-9: MongoDB User Data Schema (2 pages)
Users Collection
javascript
{
"_id": ObjectId("..."),
"user_id": "uuid-12345",
"email": "daryl@thesamurai.com",
"name": "Daryl",
"authentication": {
"okta_id": "00u1a2b3c4d5e6f7",
"mfa_enabled": true,
"last_login": ISODate("2025-01-15T10:30:00Z")
},
"profile": {
"role": "Security Engineer",
"company": "The Samurai Dojo",

12

"compliance_focus": ["HIPAA", "PCI DSS"],
"security_focus": ["SIEM", "Endpoint Protection"]
},
"created_at": ISODate("2025-01-01T00:00:00Z"),
"updated_at": ISODate("2025-01-15T10:30:00Z")
}
Workspaces Collection
Personal Workspace:
javascript
{
"_id": ObjectId("..."),
"workspace_id": "ws-personal-12345",
"workspace_name": "Daryl's Personal Workspace",
"workspace_type": "personal",
"owner_user_id": "uuid-12345",

"settings": {
"compliance_standards": ["HIPAA", "PCI DSS"],
"focus_areas": ["SIEM", "Network Security", "Endpoint Protection"],
"preferred_os": "Ubuntu 22.04",
"deployment_region": "eu-central-1"
},

"created_at": ISODate("2025-01-01T00:00:00Z"),

13

"updated_at": ISODate("2025-01-15T10:30:00Z")
}
Team Workspace:
javascript
{
"_id": ObjectId("..."),
"workspace_id": "ws-team-67890",
"workspace_name": "Healthcare Security Team",
"workspace_type": "team",
"owner_user_id": "uuid-12345",

"members": [
{
"user_id": "uuid-12345",
"role": "owner",
"permissions": ["read", "write", "admin"],
"joined_at": ISODate("2025-01-05T00:00:00Z")
},
{
"user_id": "uuid-67890",
"role": "member",
"permissions": ["read", "write"],
"invited_at": ISODate("2025-01-05T12:00:00Z"),

14

"joined_at": ISODate("2025-01-06T09:00:00Z")
}
],

"settings": {
"compliance_standards": ["HIPAA"], // Inherited from personal, can be overridden
"focus_areas": ["SIEM", "Endpoint Protection"], // Inherited from personal
"preferred_os": "Ubuntu 22.04",
"deployment_region": "eu-central-1"
},

"security": {
"require_mfa": true,
"allow_guest_access": false,
"encryption_enabled": true,
"vpn_required": true // Tailscale-like VPN
},

"created_at": ISODate("2025-01-05T00:00:00Z"),
"updated_at": ISODate("2025-01-10T14:30:00Z")
}
User_Product_Selections Collection (CRITICAL - Association Table)
Purpose: Links users/workspaces to products selected from Neo4j

15

javascript
{
"_id": ObjectId("..."),
"selection_id": "sel-abc123",
"user_id": "uuid-12345",
"workspace_id": "ws-team-67890",

// References Neo4j product node
"product_id": 7, // Wazuh (from Neo4j)
"product_name": "Wazuh", // Denormalized for quick access

// License key (if commercial product)
"license_key": null, // null for open-source
"license_type": "free",
"license_expires": null,

// Selection metadata
"selected_at": ISODate("2025-01-10T15:00:00Z"),
"use_case": "SIEM for healthcare compliance monitoring",
"notes": "Primary SIEM for HIPAA audit trail",

// Deployment status
"deployment_status": "pending", // pending, deploying, deployed, failed
"deployment_id": null // Links to lab_deployments collection

16

}
Licensed Product Example:
javascript
{
"_id": ObjectId("..."),
"selection_id": "sel-def456",
"user_id": "uuid-12345",
"workspace_id": "ws-team-67890",

"product_id": 51, // Fortinet FortiGate (from Neo4j)
"product_name": "Fortinet FortiGate NGFW",

// License key (commercial product)
"license_key": "FGT-TRIAL-ABC123",
"license_type": "trial",
"license_expires": ISODate("2025-02-15T00:00:00Z"),

"selected_at": ISODate("2025-01-10T15:05:00Z"),
"use_case": "Network perimeter security for healthcare network",

"deployment_status": "pending",
"deployment_id": null
}

17

Key Indexes:
javascript
db.user_product_selections.createIndex({ "user_id": 1, "workspace_id": 1 })
db.user_product_selections.createIndex({ "product_id": 1 })
db.user_product_selections.createIndex({ "workspace_id": 1 })
Lab_Deployments Collection
javascript
{
"_id": ObjectId("..."),
"deployment_id": "dep-xyz789",
"user_id": "uuid-12345",
"workspace_id": "ws-team-67890",
"lab_name": "Healthcare SIEM Lab",

// References user_product_selections
"products": [
{
"selection_id": "sel-abc123",
"product_id": 7,
"product_name": "Wazuh",
"vm_instance_id": "i-0abcd1234efgh5678",
"ip_address": "3.120.45.67",
"status": "running"

18

},
{
"selection_id": "sel-def456",
"product_id": 51,
"product_name": "Fortinet FortiGate NGFW",
"vm_instance_id": "i-9wxyz9876stuv5432",
"ip_address": "3.120.45.68",
"status": "running"
}
],

// Attack scenarios selected
"attack_scenarios": ["sql_injection", "xss_attack", "network_intrusion"],

// Infrastructure metadata
"infrastructure": {
"cloud_provider": "AWS",
"region": "eu-central-1",
"vpc_id": "vpc-xxxxx",
"subnet_id": "subnet-xxxxx"
},

// Deployment status
"status": "active", // active, stopped, terminated

19

"created_at": ISODate("2025-01-10T16:00:00Z"),
"last_accessed": ISODate("2025-01-15T10:30:00Z"),
"expires_at": ISODate("2025-01-17T16:00:00Z") // Lab duration
}
Analytics_Events Collection
javascript
{
"_id": ObjectId("..."),
"event_id": "evt-123456",
"user_id": "uuid-12345",
"workspace_id": "ws-team-67890",
"event_type": "product_search",

"event_data": {
"search_query": "SIEM for HIPAA compliance",
"search_results": [7, 15, 22], // product_ids from Neo4j
"selected_product_id": 7,
"response_time_ms": 1250
},

"timestamp": ISODate("2025-01-10T14:55:00Z")
}

20

Page 10: Data Flow & Integration (1 page)
Complete Data Flow: Product Discovery → Deployment
Step 1: User Search
User: "I need a SIEM for HIPAA compliance with endpoint detection"
↓
Frontend → Backend API: POST /api/search
↓
Backend enriches query with workspace context (MongoDB):
- User compliance focus: ["HIPAA", "PCI DSS"]
- Workspace focus areas: ["SIEM", "Endpoint Protection"]
Step 2: Neo4j Query
cypher
MATCH (p:Product)-[:SUPPORTS]->(hipaa:Compliance {standard: "HIPAA"})
WHERE p.category CONTAINS "SIEM" OR p.category CONTAINS "XDR"
OPTIONAL MATCH (p)-[:DETECTS]->(scenario:AttackScenario)
WHERE scenario.category = "Endpoint"
RETURN p, COLLECT(DISTINCT scenario.scenario_id) AS scenarios
ORDER BY p.adoption_rate DESC
LIMIT 5
Step 3: Results Returned
javascript
// Backend receives from Neo4j
[

21

{
product_id: 7,
name: "Wazuh",
category: "SIEM/XDR Platform",
license_type: "free",
scenarios: ["malware_deployment", "privilege_escalation"]
},
// ... more products
]
Step 4: User Selects Products
Frontend → Backend: POST /api/workspaces/{workspace_id}/products
Body: {
product_ids: [7, 15, 22],
use_case: "HIPAA compliance monitoring"
}
↓
Backend creates records in MongoDB user_product_selections
↓
Returns selection_ids to frontend
Step 5: User Deploys Lab
Frontend → Backend: POST /api/labs/deploy
Body: {
workspace_id: "ws-team-67890",

22

selection_ids: ["sel-abc123", "sel-def456"],
attack_scenarios: ["sql_injection", "xss_attack"]
}
↓
Backend:
1. Fetch selections from MongoDB (user_product_selections)
2. For each selection, query Neo4j for full product details
3. Merge product data + license keys
4. Translate to AWS format (using AWS Translator - separate doc)
5. Send to deployment gateway
6. Create record in lab_deployments collection
↓
Returns deployment_id and status
Database Interaction Patterns
Pattern 1: Query Neo4j → Store in MongoDB
● User searches products (Neo4j query)
● User selects products (store in MongoDB user_product_selections)
Pattern 2: Read MongoDB → Query Neo4j
● User views workspace (MongoDB)
● Fetch related products (Neo4j query using product_ids from MongoDB)
Pattern 3: Join Both Databases
● Deployment requires full product info (Neo4j) + license keys (MongoDB)
● Backend fetches from both, merges, sends to gateway
API Endpoints
Neo4j-Backed Endpoints:

23

● GET /api/products/search - Search products
● GET /api/products/{product_id} - Product details
● GET /api/products/{product_id}/integrations - Related products
● GET /api/products/recommendations - Recommendation engine
MongoDB-Backed Endpoints:
● GET /api/workspaces/{workspace_id}/products - User selections
● POST /api/workspaces/{workspace_id}/products - Add selection
● DELETE
/api/workspaces/{workspace_id}/products/{selection_id} -
Remove selection
● POST /api/labs/deploy - Deploy lab

Page 11: Visual Diagram Descriptions (1 page)
Note: Diagrams will be created separately in Miro/Mermaid. This section describes what
each diagram should show.
Diagram 1: Database Architecture Overview
Type: System Architecture Diagram
Tool: Miro or Mermaid
Components to Show:
● Frontend (React)
● Backend API (Node.js + Express)
● Neo4j Database (Product Catalog)
● MongoDB Database (User Data)
● AWS Gateway (Deployment)
Connections:
● Frontend ↔ Backend API
● Backend ↔ Neo4j (Product queries)
● Backend ↔ MongoDB (User data, selections)
● Backend → AWS Gateway (Deployment payloads)
Labels:
● Neo4j: "34 products, relationships, scenarios, compliance"
● MongoDB: "Users, workspaces, selections, licenses, deployments"

24

Diagram 2: Data Flow Sequence
Type: Sequence Diagram
Tool: Mermaid
Steps:
1. User searches "SIEM for HIPAA"
2. Backend enriches query with workspace context (MongoDB)
3. Backend queries Neo4j (MATCH products with HIPAA support)
4. Neo4j returns product nodes
5. Frontend displays results
6. User selects Wazuh
7. Backend stores in user_product_selections (MongoDB)
8. User clicks "Deploy Lab"
9. Backend fetches selection (MongoDB)
10. Backend fetches product details (Neo4j)
11. Backend merges data + translates to AWS
12. Backend sends to AWS Gateway
13. Backend stores deployment record (MongoDB)
Diagram 3: MongoDB + Neo4j Schema
Type: Entity Relationship Diagram (ERD) + Graph Schema
Tool: Miro
Left Side (MongoDB - Document Structure):
● Users collection
● Workspaces collection
● User_Product_Selections collection (shows foreign key to Neo4j product_id)
● Lab_Deployments collection
Right Side (Neo4j - Graph Structure):
● Product nodes
● Attack Scenario nodes
● Compliance nodes
● Relationship types (INTEGRATES_WITH, DETECTS, SUPPORTS)
Connection:
● Dotted line from MongoDB user_product_selections.product_id to Neo4j Product
node
● Label: "References Neo4j product by ID"

25

Diagram 4: Product Recommendation Flow
Type: Graph Visualization
Tool: Neo4j Bloom or Mermaid
Shows:
● User selected products (Wazuh, ELK, TheHive) highlighted
● Neo4j traverses INTEGRATES_WITH and WORKS_BEST_WITH relationships
● Recommends additional products (Grafana, MISP) based on connections
● Arrows show relationship paths
Diagram 5: Class Diagram (Optional)
Type: UML Class Diagram
Tool: Miro or PlantUML
Classes:
● Product (Neo4j)
● AttackScenario (Neo4j)
● Compliance (Neo4j)
● User (MongoDB)
● Workspace (MongoDB)
● UserProductSelection (MongoDB)
● LabDeployment (MongoDB)
Relationships:
● User 1-to-many Workspace
● Workspace 1-to-many UserProductSelection
● UserProductSelection references Product (external Neo4j)
● LabDeployment references UserProductSelection

Page 12: Action Plan & Next Steps (1 page)
Critical Path to Completion
Phase 1: Neo4j Migration
● Set up Neo4j database instance
● Create migration script: MongoDB → Neo4j
● Migrate 34 products to Neo4j nodes
● Create relationships: INTEGRATES_WITH, DETECTS, SUPPORTS

26

● Test Neo4j queries (5 key queries defined on Page 7)
Phase 2: MongoDB Schema Updates
● Create user_product_selections collection
● Add indexes (user_id, workspace_id, product_id)
● Update API endpoints to store selections
● Test MongoDB ↔ Neo4j integration
Phase 3: Frontend Updates
● Fix settings page to match Figma prototype
● Implement mind map visualization (Cytoscape.js or D3.js)
● Add conversational AI search with RAG (requires maintenance and ongoing
updates)
● Team workspace inheritance (personal → team settings)
Phase 4: Backend Integration
● Build Neo4j query layer (5 key queries)
● Update /api/search to use Neo4j
● Update /api/labs/deploy to join MongoDB + Neo4j
● Implement recommendation engine
Phase 5: Missing Features
● Email functionality for workspace invitations
● Guest access for users without accounts
● Export security measures to PDF
● VPN encryption integration (internal solution)
● Move resource management to Admin Panel (User Story 4)
Success Metrics
● 34 products successfully migrated to Neo4j with relationships
● User product selections stored in MongoDB with Neo4j product_ids
● End-to-end flow works: Search (Neo4j) → Select (MongoDB) → Deploy (both)
● Mind map visualization displays Neo4j graph
● Recommendation engine returns relevant products
● All blocking issues from Page 2-3 resolved
Open Questions for Team
1. Neo4j Instance: Hosted where? (Neo4j Aura, self-hosted AWS?)
2. Migration Timing: Run during downtime or gradual migration?

27

3. Relationship Data: Who defines product integrations? (Manual curation or
automated?)
4. RAG Implementation: Which embedding model? (OpenAI, Cohere, local?)
5. Mind Map Library: Cytoscape.js, D3.js, or vis.js?

APPENDIX: Reference Materials
Uploaded Files:
1. DataSet_Structure_AWS_Integration_guide.pdf (20 pages) - Product schema
2. MVP_Product_DataSet.json (34 products) - Vendor-neutral specifications
3. AWS_Translator_for_products.pdf (11 pages) - AWS translation layer
4. Workspace UI screenshots (2 images) - Design reference
External References:
● Figma Mind Map: https://www.figma.com/design/pnQtkPSbVeQNpyNHAQxr1G/
● Neo4j Cypher Documentation
● MongoDB Schema Best Practices
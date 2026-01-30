// Neo4j Schema and Constraints for SamurAI Dojo Products Database
// =================================================================

// Clean existing data (USE WITH CAUTION IN PRODUCTION)
// MATCH (n) DETACH DELETE n;

// Create Unique Constraints
// -------------------------

CREATE CONSTRAINT product_id IF NOT EXISTS
FOR (p:Product) REQUIRE p.product_id IS UNIQUE;

CREATE CONSTRAINT category_name IF NOT EXISTS
FOR (c:Category) REQUIRE c.name IS UNIQUE;

CREATE CONSTRAINT usecase_id IF NOT EXISTS
FOR (u:UseCase) REQUIRE u.usecase_id IS UNIQUE;

CREATE CONSTRAINT integration_name IF NOT EXISTS
FOR (i:Integration) REQUIRE i.name IS UNIQUE;

// Create Indexes for Performance
// -------------------------------

CREATE INDEX product_name IF NOT EXISTS
FOR (p:Product) ON (p.name);

CREATE INDEX product_tier IF NOT EXISTS
FOR (p:Product) ON (p.tier);

CREATE INDEX product_vendor IF NOT EXISTS
FOR (p:Product) ON (p.vendor);

CREATE INDEX category_type IF NOT EXISTS
FOR (c:Category) ON (c.type);

CREATE INDEX feature_name IF NOT EXISTS
FOR (f:Feature) ON (f.name);

// Create Full-Text Search Indexes
// --------------------------------

CREATE FULLTEXT INDEX product_search IF NOT EXISTS
FOR (p:Product) ON EACH [p.name, p.description, p.vendor];

CREATE FULLTEXT INDEX feature_search IF NOT EXISTS
FOR (f:Feature) ON EACH [f.name, f.description];

// Verify Schema
// -------------
// Use these commands to verify (run separately):
// SHOW CONSTRAINTS;
// SHOW INDEXES;

// MongoDB initialization script
// This script runs when MongoDB container starts for the first time

db = db.getSiblingDB('samurai-dojo');

// Create collections with indexes
db.createCollection('users');
db.createCollection('userprofiles');
db.createCollection('companies');

// Create indexes for better performance
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "phoneNumber": 1 }, { unique: true });
db.users.createIndex({ "createdAt": 1 });

db.userprofiles.createIndex({ "userId": 1 }, { unique: true });
db.userprofiles.createIndex({ "industry": 1 });
db.userprofiles.createIndex({ "location": 1 });

db.companies.createIndex({ "domain": 1 }, { unique: true });
db.companies.createIndex({ "name": 1 });

print('✅ SamurAI Dojo database initialized successfully!');

console.log('🔍 Starting debug server...');

try {
  console.log('✅ Loading dotenv...');
  require('dotenv').config();
  
  console.log('✅ Loading express...');
  const express = require('express');
  
  console.log('✅ Loading mongoose...');
  const mongoose = require('mongoose');
  
  console.log('✅ Loading cors...');
  const cors = require('cors');
  
  console.log('✅ Environment check:');
  console.log('NODE_ENV:', process.env.NODE_ENV);
  console.log('PORT:', process.env.PORT);
  console.log('MONGODB_URI:', process.env.MONGODB_URI);
  console.log('OKTA_DOMAIN:', process.env.OKTA_DOMAIN);
  console.log('OKTA_CLIENT_ID:', process.env.OKTA_CLIENT_ID);
  
  console.log('✅ Creating Express app...');
  const app = express();
  
  console.log('✅ Testing basic middleware...');
  app.use(express.json());
  
  console.log('✅ Testing CORS...');
  app.use(cors());
  
  console.log('✅ Adding test route...');
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Debug server running' });
  });
  
  console.log('✅ Testing MongoDB connection...');
  mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  }).then(() => {
    console.log('✅ MongoDB connected successfully');
  }).catch(err => {
    console.error('❌ MongoDB connection failed:', err.message);
  });
  
  const PORT = process.env.PORT || 5000;
  console.log(`✅ Starting server on port ${PORT}...`);
  
  app.listen(PORT, () => {
    console.log(`🚀 Debug server running on port ${PORT}`);
  });

} catch (error) {
  console.error('❌ FATAL ERROR:', error);
  console.error('Stack trace:', error.stack);
  process.exit(1);
}

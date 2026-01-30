const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
require('dotenv').config();

console.log('✅ Basic imports loaded');

try {
  const app = express();
  console.log('✅ Express app created');

  // Basic middleware
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  }));
  
  app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
  }));
  
  app.use(express.json());
  app.use(morgan('dev'));
  console.log('✅ Basic middleware loaded');

  // Test route
  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });
  console.log('✅ Test route added');

  // Connect to MongoDB
  mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  }).then(() => {
    console.log('✅ MongoDB connected');
  }).catch(err => {
    console.error('❌ MongoDB error:', err.message);
  });

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Minimal server running on port ${PORT}`);
  });

} catch (error) {
  console.error('❌ Server error:', error);
  process.exit(1);
}

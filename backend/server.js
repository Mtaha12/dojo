const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const session = require('express-session');

require('dotenv').config();

console.log('🚀 Starting SamurAI Dojo Backend Server...');

try {
  // Import middleware and utilities
  const errorHandler = require('./middleware/errorHandler');
  const logger = require('./utils/logger');
  
  console.log('✅ Core imports loaded');

  const app = express();

  // Trust proxy for rate limiting behind reverse proxy
  app.set('trust proxy', 1);
  console.log('✅ Express app configured');

  // Security middleware
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        connectSrc: [
          "'self'", 
          "http://localhost:5000",
          "http://localhost:3000",
          "http://localhost:5173",
          "http://localhost:5175",
          "http://localhost:6000",
          "http://127.0.0.1:5000",
          "http://127.0.0.1:3000",
          "http://127.0.0.1:6000",
          "http://dojo.thesamurai.com",
          "http://dojo.thesamurai.com:5000",
          "http://dojo.thesamurai.com:3000",
          "https://api.github.com", 
          "https://api.linkedin.com", 
          "https://integrator-1868611.okta.com"
        ],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        fontSrc: ["'self'", "https:"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'self'"]
      }
    },
    crossOriginEmbedderPolicy: false
  }));
  console.log('✅ Security middleware loaded');

  // CORS configuration
  const corsOptions = {
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (process.env.NODE_ENV === 'development') return callback(null, true);
      
      const allowedOrigins = [
        process.env.CORS_ORIGIN || 'http://localhost:3000',
        'http://localhost:5173',
        'http://localhost:5175',
        'https://dojo.thesamurai.com',
        'https://dojo.thesamurai.com:3000',
        'http://dojo.thesamurai.com',
        'http://dojo.thesamurai.com:3000'
      ];
      
      if (allowedOrigins.indexOf(origin) !== -1) {
        return callback(null, true);
      }
      
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-refresh-token']
  };
  app.use(cors(corsOptions));
  console.log('✅ CORS configured');

  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { error: 'Too many requests' },
    standardHeaders: true,
    legacyHeaders: false
  });
  app.use('/api/', limiter);
  console.log('✅ Rate limiting configured');

  // Logging
  app.use(morgan('dev'));
  console.log('✅ Logging configured');

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  console.log('✅ Body parsing configured');

  // Session configuration
  app.use(session({
    secret: process.env.SESSION_SECRET || 'dev-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000
    }
  }));
  console.log('✅ Session middleware configured');

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV
    });
  });
  console.log('✅ Health endpoint configured');

  // Import and configure routes safely
  try {
    const authRoutes = require('./routes/auth');
    app.use('/api/auth', authRoutes);
    console.log('✅ Auth routes loaded');
  } catch (err) {
    console.warn('⚠️ Auth routes failed to load:', err.message);
  }

  try {
    const oktaAuthRoutes = require('./routes/oktaAuth');
    app.use('/api/auth/okta', oktaAuthRoutes);
    console.log('✅ Okta auth routes loaded');
  } catch (err) {
    console.warn('⚠️ Okta auth routes failed to load:', err.message);
  }

  try {
    const profilingRoutes = require('./routes/profiling');
    app.use('/api/profiling', profilingRoutes);
    console.log('✅ Profiling routes loaded');
  } catch (err) {
    console.warn('⚠️ Profiling routes failed to load:', err.message);
  }

  try {
    const companiesRoutes = require('./routes/companies');
    app.use('/api/companies', companiesRoutes);
    console.log('✅ Companies routes loaded');
  } catch (err) {
    console.warn('⚠️ Companies routes failed to load:', err.message);
  }

  try {
    const adminRoutes = require('./routes/admin');
    app.use('/api/admin', adminRoutes);
    console.log('✅ Admin routes loaded');
  } catch (err) {
    console.warn('⚠️ Admin routes failed to load:', err.message);
  }

  try {
    const userRoutes = require('./routes/users');
    app.use('/api/user', userRoutes);
    console.log('✅ User routes loaded');
  } catch (err) {
    console.warn('⚠️ User routes failed to load:', err.message);
  }

  try {
    const phoneVerificationRoutes = require('./routes/phoneVerification');
    app.use('/api/phone', phoneVerificationRoutes);
    console.log('✅ Phone verification routes loaded');
  } catch (err) {
    console.warn('⚠️ Phone verification routes failed to load:', err.message);
  }

  try {
    const workspaceRoutes = require('./routes/workspaces');
    app.use('/api/workspaces', workspaceRoutes);
    console.log('✅ Workspace routes loaded');
  } catch (err) {
    console.warn('⚠️ Workspace routes failed to load:', err.message);
  }

  try {
    const workspaceInvitationRoutes = require('./routes/workspaceInvitations');
    app.use('/api/workspace-invitations', workspaceInvitationRoutes);
    console.log('✅ Workspace Invitation routes loaded');
  } catch (err) {
    console.warn('⚠️ Workspace Invitation routes failed to load:', err.message);
  }

  try {
    const aiPipelineRoutes = require('./routes/aiPipeline');
    app.use('/api/ai', aiPipelineRoutes);
    console.log('✅ AI Pipeline proxy routes loaded');
  } catch (err) {
    console.warn('⚠️ AI Pipeline routes failed to load:', err.message);
  }

  try {
    const aiSolutionOptimizerRoutes = require('./routes/aiSolutionOptimizer');
    app.use('/api/solution-optimizer', aiSolutionOptimizerRoutes);
    console.log('✅ Solution Optimizer AI routes loaded (OpenAI + Neo4j)');
  } catch (err) {
    console.warn('⚠️ Solution Optimizer routes failed to load:', err.message);
  }

  try {
    const useCasesRoutes = require('./routes/useCases');
    app.use('/api/use-cases', useCasesRoutes);
    console.log('✅ Use Cases routes loaded');
  } catch (err) {
    console.warn('⚠️ Use Cases routes failed to load:', err.message);
  }

  try {
    const productsRoutes = require('./routes/products');
    app.use('/api/products', productsRoutes);
    console.log('✅ Products routes loaded (Neo4j)');
  } catch (err) {
    console.warn('⚠️ Products routes failed to load:', err.message);
  }

  try {
    const labDeploymentRoutes = require('./routes/labDeployment');
    app.use('/api/lab-deployment', labDeploymentRoutes);
    console.log('✅ Lab deployment routes loaded (Neo4j)');
  } catch (err) {
    console.warn('⚠️ Lab deployment routes failed to load:', err.message);
  }

  try {
    const labsRoutes = require('./routes/labs');
    app.use('/api/labs', labsRoutes);
    console.log('✅ Labs management routes loaded (MongoDB)');
  } catch (err) {
    console.warn('⚠️ Labs routes failed to load:', err.message);
  }

  try {
    const productSelectionRoutes = require('./routes/productSelection');
    app.use('/api/product-selections', productSelectionRoutes);
    console.log('✅ Product selection routes loaded (MongoDB + Neo4j)');
  } catch (err) {
    console.warn('⚠️ Product selection routes failed to load:', err.message);
  }

  try {
    const aiRecommendationsRoutes = require('./routes/aiRecommendations');
    app.use('/api/ai-recommendations', aiRecommendationsRoutes);
    console.log('✅ AI Recommendations routes loaded (OpenAI + Neo4j)');
  } catch (err) {
    console.warn('⚠️ AI Recommendations routes failed to load:', err.message);
  }

  try {
    const aiChatRoutes = require('./routes/aiChat');
    app.use('/api/ai-chat', aiChatRoutes);
    console.log('✅ AI Chat routes loaded (OpenAI + Neo4j + Conversation History)');
  } catch (err) {
    console.warn('⚠️ AI Chat routes failed to load:', err.message);
  }

  try {
    const fileRoutes = require('./routes/files');
    app.use('/api/files', fileRoutes);
    console.log('✅ File upload routes loaded (GridFS + AI Parsing)');
  } catch (err) {
    console.warn('⚠️ File routes failed to load:', err.message);
  }

  // 404 handler for API routes
  app.use('/api/*', (req, res) => {
    res.status(404).json({
      error: 'API endpoint not found',
      path: req.originalUrl,
      method: req.method
    });
  });

  // Global error handler
  app.use(errorHandler);
  console.log('✅ Error handling configured');

  // Database connection
  const connectDB = async () => {
    try {
      const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/samurai-dojo';
      
      await mongoose.connect(mongoURI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });
      
      console.log(`✅ MongoDB Connected: ${mongoose.connection.host}`);
      logger.info(`MongoDB Connected: ${mongoose.connection.host}`);
    } catch (error) {
      console.error('❌ Database connection error:', error.message);
      logger.error('Database connection error:', error);
      process.exit(1);
    }
  };

  // Start server
  const PORT = process.env.PORT || 5000;

  const startServer = async () => {
    try {
      // Connect to MongoDB
      await connectDB();
      
      // Connect to Neo4j V2
      try {
        const neo4jServiceV2 = require('./services/neo4jServiceV2');
        await neo4jServiceV2.connect();
        console.log('✅ Neo4j V2 service initialized');
      } catch (neo4jError) {
        console.warn('⚠️ Neo4j V2 connection failed:', neo4jError.message);
        console.warn('Products API may not work correctly');
      }
      
      const server = app.listen(PORT, () => {
        console.log(`🚀 SamurAI Dojo Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
        logger.info(`🚀 SamurAI Dojo Server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
      });

      // Graceful shutdown
      process.on('SIGTERM', async () => {
        console.log('SIGTERM received. Shutting down gracefully...');
        logger.info('SIGTERM received. Shutting down gracefully...');
        server.close(async () => {
          await mongoose.connection.close();
          
          // Close Neo4j connection
          try {
            const neo4jServiceV2 = require('./services/neo4jServiceV2');
            await neo4jServiceV2.close();
          } catch (e) {
            console.warn('Neo4j close error:', e.message);
          }
          
          process.exit(0);
        });
      });

      return server;
    } catch (error) {
      console.error('❌ Server startup error:', error);
      process.exit(1);
    }
  };

  // Start the server
  if (require.main === module) {
    startServer();
  }

  // Global error handlers
  process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught exception:', err);
    logger.error('Uncaught exception:', err);
  });

  process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled rejection:', err);
    logger.error('Unhandled rejection:', err);
  });

  module.exports = app;

} catch (err) {
  console.error('❌ Fatal startup error:', err);
  process.exit(1);
}

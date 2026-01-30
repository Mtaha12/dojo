/**
 * File Upload Middleware
 * Uses GridFS for MongoDB file storage
 */

const multer = require('multer');
const { GridFsStorage } = require('multer-gridfs-storage');
const crypto = require('crypto');
const path = require('path');
const logger = require('../utils/logger');

// MongoDB connection string
const mongoURI = process.env.MONGODB_URI;

// Allowed file types
const ALLOWED_FILE_TYPES = {
  // Images (for network diagrams, screenshots)
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  
  // Documents
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  
  // Logs
  'text/log': 'log',
  'application/x-log': 'log',
  
  // JSON (for config files)
  'application/json': 'json',
  'text/json': 'json'
};

// Max file size: 50MB
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// Create GridFS storage
const storage = new GridFsStorage({
  url: mongoURI,
  options: { useNewUrlParser: true, useUnifiedTopology: true },
  file: (req, file) => {
    return new Promise((resolve, reject) => {
      crypto.randomBytes(16, (err, buf) => {
        if (err) {
          return reject(err);
        }
        
        const filename = buf.toString('hex') + path.extname(file.originalname);
        const fileInfo = {
          filename: filename,
          bucketName: 'uploads', // Collection name: uploads.files, uploads.chunks
          metadata: {
            originalName: file.originalname,
            mimeType: file.mimetype,
            userId: req.user?._id || req.user?.id,
            workspaceId: req.body?.workspaceId,
            chatSessionId: req.body?.sessionId,
            uploadedAt: new Date()
          }
        };
        
        logger.info(`📤 Uploading file: ${file.originalname} (${file.mimetype})`);
        resolve(fileInfo);
      });
    });
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  // Check if file type is allowed
  if (ALLOWED_FILE_TYPES[file.mimetype]) {
    logger.info(`✅ File type allowed: ${file.mimetype}`);
    cb(null, true);
  } else {
    logger.warn(`❌ File type not allowed: ${file.mimetype}`);
    cb(new Error(`File type not supported. Allowed types: ${Object.keys(ALLOWED_FILE_TYPES).join(', ')}`), false);
  }
};

// Create multer upload instance
const upload = multer({
  storage: storage,
  limits: {
    fileSize: MAX_FILE_SIZE
  },
  fileFilter: fileFilter
});

// Export configurations
module.exports = {
  upload,
  ALLOWED_FILE_TYPES,
  MAX_FILE_SIZE,
  
  // Helper to check file type category
  getFileCategory: (mimeType) => {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType === 'application/pdf') return 'pdf';
    if (mimeType.includes('log') || mimeType === 'text/plain') return 'log';
    if (mimeType.includes('json')) return 'json';
    return 'other';
  }
};

/**
 * File Model
 * Stores uploaded file metadata and AI-parsed context
 */

const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  // User & Workspace
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
    index: true
  },
  
  // File Information
  fileName: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  fileType: {
    type: String, // pdf, png, jpg, log, txt, etc.
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number, // bytes
    required: true
  },
  
  // Storage (GridFS)
  gridFsId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  
  // AI Parsing Results
  parsedContext: {
    // Text extracted from file
    extractedText: String,
    
    // For network diagrams/images
    visualAnalysis: {
      description: String,
      entities: [String], // Detected entities (servers, firewalls, etc.)
      technologies: [String], // Detected technologies
      topology: String // Network topology description
    },
    
    // For security logs
    securityAnalysis: {
      vulnerabilities: [String],
      threats: [String],
      recommendations: [String],
      severity: String // low, medium, high, critical
    },
    
    // General context for AI recommendations
    keywords: [String],
    summary: String,
    relevantProducts: [Number] // Product IDs that might be relevant
  },
  
  // Metadata
  uploadedAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  parsedAt: {
    type: Date
  },
  isParsed: {
    type: Boolean,
    default: false
  },
  parseError: String,
  
  // Conversation Context
  chatSessionId: {
    type: String,
    index: true
  },
  messageId: String, // ID of chat message this file was uploaded with
  
  // Status
  status: {
    type: String,
    enum: ['uploading', 'uploaded', 'parsing', 'parsed', 'error'],
    default: 'uploaded'
  }
}, {
  timestamps: true
});

// Indexes for performance
fileSchema.index({ userId: 1, uploadedAt: -1 });
fileSchema.index({ workspaceId: 1, uploadedAt: -1 });
fileSchema.index({ chatSessionId: 1 });
fileSchema.index({ status: 1 });

// Methods
fileSchema.methods.markAsParsed = function(parsedData) {
  this.parsedContext = parsedData;
  this.isParsed = true;
  this.parsedAt = new Date();
  this.status = 'parsed';
  return this.save();
};

fileSchema.methods.markAsError = function(error) {
  this.parseError = error;
  this.status = 'error';
  return this.save();
};

// Virtual for file URL (will serve from GridFS)
fileSchema.virtual('fileUrl').get(function() {
  return `/api/files/${this._id}`;
});

// Ensure virtuals are included in JSON
fileSchema.set('toJSON', { virtuals: true });
fileSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('File', fileSchema);

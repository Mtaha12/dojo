/**
 * File Upload Routes
 * Handle file upload, storage, and retrieval
 */

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { upload } = require('../middleware/uploadMiddleware');
const aiFileParsingService = require('../services/aiFileParsingService');
const File = require('../models/File');
const logger = require('../utils/logger');
const { protect } = require('../middleware/auth');

/**
 * @route   POST /api/files/upload
 * @desc    Upload file (with optional AI parsing)
 * @access  Protected
 */
router.post('/upload', protect, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    logger.info(`✅ File uploaded: ${req.file.filename}`);

    // Create file record
    const fileRecord = new File({
      userId: req.user._id || req.user.id,
      workspaceId: req.body.workspaceId,
      fileName: req.file.filename,
      originalName: req.file.originalname,
      fileType: req.file.originalname.split('.').pop().toLowerCase(),
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      gridFsId: req.file.id,
      chatSessionId: req.body.sessionId,
      messageId: req.body.messageId,
      status: 'uploaded'
    });

    await fileRecord.save();

    // Start AI parsing asynchronously (don't wait for it)
    const parseImmediately = req.body.parse === 'true' || req.body.parse === true;
    
    if (parseImmediately) {
      logger.info(`🤖 Starting AI parsing for file: ${fileRecord._id}`);
      fileRecord.status = 'parsing';
      await fileRecord.save();
      
      // Parse in background
      parseFileInBackground(fileRecord._id, req.file);
    }

    res.json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        fileId: fileRecord._id,
        fileName: fileRecord.originalName,
        fileSize: fileRecord.fileSize,
        fileType: fileRecord.fileType,
        fileUrl: fileRecord.fileUrl,
        status: fileRecord.status,
        uploadedAt: fileRecord.uploadedAt
      }
    });
  } catch (error) {
    logger.error(`❌ File upload error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to upload file',
      error: error.message
    });
  }
});

/**
 * Parse file in background
 */
async function parseFileInBackground(fileId, fileInfo) {
  try {
    const fileRecord = await File.findById(fileId);
    if (!fileRecord) return;

    // Get file from GridFS
    const gfs = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: 'uploads'
    });

    const downloadStream = gfs.openDownloadStream(fileInfo.id);
    const chunks = [];
    
    downloadStream.on('data', (chunk) => chunks.push(chunk));
    downloadStream.on('end', async () => {
      try {
        const fileBuffer = Buffer.concat(chunks);
        
        // Parse with AI
        const parsedContext = await aiFileParsingService.parseFile(
          fileBuffer,
          fileRecord.originalName,
          fileRecord.mimeType
        );

        // Save parsed context
        await fileRecord.markAsParsed(parsedContext);
        logger.info(`✅ File parsed successfully: ${fileId}`);
      } catch (parseError) {
        logger.error(`❌ File parsing failed: ${parseError.message}`);
        await fileRecord.markAsError(parseError.message);
      }
    });

    downloadStream.on('error', async (error) => {
      logger.error(`❌ GridFS download error: ${error.message}`);
      await fileRecord.markAsError(error.message);
    });
  } catch (error) {
    logger.error(`❌ Background parsing error: ${error.message}`);
  }
}

/**
 * @route   GET /api/files/:id
 * @desc    Get file by ID (download or view)
 * @access  Protected
 */
router.get('/:id', protect, async (req, res) => {
  try {
    const fileRecord = await File.findById(req.params.id);
    
    if (!fileRecord) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check ownership
    if (fileRecord.userId.toString() !== (req.user._id || req.user.id).toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Stream file from GridFS
    const gfs = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: 'uploads'
    });

    const downloadStream = gfs.openDownloadStream(fileRecord.gridFsId);

    // Set headers
    res.set('Content-Type', fileRecord.mimeType);
    res.set('Content-Disposition', `inline; filename="${fileRecord.originalName}"`);

    downloadStream.pipe(res);

    downloadStream.on('error', (error) => {
      logger.error(`❌ File stream error: ${error.message}`);
      res.status(500).json({
        success: false,
        message: 'Failed to retrieve file'
      });
    });
  } catch (error) {
    logger.error(`❌ Get file error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to get file',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/files/:id/metadata
 * @desc    Get file metadata and parsed context
 * @access  Protected
 */
router.get('/:id/metadata', protect, async (req, res) => {
  try {
    const fileRecord = await File.findById(req.params.id);
    
    if (!fileRecord) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check ownership
    if (fileRecord.userId.toString() !== (req.user._id || req.user.id).toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: {
        fileId: fileRecord._id,
        fileName: fileRecord.originalName,
        fileSize: fileRecord.fileSize,
        fileType: fileRecord.fileType,
        mimeType: fileRecord.mimeType,
        fileUrl: fileRecord.fileUrl,
        status: fileRecord.status,
        isParsed: fileRecord.isParsed,
        parsedContext: fileRecord.parsedContext,
        uploadedAt: fileRecord.uploadedAt,
        parsedAt: fileRecord.parsedAt
      }
    });
  } catch (error) {
    logger.error(`❌ Get metadata error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to get file metadata',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/files/session/:sessionId
 * @desc    Get all files for a chat session
 * @access  Protected
 */
router.get('/session/:sessionId', protect, async (req, res) => {
  try {
    const files = await File.find({
      chatSessionId: req.params.sessionId,
      userId: req.user._id || req.user.id
    }).sort({ uploadedAt: -1 });

    res.json({
      success: true,
      data: files.map(file => ({
        fileId: file._id,
        fileName: file.originalName,
        fileSize: file.fileSize,
        fileType: file.fileType,
        fileUrl: file.fileUrl,
        status: file.status,
        isParsed: file.isParsed,
        uploadedAt: file.uploadedAt
      }))
    });
  } catch (error) {
    logger.error(`❌ Get session files error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to get session files',
      error: error.message
    });
  }
});

/**
 * @route   DELETE /api/files/:id
 * @desc    Delete file
 * @access  Protected
 */
router.delete('/:id', protect, async (req, res) => {
  try {
    const fileRecord = await File.findById(req.params.id);
    
    if (!fileRecord) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check ownership
    if (fileRecord.userId.toString() !== (req.user._id || req.user.id).toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Delete from GridFS
    const gfs = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: 'uploads'
    });

    await gfs.delete(fileRecord.gridFsId);

    // Delete file record
    await File.findByIdAndDelete(req.params.id);

    logger.info(`🗑️ File deleted: ${req.params.id}`);

    res.json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    logger.error(`❌ Delete file error: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Failed to delete file',
      error: error.message
    });
  }
});

module.exports = router;

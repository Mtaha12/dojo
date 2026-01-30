const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error with request context
  logger.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = `Resource not found with ID: ${err.value}`;
    error = { message, statusCode: 404 };
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    const message = `${field.charAt(0).toUpperCase() + field.slice(1)} '${value}' already exists`;
    error = { message, statusCode: 409 };
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(val => ({
      field: val.path,
      message: val.message
    }));
    error = { 
      message: 'Validation failed', 
      statusCode: 400,
      errors: errors
    };
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid authentication token';
    error = { message, statusCode: 401 };
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Authentication token has expired';
    error = { message, statusCode: 401 };
  }

  // Rate limiting errors
  if (err.status === 429) {
    const message = 'Too many requests, please try again later';
    error = { message, statusCode: 429 };
  }

  // Express-validator errors
  if (err.type === 'entity.parse.failed') {
    const message = 'Invalid JSON format';
    error = { message, statusCode: 400 };
  }

  // Multer errors (file upload)
  if (err.code === 'LIMIT_FILE_SIZE') {
    const message = 'File size too large';
    error = { message, statusCode: 400 };
  }

  // Email service errors
  if (err.code === 'EAUTH' || err.code === 'ECONNECTION') {
    const message = 'Email service temporarily unavailable';
    error = { message, statusCode: 503 };
  }

  // DNS resolution errors
  if (err.code === 'ENOTFOUND' || err.code === 'ENOENT') {
    const message = 'Domain validation failed';
    error = { message, statusCode: 400 };
  }

  // Network timeout errors
  if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
    const message = 'External service temporarily unavailable';
    error = { message, statusCode: 503 };
  }

  // Custom application errors
  if (err.isOperational) {
    error = { 
      message: err.message, 
      statusCode: err.statusCode || 500,
      ...(err.errors && { errors: err.errors })
    };
  }

  res.status(error.statusCode || 500).json({
    status: error.statusCode < 500 ? 'fail' : 'error',
    message: error.message || 'Internal Server Error',
    ...(error.errors && { errors: error.errors }),
    ...(process.env.NODE_ENV === 'development' && { 
      stack: err.stack,
      originalError: err.name
    })
  });
};

module.exports = errorHandler;

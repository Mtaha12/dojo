// Error handling utility for consistent error management across the app

export class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Extract meaningful error message from API response
export const extractErrorMessage = (error) => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  
  if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
    return error.response.data.errors.map(err => err.msg || err.message || err).join(', ');
  }

  if (error.message) {
    return error.message;
  }

  return 'An unexpected error occurred';
};

// Extract validation errors for form display
export const extractValidationErrors = (error) => {
  const validationErrors = {};

  if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
    error.response.data.errors.forEach(err => {
      // Handle both 'field'/'message' and 'path'/'msg' formats
      const fieldName = err.field || err.path;
      const errorMessage = err.msg || err.message;
      
      if (fieldName && errorMessage) {
        validationErrors[fieldName] = errorMessage;
      }
    });
  }

  return validationErrors;
};

// Check if error is a network error
export const isNetworkError = (error) => {
  return !error.response && (
    error.code === 'NETWORK_ERROR' ||
    error.code === 'ECONNREFUSED' ||
    error.code === 'ETIMEDOUT' ||
    error.message === 'Network Error'
  );
};

// Check if error is a server error (5xx)
export const isServerError = (error) => {
  return error.response?.status >= 500;
};

// Check if error is a client error (4xx)
export const isClientError = (error) => {
  return error.response?.status >= 400 && error.response?.status < 500;
};

// Get user-friendly error message based on error type
export const getUserFriendlyMessage = (error) => {
  if (isNetworkError(error)) {
    return 'Unable to connect to the server. Please check your internet connection and try again.';
  }

  if (isServerError(error)) {
    return 'Server error occurred. Please try again later or contact support if the problem persists.';
  }

  const statusCode = error.response?.status;

  switch (statusCode) {
    case 400:
      return extractErrorMessage(error);
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource was not found.';
    case 409:
      return extractErrorMessage(error);
    case 422:
      return 'Please check your input and try again.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    default:
      return extractErrorMessage(error);
  }
};

// Log error for debugging (in development)
export const logError = (error, context = '') => {
  if (import.meta.env.VITE_ENABLE_DEBUG === 'true') {
    console.group(`🚨 Error ${context ? `in ${context}` : ''}`);
    console.error('Error object:', error);
    console.error('Error message:', extractErrorMessage(error));
    console.error('Status code:', error.response?.status);
    console.error('Response data:', error.response?.data);
    console.groupEnd();
  }
};

// Handle different types of errors with appropriate user feedback
export const handleError = (error, context = '', showToast = true) => {
  logError(error, context);

  const message = getUserFriendlyMessage(error);
  const validationErrors = extractValidationErrors(error);

  if (showToast) {
    // This will be implemented when we add the toast system
    console.error(`Error in ${context}:`, message);
  }

  return {
    message,
    validationErrors,
    statusCode: error.response?.status,
    isNetworkError: isNetworkError(error),
    isServerError: isServerError(error)
  };
};

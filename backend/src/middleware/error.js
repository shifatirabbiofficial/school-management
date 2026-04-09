const { sendError } = require('../utils/response');

// 404 handler
const notFound = (req, res, next) => {
  next({ statusCode: 404, message: `Route not found: ${req.originalUrl}` });
};

// Global error handler
const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`, err.stack ? `\n${err.stack}` : '');

  // MySQL errors
  if (err.code === 'ER_DUP_ENTRY') {
    return sendError(res, 'Duplicate entry — this record already exists.', 409);
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return sendError(res, 'Referenced record does not exist.', 400);
  }

  const statusCode = err.statusCode || 500;
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'Internal server error'
      : err.message || 'Internal server error';

  return sendError(res, message, statusCode);
};

module.exports = { notFound, errorHandler };

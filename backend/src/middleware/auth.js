const { verifyAccessToken } = require('../utils/jwt');
const { sendError } = require('../utils/response');

// Verify JWT access token
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'Access token required', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 'Access token expired', 401);
    }
    return sendError(res, 'Invalid access token', 401);
  }
};

// Role-based authorization
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 'Unauthorized', 401);
    }
    if (!roles.includes(req.user.role)) {
      return sendError(res, `Access denied. Required role(s): ${roles.join(', ')}`, 403);
    }
    next();
  };
};

// Admin only shorthand
const adminOnly = authorize('admin');

// Admin or Teacher
const staffOnly = authorize('admin', 'teacher', 'staff');

module.exports = { authenticate, authorize, adminOnly, staffOnly };

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { AppError } = require('./errorHandler');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  if (req.cookies && req.cookies.ic_token) {
    return req.cookies.ic_token;
  }
  return null;
}

async function authenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      return next(new AppError('User account not found or inactive', 401));
    }
    if (decoded.sv !== undefined && decoded.sv !== user.sessionVersion) {
      return next(new AppError('Session has been invalidated. Please sign in again.', 401));
    }

    req.user = user;
    next();
  } catch (err) {
    next(new AppError('Invalid or expired authentication token', 401));
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next();
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub);
    if (user && user.isActive && (decoded.sv === undefined || decoded.sv === user.sessionVersion)) {
      req.user = user;
    }
  } catch (_err) {
    // Ignore invalid optional token
  }
  next();
}

function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Forbidden: insufficient role permissions', 403));
    }
    next();
  };
}

module.exports = { authenticate, optionalAuth, authorize, extractToken };

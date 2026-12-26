// backend/middleware/auth.js
// Protects routes - verifies JWT token

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getSessionToken } = require('./sessionCookie');

function getRequestToken(req) {
  const authorization = req.headers.authorization || '';
  if (/^Bearer\s/i.test(authorization)) {
    const bearerToken = authorization.slice(7).trim();
    if (bearerToken) return bearerToken;
  }
  return getSessionToken(req.headers.cookie || '');
}

exports.protect = async (req, res, next) => {
  const token = getRequestToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized. Please login.'
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Not authorized. Invalid token.'
    });
  }
  if (!decoded.id) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized. Invalid token.'
    });
  }

  let user;
  try {
    user = await User.findById(decoded.id);
  } catch (error) {
    return next(error);
  }
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'User not found. Token invalid.'
    });
  }

  req.user = user;
  return next();
};

exports.optionalAuth = async (req, res, next) => {
  const token = getRequestToken(req);
  if (!token || !process.env.JWT_SECRET) {
    req.user = null;
    return next();
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    req.user = null;
    return next();
  }
  if (!decoded.id) {
    req.user = null;
    return next();
  }

  try {
    req.user = await User.findById(decoded.id) || null;
    return next();
  } catch (error) {
    return next(error);
  }
};

exports.allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'You do not have permission to perform this action',
    });
  }
  next();
};
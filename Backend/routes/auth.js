// backend/routes/auth.js
// Authentication routes

const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect, optionalAuth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimits');

// Public routes (no authentication required)
router.post('/signup', authLimiter, authController.signup);
router.post('/login', authLimiter, authController.login);
router.get('/session', optionalAuth, authController.getSession);

// Protected routes (authentication required)
router.get('/me', protect, authController.getMe);
router.post('/logout', protect, authController.logout);

module.exports = router;
// backend/controllers/authController.js
const User = require('../models/User');
const jwt  = require('jsonwebtoken');
const crypto = require('node:crypto');
const { SESSION_COOKIE_NAME, sessionCookieOptions } = require('../middleware/sessionCookie');

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

// ── SIGNUP ────────────────────────────────────────────────────────────────────
exports.signup = async (req, res) => {
  try {
    const { name, email, password, role, recruiterSignupCode } = req.body || {};
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (
      normalizedName.length < 2 ||
      normalizedName.length > 100 ||
      /[\u0000-\u001f\u007f]/.test(normalizedName) ||
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
      typeof password !== 'string' ||
      password.length < 6 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide a valid name and email, and a password of at least 6 characters.',
      });
    }

    if (role === 'recruiter') {
      const expectedCode = process.env.RECRUITER_SIGNUP_CODE;
      if (!expectedCode) {
        return res.status(503).json({
          success: false,
          message: 'Recruiter signup is unavailable until an admin configures an invite code.',
        });
      }

      const providedCode = typeof recruiterSignupCode === 'string' ? recruiterSignupCode.trim() : '';
      const expectedDigest = crypto.createHash('sha256').update(expectedCode).digest();
      const providedDigest = crypto.createHash('sha256').update(providedCode).digest();
      if (!providedCode || !crypto.timingSafeEqual(providedDigest, expectedDigest)) {
        return res.status(403).json({ success: false, message: 'A valid recruiter invite code is required.' });
      }
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    // Accept 'candidate' or 'recruiter' from signup form; default to 'candidate'
    const allowedRoles = ['candidate', 'recruiter'];
    const userRole = allowedRoles.includes(role) ? role : 'candidate';

    const user = await User.create({ name: normalizedName, email: normalizedEmail, password, role: userRole });
    const token = generateToken(user._id);

    res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions());
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar, role: user.role }
    });

  } catch (error) {
    console.error('Signup error:', error.message);
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'User with this email already exists' });
    }
    return res.status(500).json({ success: false, message: 'Error creating user' });
  }
};

// ── LOGIN ─────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      typeof password !== 'string' ||
      !password ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id);

    res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions());
    res.status(200).json({
      success: true,
      message: 'Login successful',
      user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar, role: user.role }
    });

  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ success: false, message: 'Error logging in' });
  }
};

// ── GET ME ────────────────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar, role: user.role, createdAt: user.createdAt }
    });
  } catch (error) {
    console.error('Get user error:', error.message);
    res.status(500).json({ success: false, message: 'Error fetching user' });
  }
};

exports.getSession = (req, res) => {
  const user = req.user;
  return res.status(200).json({
    success: true,
    authenticated: Boolean(user),
    user: user
      ? {
          id: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          role: user.role,
          createdAt: user.createdAt,
        }
      : null,
  });
};

// ── LOGOUT ────────────────────────────────────────────────────────────────────
exports.logout = async (req, res) => {
  const options = sessionCookieOptions();
  delete options.maxAge;
  res.clearCookie(SESSION_COOKIE_NAME, options);
  res.status(200).json({ success: true, message: 'Logout successful' });
};
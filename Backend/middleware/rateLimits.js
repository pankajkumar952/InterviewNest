const { rateLimit } = require('express-rate-limit');

const createLimiter = (limit, message) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message },
});

module.exports = {
  authLimiter: createLimiter(10, 'Too many authentication attempts. Try again later.'),
  aiLimiter: createLimiter(40, 'Too many AI requests. Try again later.'),
  emailLimiter: createLimiter(5, 'Too many email requests. Try again later.'),
};

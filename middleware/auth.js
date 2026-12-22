const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('./errorHandler');

/**
 * Role 3: Verify JWT from Authorization Bearer header and attach req.user.
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Not authorized: missing Bearer token', 401));
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return next(new AppError('Not authorized: empty token', 401));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return next(new AppError('Not authorized: user no longer exists', 401));
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = protect;

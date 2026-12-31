const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('../middleware/errorHandler');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  regNo: user.regNo,
  role: user.role,
  subject: user.subject || '',
  createdAt: user.createdAt,
});

/**
 * Role 1: Register a new student account.
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { name, regNo, password } = req.body;
    const normalizedRegNo = regNo.trim().toUpperCase();

    const existingUser = await User.findOne({ regNo: normalizedRegNo });
    if (existingUser) {
      return next(new AppError('An account with this registration number already exists', 409));
    }

    // Public registration only creates student accounts
    const user = await User.create({
      name,
      regNo: normalizedRegNo,
      password,
      role: 'student',
    });

    const token = signToken(user);

    res.status(201).json({
      success: true,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 1 & 2: Authenticate user and issue JWT.
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { regNo, password } = req.body;
    const normalizedRegNo = regNo.trim().toUpperCase();

    const user = await User.findOne({ regNo: normalizedRegNo }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError('Invalid registration number or password', 401));
    }

    const token = signToken(user);

    res.status(200).json({
      success: true,
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 2: Get currently authenticated user's profile.
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: formatUser(req.user),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Role 2: Update currently authenticated user's name or password.
 * PUT /api/auth/me
 */
const updateMe = async (req, res, next) => {
  try {
    const { name, password } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      return next(new AppError('User not found', 404));
    }

    if (name !== undefined) {
      user.name = name;
    }
    if (password !== undefined) {
      user.password = password;
    }

    await user.save();

    res.status(200).json({
      success: true,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateMe,
};

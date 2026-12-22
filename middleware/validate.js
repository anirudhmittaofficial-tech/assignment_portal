const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const { USER_ROLES } = require('../models/User');
const { ASSIGNMENT_STATUSES } = require('../models/Assignment');
const { AppError } = require('./errorHandler');

/**
 * Collect express-validator errors and return 400 with field details.
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  return res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors: errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    })),
  });
};

const validateObjectId = (paramName = 'id') => (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params[paramName])) {
    return next(new AppError(`Invalid ${paramName} format`, 400));
  }
  next();
};

const validateRegister = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(USER_ROLES)
    .withMessage(`Role must be one of: ${USER_ROLES.join(', ')}`),
  handleValidationErrors,
];

const validateLogin = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors,
];

const validateUpdateProfile = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('password')
    .optional()
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  handleValidationErrors,
];

const validateCreateAssignment = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 3, max: 150 })
    .withMessage('Title must be between 3 and 150 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('deadline')
    .notEmpty()
    .withMessage('Deadline is required')
    .isISO8601()
    .withMessage('Deadline must be a valid ISO 8601 date'),
  body('maxScore')
    .optional()
    .isFloat({ min: 1, max: 1000 })
    .withMessage('Max score must be between 1 and 1000'),
  body('status')
    .optional()
    .isIn(ASSIGNMENT_STATUSES)
    .withMessage(`Status must be one of: ${ASSIGNMENT_STATUSES.join(', ')}`),
  handleValidationErrors,
];

const validateUpdateAssignment = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Title must be between 3 and 150 characters'),
  body('description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Description cannot be empty')
    .isLength({ max: 5000 })
    .withMessage('Description cannot exceed 5000 characters'),
  body('deadline')
    .optional()
    .isISO8601()
    .withMessage('Deadline must be a valid ISO 8601 date'),
  body('maxScore')
    .optional()
    .isFloat({ min: 1, max: 1000 })
    .withMessage('Max score must be between 1 and 1000'),
  body('status')
    .optional()
    .isIn(ASSIGNMENT_STATUSES)
    .withMessage(`Status must be one of: ${ASSIGNMENT_STATUSES.join(', ')}`),
  handleValidationErrors,
];

const validateCreateSubmission = [
  body('content')
    .optional()
    .trim()
    .isLength({ max: 10000 })
    .withMessage('Content cannot exceed 10000 characters'),
  body('fileUrl')
    .optional()
    .trim()
    .isURL({ require_protocol: true })
    .withMessage('fileUrl must be a valid URL including protocol (http/https)'),
  body().custom((value) => {
    const hasContent = typeof value.content === 'string' && value.content.trim().length > 0;
    const hasFile = typeof value.fileUrl === 'string' && value.fileUrl.trim().length > 0;
    if (!hasContent && !hasFile) {
      throw new Error('Either content or fileUrl must be provided');
    }
    return true;
  }),
  handleValidationErrors,
];

const validateGradeSubmission = [
  body('score')
    .notEmpty()
    .withMessage('Score is required')
    .isFloat({ min: 0 })
    .withMessage('Score must be a non-negative number'),
  body('feedback')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Feedback cannot exceed 2000 characters'),
  handleValidationErrors,
];

module.exports = {
  handleValidationErrors,
  validateObjectId,
  validateRegister,
  validateLogin,
  validateUpdateProfile,
  validateCreateAssignment,
  validateUpdateAssignment,
  validateCreateSubmission,
  validateGradeSubmission,
};

const express = require('express');
const {
  register,
  login,
  getMe,
  updateMe,
} = require('../controllers/authController');
const protect = require('../middleware/auth');
const {
  validateRegister,
  validateLogin,
  validateUpdateProfile,
} = require('../middleware/validate');

const router = express.Router();

// Role 1: Public authentication endpoints
router.post('/register', validateRegister, register);
router.post('/login', validateLogin, login);

// Role 2: Authenticated user profile endpoints
router.get('/me', protect, getMe);
router.put('/me', protect, validateUpdateProfile, updateMe);

module.exports = router;

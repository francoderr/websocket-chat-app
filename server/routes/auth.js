const express = require('express');
const { check } = require('express-validator');
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');

const router = express.Router();

// Register a new user
// POST /api/auth/register
router.post(
  '/register',
  [
    check('username', 'Username is required').notEmpty().trim(),
    check('username', 'Username must be at least 3 characters').isLength({ min: 3 }),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password must be at least 6 characters').isLength({ min: 6 })
  ],
  authController.register
);

// Login user
// POST /api/auth/login
router.post(
  '/login',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password is required').exists()
  ],
  authController.login
);

// Get current user profile
// GET /api/auth/me
router.get('/me', auth, authController.getMe);

// Logout user
// POST /api/auth/logout
router.post('/logout', auth, authController.logout);

module.exports = router;

const express = require('express');
const router = express.Router();
const { register, login, getMe, registerValidation, loginValidation } = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');

// POST /api/auth/register — Register new user
router.post('/register', registerValidation, register);

// POST /api/auth/login — Login and get JWT
router.post('/login', loginValidation, login);

// GET /api/auth/me — Get current user profile
router.get('/me', verifyToken, getMe);

module.exports = router;

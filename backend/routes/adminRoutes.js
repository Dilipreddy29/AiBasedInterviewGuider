const express = require('express');
const router = express.Router();
const {
    getAllUsers,
    toggleUserStatus,
    getSystemReports
} = require('../controllers/adminController');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

// All admin routes require authentication + admin role
router.use(verifyToken, requireAdmin);

// GET /api/admin/users — List all users
router.get('/users', getAllUsers);

// PUT /api/admin/users/:id/status — Toggle user active/inactive
router.put('/users/:id/status', toggleUserStatus);

// GET /api/admin/reports — System-wide reports & stats
router.get('/reports', getSystemReports);

module.exports = router;

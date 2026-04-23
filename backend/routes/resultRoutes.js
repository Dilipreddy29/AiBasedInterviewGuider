const express = require('express');
const router = express.Router();
const {
    storeResult,
    getUserResults,
    getResult,
    getAllResults
} = require('../controllers/resultController');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

// POST /api/results — Store interview result
router.post('/', verifyToken, storeResult);

// GET /api/results/all — All results (admin)
router.get('/all', verifyToken, requireAdmin, getAllResults);

// GET /api/results/user/:id — User's result history
router.get('/user/:id', verifyToken, getUserResults);

// GET /api/results/:id — Specific result details
router.get('/:id', verifyToken, getResult);

module.exports = router;

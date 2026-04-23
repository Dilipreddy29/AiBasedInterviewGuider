const express = require('express');
const router = express.Router();
const {
    getQuestions,
    getAllQuestions,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    addQuestionValidation
} = require('../controllers/questionController');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');
const memoryCache = require('../middleware/cacheMiddleware');

// GET /api/questions — Filtered questions for interview use
router.get('/', verifyToken, memoryCache(60), getQuestions);

// GET /api/questions/all — All questions (admin)
router.get('/all', verifyToken, requireAdmin, getAllQuestions);

// POST /api/questions — Add new question (admin)
router.post('/', verifyToken, requireAdmin, addQuestionValidation, addQuestion);

// PUT /api/questions/:id — Update question (admin)
router.put('/:id', verifyToken, requireAdmin, updateQuestion);

// DELETE /api/questions/:id — Delete question (admin)
router.delete('/:id', verifyToken, requireAdmin, deleteQuestion);

module.exports = router;

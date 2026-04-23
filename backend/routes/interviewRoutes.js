const express = require('express');
const router = express.Router();
const {
    createInterview,
    scoreAnswer,
    endInterview,
    getInterview,
    createInterviewValidation
} = require('../controllers/interviewController');
const { verifyToken, requireCandidate } = require('../middleware/authMiddleware');

// POST /api/interview/create — Create new interview session
router.post('/create', verifyToken, requireCandidate, createInterviewValidation, createInterview);



// POST /api/interview/score-answer — Score answer via Gemini
router.post('/score-answer', verifyToken, scoreAnswer);

// PUT /api/interview/:id/end — Mark interview as complete
router.put('/:id/end', verifyToken, endInterview);

// GET /api/interview/:id — Get interview details
router.get('/:id', verifyToken, getInterview);

module.exports = router;

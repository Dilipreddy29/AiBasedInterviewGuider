const asyncHandler = require('express-async-handler');
const { body, query, validationResult } = require('express-validator');
const Question = require('../models/Question');

/**
 * @desc    Get filtered questions (for interview use)
 * @route   GET /api/questions?category=&difficulty=&role=&limit=
 * @access  Private (candidate)
 */
const getQuestions = asyncHandler(async (req, res) => {
    const { category, difficulty, role, limit } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;
    if (role && role !== 'General') filter.role = role;

    let queryLimit = parseInt(limit) || 5;
    if (queryLimit > 50) queryLimit = 50;
    const questions = await Question.find(filter).limit(queryLimit);

    res.json(questions);
});

/**
 * @desc    Get all questions (admin)
 * @route   GET /api/questions/all
 * @access  Private (admin)
 */
const getAllQuestions = asyncHandler(async (req, res) => {
    const questions = await Question.find({}).sort({ createdAt: -1 });
    res.json(questions);
});

/**
 * @desc    Add a new question
 * @route   POST /api/questions
 * @access  Private (admin)
 */
const addQuestion = asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        res.status(400);
        throw new Error(errors.array().map(e => e.msg).join('. '));
    }

    const { text, category, difficulty, role } = req.body;

    const question = await Question.create({
        text,
        category,
        difficulty,
        role: role || 'General'
    });

    res.status(201).json(question);
});

/**
 * @desc    Update a question
 * @route   PUT /api/questions/:id
 * @access  Private (admin)
 */
const updateQuestion = asyncHandler(async (req, res) => {
    const question = await Question.findById(req.params.id);

    if (!question) {
        res.status(404);
        throw new Error('Question not found');
    }

    const { text, category, difficulty, role } = req.body;

    if (text) question.text = text;
    if (category) question.category = category;
    if (difficulty) question.difficulty = difficulty;
    if (role !== undefined) question.role = role;

    const updated = await question.save();
    res.json(updated);
});

/**
 * @desc    Delete a question
 * @route   DELETE /api/questions/:id
 * @access  Private (admin)
 */
const deleteQuestion = asyncHandler(async (req, res) => {
    const question = await Question.findById(req.params.id);

    if (!question) {
        res.status(404);
        throw new Error('Question not found');
    }

    await question.deleteOne();
    res.json({ message: 'Question deleted successfully' });
});

// Validation rules
const addQuestionValidation = [
    body('text').trim().notEmpty().withMessage('Question text is required')
        .isLength({ min: 10 }).withMessage('Question must be at least 10 characters'),
    body('category').isIn(['HR', 'Technical', 'Communication']).withMessage('Category must be HR, Technical, or Communication'),
    body('difficulty').isIn(['Easy', 'Medium', 'Hard']).withMessage('Difficulty must be Easy, Medium, or Hard')
];

module.exports = {
    getQuestions,
    getAllQuestions,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    addQuestionValidation
};

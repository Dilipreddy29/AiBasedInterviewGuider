const asyncHandler = require('express-async-handler');
const { body, validationResult } = require('express-validator');
const Interview = require('../models/Interview');
const Question = require('../models/Question');
const Recording = require('../models/Recording');
const { evaluateAnswer } = require('../services/geminiService');
const { ensureDefaultQuestions } = require('../services/autoSeeder');

/**
 * @desc    Create a new interview session
 * @route   POST /api/interview/create
 * @access  Private (candidate)
 */
const createInterview = asyncHandler(async (req, res) => {
     const errors = validationResult(req);
     if (!errors.isEmpty()) {
         res.status(400);
         throw new Error(errors.array().map(e => e.msg).join('. '));
     }

     const { type, difficultyLevel, role, questionCount, customQuestions } = req.body;
     const limit = Number(questionCount) || 3;  // FIXED: Default changed from 5 to 3

     console.log(`[createInterview] Starting: type=${type}, difficulty=${difficultyLevel}, role=${role}, requested=${limit}, customCount=${customQuestions?.length || 0}`);

     let questions = [];

     // 1. Process and insert Custom Questions first
     if (customQuestions && Array.isArray(customQuestions) && customQuestions.length > 0) {
         const customDocs = customQuestions.map(text => ({
             text: text,
             category: type,
             difficulty: difficultyLevel,
             role: role || 'General',
             isCustom: true
         }));
         const inserted = await Question.insertMany(customDocs);
         questions.push(...inserted);
         console.log(`[createInterview] Added ${inserted.length} custom questions`);
     }

     // 2. Fetch remaining normal questions randomly
     const remainingLimit = limit - questions.length;
     
     if (remainingLimit > 0) {
         const filter = { category: type, difficulty: difficultyLevel, isCustom: { $ne: true } };
         if (role && role !== 'General') {
             filter.role = role;
         }

         console.log(`[createInterview] Fetching ${remainingLimit} role-specific questions with filter:`, filter);

         let dbQuestions = await Question.aggregate([
             { $match: filter },
             { $sample: { size: remainingLimit } }
         ]);

         console.log(`[createInterview] Got ${dbQuestions.length} role-specific questions`);

         // FIX #1: Fallback: if not enough role-specific questions, add more general ones
         if (dbQuestions.length < remainingLimit && role && role !== 'General') {
             console.log(`[createInterview] Not enough role-specific questions. Need ${remainingLimit - dbQuestions.length} more. Fetching from General role...`);
             const generalFilter = { 
                 category: type, 
                 difficulty: difficultyLevel, 
                 isCustom: { $ne: true },
                 role: 'General'  // Get General role questions
             };
             const fallbackQuestions = await Question.aggregate([
                 { $match: generalFilter },
                 { $sample: { size: remainingLimit - dbQuestions.length } }
             ]);
             console.log(`[createInterview] Got ${fallbackQuestions.length} general fallback questions`);
             dbQuestions = [...dbQuestions, ...fallbackQuestions];
         }

         // FIX #2: Last resort - if STILL not enough, get ANY difficulty level matching category
         if (dbQuestions.length < remainingLimit) {
             console.log(`[createInterview] Still short ${remainingLimit - dbQuestions.length} questions. Expanding to ANY difficulty...`);
             const anyDiffFilter = { 
                 category: type, 
                 isCustom: { $ne: true }
             };
             if (role && role !== 'General') {
                 anyDiffFilter.$or = [
                     { role: role },
                     { role: 'General' }
                 ];
             }
             
             const anyDiffQuestions = await Question.aggregate([
                 { $match: anyDiffFilter },
                 { $sample: { size: remainingLimit - dbQuestions.length } }
             ]);
             console.log(`[createInterview] Got ${anyDiffQuestions.length} any-difficulty questions`);
             dbQuestions = [...dbQuestions, ...anyDiffQuestions];
         }

         questions.push(...dbQuestions);
     }

     // FIX #3: Absolute fallback - ensure we have at least some questions
     if (questions.length === 0) {
         console.log('⚠️ No questions found — triggering auto-seed fallback...');
         await ensureDefaultQuestions();

         // Retry the query after seeding
         const retryFilter = { category: type, difficulty: difficultyLevel, isCustom: { $ne: true } };
         const retryQuestions = await Question.aggregate([
             { $match: retryFilter },
             { $sample: { size: limit } }
         ]);
         questions.push(...retryQuestions);
         console.log(`[createInterview] After seed: got ${retryQuestions.length} questions`);

         // If STILL empty, do a broader search
         if (questions.length === 0) {
             console.log('⚠️ Even after seeding, no matching questions. Searching all categories...');
             const broadQuestions = await Question.aggregate([
                 { $match: { isCustom: { $ne: true } } },
                 { $sample: { size: limit } }
             ]);
             questions.push(...broadQuestions);
             console.log(`[createInterview] Broad search: got ${broadQuestions.length} questions`);
         }

         // Final check - if STILL empty, error out
         if (questions.length === 0) {
             res.status(404);
             throw new Error('No questions available in database. Please ask administrator to seed questions.');
         }
     }

     console.log(`[createInterview] Final count: ${questions.length} questions (requested ${limit})`);

     const interview = await Interview.create({
         userId: req.user.userId,
         type,
         difficultyLevel,
         role: role || 'General',
         status: 'in-progress',
         questions: questions.map(q => q._id),
         startedAt: new Date()
     });

     const populated = await Interview.findById(interview._id).populate('questions');

     res.status(201).json(populated);
});



/**
 * @desc    Score an answer using Gemini AI
 * @route   POST /api/interview/score-answer
 * @access  Private
 */
const scoreAnswer = asyncHandler(async (req, res) => {
    const { transcription, questionText, questionId } = req.body;

    if (!questionText) {
        res.status(400);
        throw new Error('questionText is required');
    }

    // NOTE: Do NOT inject a dummy transcript here.
    // The geminiService has a local heuristic fallback engine that
    // handles empty / failed transcriptions properly by scoring based
    // on what the candidate actually said (or didn't say).
    const cleanTranscript = (transcription || '').trim();
    console.log(`[scoreAnswer] Q="${questionText.substring(0, 60)}…" transcript="${cleanTranscript.substring(0, 80)}…" (${cleanTranscript.length} chars)`);

    // evaluateAnswer never throws — it always returns a result (Gemini or heuristic)
    const answerEvaluation = await evaluateAnswer(cleanTranscript, questionText);

    console.log(`[scoreAnswer] Result: overallAnswerScore=${answerEvaluation.overallAnswerScore} source=${answerEvaluation._source}`);

    res.json({ questionId, ...answerEvaluation });
});

/**
 * @desc    Test Gemini API connection
 * @route   GET /api/test-gemini
 * @access  Public
 */
const testGemini = asyncHandler(async (req, res) => {
    try {
        const testPrompt = "Return exactly this valid JSON: {\"status\": \"ok\", \"message\": \"Gemini API is reachable\"}";
        console.log("Testing Gemini API...");
        const response = await evaluateAnswer("test answer", testPrompt);
        res.json({ success: true, apiResponse: response });
    } catch (error) {
        console.error("Gemini Test Failed:", error.message);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * @desc    End an interview session
 * @route   PUT /api/interview/:id/end
 * @access  Private
 */
const endInterview = asyncHandler(async (req, res) => {
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
        res.status(404);
        throw new Error('Interview not found');
    }

    interview.status = 'completed';
    interview.completedAt = new Date();
    await interview.save();

    res.json({ message: 'Interview completed', interview });
});

/**
 * @desc    Get interview details
 * @route   GET /api/interview/:id
 * @access  Private
 */
const getInterview = asyncHandler(async (req, res) => {
    const interview = await Interview.findById(req.params.id)
        .populate('questions')
        .populate('userId', 'name email');

    if (!interview) {
        res.status(404);
        throw new Error('Interview not found');
    }

    res.json(interview);
});

// Validation rules
const createInterviewValidation = [
    body('type').isIn(['HR', 'Technical', 'Communication']).withMessage('Type must be HR, Technical, or Communication'),
    body('difficultyLevel').isIn(['Easy', 'Medium', 'Hard']).withMessage('Difficulty must be Easy, Medium, or Hard')
];

module.exports = {
    createInterview,
    scoreAnswer,
    endInterview,
    getInterview,
    createInterviewValidation,
    testGemini
};

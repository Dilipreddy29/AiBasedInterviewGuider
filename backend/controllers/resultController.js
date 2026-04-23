const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Result = require('../models/Result');
const Score = require('../models/Score');
const Interview = require('../models/Interview');
const { aggregateScores } = require('../services/scoreAggregator');

/**
 * @desc    Store interview result with all AI scores
 * @route   POST /api/results
 * @access  Private
 */
const storeResult = asyncHandler(async (req, res) => {
     const {
         interviewId,
         perQuestionData,
         facialData,
         postureData,
         voiceData,
         isOutOfFrame
     } = req.body;
     
     console.log('[storeResult] Request received:', {
         interviewId,
         perQuestionDataLength: perQuestionData?.length,
         facialDataLength: facialData?.length,
         postureDataLength: postureData?.length,
         voiceDataLength: voiceData?.length,
         isOutOfFrame
     });

     // Validate interviewId
     if (!interviewId) {
         res.status(400);
         throw new Error('interviewId is required');
     }
     
     if (!mongoose.Types.ObjectId.isValid(interviewId)) {
         res.status(400);
         throw new Error('interviewId must be a valid ObjectId');
     }
     
     // Validate required data
     if (!Array.isArray(perQuestionData)) {
         res.status(400);
         throw new Error('perQuestionData must be an array');
     }
     
     if (!Array.isArray(facialData)) {
         res.status(400);
         throw new Error('facialData must be an array');
     }
     
     if (!Array.isArray(postureData)) {
         res.status(400);
         throw new Error('postureData must be an array');
     }
     
     if (!Array.isArray(voiceData)) {
         res.status(400);
         throw new Error('voiceData must be an array');
     }

     // If candidate moved out of frame, create a zero-score result
     let aggregated;
     if (isOutOfFrame) {
         console.log('⚠️ OUT OF FRAME SUBMISSION - Creating zero-score result');
         aggregated = {
             facialScore: 0,
             postureScore: 0,
             voiceScore: 0,
             answerScore: 0,
             overallScore: 0,
             feedback: [{
                 category: 'overall',
                 message: 'Interview was auto-submitted due to candidate being out of frame. All scores are 0.',
                 score: 0
             }],
             perQuestionScores: (perQuestionData || []).map(pq => ({
                 ...pq,
                 overallAnswerScore: 0,
                 detailedFeedback: 'This response was not evaluated due to candidate being out of camera frame.'
             })),
             categoryScores: {
                 answerQuality: 0,
                 deliveryConfidence: 0,
                 communicationClarity: 0,
                 nonVerbalPresence: 0
             },
             confidenceLevel: 'Low',
             strengths: [],
             weaknesses: ['Candidate was out of frame during response'],
             riskFlags: ['out_of_frame'],
             improvementSuggestions: ['Stay within camera frame during the entire interview'],
             recruiterSummary: 'This interview response was not evaluated as the candidate was out of the camera frame during the answering phase.'
         };
         console.log('✅ Zero-score aggregated object created');
     } else {
         // Aggregate all scores using the ML-powered scoring service
         console.log('Processing normal interview with score aggregation...');
         aggregated = await aggregateScores({
             perQuestionData: perQuestionData || [],
             facialData: facialData || [],
             postureData: postureData || [],
             voiceData: voiceData || []
         });
     }

     // Create Score document with recruiter-grade evaluation
     const score = await Score.create({
         // Flag for no feedback
         noFeedback: isOutOfFrame ? true : false,
         noFeedbackReason: isOutOfFrame ? 'out_of_frame' : null,
         
         // Legacy fields
         facialScore: aggregated.facialScore,
         postureScore: aggregated.postureScore,
         voiceScore: aggregated.voiceScore,
         answerScore: aggregated.answerScore,
         overallScore: aggregated.overallScore,
         feedback: aggregated.feedback,
         perQuestionScores: aggregated.perQuestionScores,
         // New recruiter-grade fields
         categoryScores: aggregated.categoryScores,
         confidenceLevel: aggregated.confidenceLevel,
         strengths: aggregated.strengths,
         weaknesses: aggregated.weaknesses,
         riskFlags: aggregated.riskFlags,
         improvementSuggestions: aggregated.improvementSuggestions,
         recruiterSummary: aggregated.recruiterSummary
     });
     
     console.log('[storeResult] Score document created:', {
         scoreId: score._id,
         overallScore: score.overallScore,
         facialScore: score.facialScore,
         categoryScores: score.categoryScores
     });

     // Create Result document
     const result = await Result.create({
         interviewId,
         userId: req.user.userId,
         scoreId: score._id,
         date: new Date()
     });

     // Mark interview as completed
     await Interview.findByIdAndUpdate(interviewId, {
         status: 'completed',
         completedAt: new Date()
     });

     const populatedResult = await Result.findById(result._id)
         .populate('scoreId')
         .populate({
             path: 'interviewId',
             populate: { path: 'questions' }
         });

     res.status(201).json(populatedResult);
 });

/**
 * @desc    Get all results for a specific user
 * @route   GET /api/results/user/:id
 * @access  Private
 */
const getUserResults = asyncHandler(async (req, res) => {
    if (!req.params.id || !mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error('Valid User ID is required');
    }

    const limit = parseInt(req.query.limit) || 50;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;

    const results = await Result.find({ userId: req.params.id })
        .populate('scoreId')
        .populate({
            path: 'interviewId',
            select: 'type difficultyLevel role status'
        })
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit);

    res.json(results);
});

/**
 * @desc    Get specific result details
 * @route   GET /api/results/:id
 * @access  Private
 */
const getResult = asyncHandler(async (req, res) => {
    if (!req.params.id || !mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400);
        throw new Error('Valid Result ID is required');
    }

    const result = await Result.findById(req.params.id)
        .populate('scoreId')
        .populate({
            path: 'interviewId',
            populate: { path: 'questions' }
        })
        .populate('userId', 'name email');

    if (!result) {
        res.status(404);
        throw new Error('Result not found');
    }

    res.json(result);
});

/**
 * @desc    Get all results (admin)
 * @route   GET /api/results/all
 * @access  Private (admin)
 */
const getAllResults = asyncHandler(async (req, res) => {
    const limit = parseInt(req.query.limit) || 100;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;

    const results = await Result.find({})
        .populate('scoreId')
        .populate('userId', 'name email')
        .populate({
            path: 'interviewId',
            select: 'type difficultyLevel role status'
        })
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit);

    res.json(results);
});

module.exports = { storeResult, getUserResults, getResult, getAllResults };

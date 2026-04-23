const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema({
    // ── Flag: No feedback generated ──────────────────────
    noFeedback: {
        type: Boolean,
        default: false
    },
    noFeedbackReason: {
        type: String,
        enum: ['out_of_frame', 'interrupted', 'other'],
        default: null
    },

    // ── Legacy fields (backward compatible) ──────────────
    facialScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    postureScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    voiceScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    answerScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    overallScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },

    // ── New: Recruiter-grade category scores ─────────────
    categoryScores: {
        answerQuality: { type: Number, min: 0, max: 100, default: 0 },
        deliveryConfidence: { type: Number, min: 0, max: 100, default: 0 },
        communicationClarity: { type: Number, min: 0, max: 100, default: 0 },
        nonVerbalPresence: { type: Number, min: 0, max: 100, default: 0 }
    },

    // ── New: Confidence classification ───────────────────
    confidenceLevel: {
        type: String,
        enum: ['Low', 'Medium', 'High'],
        default: 'Medium'
    },

    // ── New: Qualitative evaluation arrays ───────────────
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    riskFlags: [{ type: String }],
    improvementSuggestions: [{ type: String }],

    // ── New: Recruiter summary paragraph ─────────────────
    recruiterSummary: {
        type: String,
        default: ''
    },

    // ── Feedback messages per category ───────────────────
    feedback: [{
        category: {
            type: String,
            enum: ['facial', 'posture', 'voice', 'answer', 'overall',
                   'answerQuality', 'deliveryConfidence', 'communicationClarity', 'nonVerbalPresence']
        },
        message: String,
        score: Number
    }],

    // ── Per-question detail ──────────────────────────────
    perQuestionScores: [{
        questionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Question'
        },
        answerScore: Number,
        facialScore: Number,
        postureScore: Number,
        voiceScore: Number,
        transcription: String,
        feedback: String,
        // ── NEW: Coaching enhancements ──────────────────
        improvements: [{ type: String }],
        suggestedAnswer: { type: String }
    }]
}, {
    timestamps: true
});

module.exports = mongoose.model('Score', scoreSchema);

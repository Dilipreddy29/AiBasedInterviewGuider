const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    category: {
        type: String,
        enum: ['answerQuality', 'deliveryConfidence', 'communicationClarity', 'nonVerbalPresence', 'overall'],
        required: true
    },
    targetScore: {
        type: Number,
        min: 0,
        max: 100,
        required: true
    },
    currentScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    description: {
        type: String,
        default: ''
    },
    actionItems: [{
        type: String
    }],
    createdAt: {
        type: Date,
        default: Date.now
    },
    targetDate: {
        type: Date
    },
    completed: {
        type: Boolean,
        default: false
    },
    completedAt: {
        type: Date
    },
    // Track progress
    milestones: [{
        score: Number,
        achievedAt: Date,
        interviewId: mongoose.Schema.Types.ObjectId
    }]
});

module.exports = mongoose.model('Goal', goalSchema);

const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: ['HR', 'Technical', 'Communication'],
        required: [true, 'Interview type is required']
    },
    difficultyLevel: {
        type: String,
        enum: ['Easy', 'Medium', 'Hard'],
        required: [true, 'Difficulty level is required']
    },
    role: {
        type: String,
        default: 'General',
        trim: true,
        maxlength: [100, 'Role must not exceed 100 characters']
    },
    status: {
        type: String,
        enum: ['pending', 'in-progress', 'completed', 'cancelled'],
        default: 'pending'
    },
    questions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question'
    }],
    startedAt: {
        type: Date
    },
    completedAt: {
        type: Date
    }
    
}, {
    timestamps: true
});

interviewSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Interview', interviewSchema);

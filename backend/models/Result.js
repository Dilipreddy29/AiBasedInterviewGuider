const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
    interviewId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Interview',
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    scoreId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Score',
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

resultSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('Result', resultSchema);

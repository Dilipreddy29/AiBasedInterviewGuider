const mongoose = require('mongoose');

const recordingSchema = new mongoose.Schema({
    interviewId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Interview',
        required: true
    },
    questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
        required: true
    },
    audioPath: {
        type: String,
        default: ''
    },
    videoPath: {
        type: String,
        default: ''
    },
    duration: {
        type: Number,
        default: 0
    },
    transcription: {
        type: String,
        default: ''
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Recording', recordingSchema);

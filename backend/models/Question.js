const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    text: {
        type: String,
        required: [true, 'Question text is required'],
        trim: true,
        minlength: [10, 'Question must be at least 10 characters'],
        maxlength: [1000, 'Question must not exceed 1000 characters']
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: ['HR', 'Technical', 'Communication'],
        trim: true
    },
    difficulty: {
        type: String,
        required: [true, 'Difficulty is required'],
        enum: ['Easy', 'Medium', 'Hard'],
        trim: true
    },
    role: {
        type: String,
        trim: true,
        default: 'General',
        maxlength: [100, 'Role must not exceed 100 characters']
    },
    isCustom: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Index for efficient filtering
questionSchema.index({ category: 1, difficulty: 1, role: 1 });

module.exports = mongoose.model('Question', questionSchema);

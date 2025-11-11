const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    text: {
        type: String,
        required: true,
        trim: true
    },
    type: {
        type: String,
        required: true,
        enum: ['text', 'select', 'number', 'date'],
        default: 'text'
    },
    options: {
        type: [String],
        default: []
    },
    required: {
        type: Boolean,
        default: true
    },
    order: {
        type: Number,
        required: true,
        default: 0
    }
});

const Question = mongoose.model('Question', questionSchema);

module.exports = Question;
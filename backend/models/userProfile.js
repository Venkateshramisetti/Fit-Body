const mongoose = require('mongoose');

const userProfileSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    age: {
        type: Number,
        required: true
    },
    heightCm: {
        type: Number,
        required: true
    },
    weightKg: {
        type: Number,
        required: true
    },
    goal: {
        type: String,
        required: true,
        enum: ['cut', 'bulk', 'recomposition']
    },
    medicalNotes: {
        type: String,
        default: 'none'
    },
    preferredWorkoutTime: {
        type: String,
        required: true,
        enum: ['morning', 'afternoon', 'evening']
    },
    answeredAt: {
        type: Date,
        default: Date.now
    }
});

const UserProfile = mongoose.model('UserProfile', userProfileSchema);

module.exports = UserProfile;
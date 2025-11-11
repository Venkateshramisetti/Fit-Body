const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    pronouns: {
        type: String,
        default: ''
    },
    answers: [{
        questionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Question'
        },
        answer: {
            type: mongoose.Schema.Types.Mixed
        },
        answeredAt: {
            type: Date,
            default: Date.now
        }
    }],
    profile: {
        age: Number,
        heightCm: Number,
        weightKg: Number,
        country: String,
        lastLockDate: Date,
        goal: {
            type: String,
            enum: ['cut', 'bulk', 'recomposition']
        },
        medicalNotes: {
            type: String,
            default: 'none'
        },
        preferredWorkoutTime: {
            type: String,
            enum: ['morning', 'afternoon', 'evening']
        }
    },
    // Track user weight entries over time
    weightEntries: [
        {
            date: { type: Date, default: Date.now },
            weightKg: { type: Number, required: true },
            fatPercentage: { type: Number },
            musclePercentage: { type: Number }
        }
    ],
    aiAgent: {
        name: String,
        gender: {
            type: String,
            enum: ['male', 'female'],
            default: 'female'
        },
        isActive: {
            type: Boolean,
            default: false
        }
    },
    isFirstLogin: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password);
};

// Remove password from JSON output
userSchema.methods.toJSON = function() {
    const userObject = this.toObject();
    delete userObject.password;
    return userObject;
};

const User = mongoose.model('User', userSchema);

module.exports = User;
const mongoose = require('mongoose');

const progressLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  workoutCompleted: {
    type: Boolean,
    default: true
  },
  workoutType: {
    type: String,
    enum: ['bulk', 'cut', 'recomposition'],
    required: true
  },
  exercises: [{
    name: {
      type: String,
      required: true
    },
    sets: {
      type: Number,
      required: true
    },
    reps: {
      type: Number,
      required: true
    },
    weight: {
      type: Number,
      required: true
    },
    notes: String
  }],
  bodyMetrics: {
    weight: {
      type: Number,
      required: true
    },
    bodyFatPercentage: {
      type: Number
    },
    caloriesBurned: {
      type: Number
    },
    caloriesConsumed: {
      type: Number
    }
  },
  notes: String
}, { timestamps: true });

// Add index for faster queries
progressLogSchema.index({ userId: 1, date: -1 });

module.exports = mongoose.model('ProgressLog', progressLogSchema);
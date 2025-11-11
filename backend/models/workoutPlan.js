const mongoose = require('mongoose');

const workoutPlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  goalType: {
    type: String,
    enum: ['bulk', 'cut', 'recompose'],
    required: true
  },
  planType: {
    type: String,
    enum: ['default', 'ai_recommended'],
    required: true
  },
  weekNumber: {
    type: Number,
    default: 1
  },
  userMetrics: {
    height: Number,
    weight: Number,
    age: Number,
    bodyFat: Number,
    bmi: Number,
    equipment: [String]
  },
  exercises: [
    {
      exerciseName: {
        type: String,
        required: true
      },
      instructions: {
        type: String,
        required: true
      },
      youtubeDemoLink: {
        type: String,
        required: true
      },
      day: {
        type: Number,
        required: true,
        min: 1,
        max: 7
      },
      sets: {
        type: Number,
        required: true,
        default: 3
      },
      reps: {
        type: Number,
        required: true,
        default: 10
      }
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Add indexes for faster queries
workoutPlanSchema.index({ userId: 1, planType: 1 });
workoutPlanSchema.index({ userId: 1, createdAt: -1 });

// Remove duplicate model export
const WorkoutPlan = mongoose.model('WorkoutPlan', workoutPlanSchema);

module.exports = WorkoutPlan;
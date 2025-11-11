const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
  exerciseName: {
    type: String,
    required: true,
    trim: true
  },
  targetMuscle: {
    type: String,
    required: true,
    trim: true
  },
  equipmentNeeded: {
    type: String,
    required: true,
    trim: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    required: true
  },
  instructions: {
    type: String,
    required: true,
    trim: true
  },
  steps: {
    type: [String],
    default: []
  },
  youtubeDemoLink: {
    type: String,
    required: true,
    trim: true
  },
  goalType: {
    type: [String],
    enum: ['bulk', 'cut', 'recompose'],
    default: ['bulk', 'cut', 'recompose']
  },
  caloriesBurned: {
    type: Number,
    default: 0
  },
  muscleGroup: {
    type: String,
    enum: ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'full body'],
    required: true
  },
  imageUrl: {
    type: String,
    default: ''
  },
  recommendedSets: {
    type: Number,
    default: 3
  },
  recommendedReps: {
    type: String,
    default: '8-12'
  },
  // Added fields for personalized exercise filtering
  minAge: {
    type: Number,
    default: 0
  },
  maxAge: {
    type: Number,
    default: 100
  },
  minWeight: {
    type: Number,
    default: 0
  },
  maxWeight: {
    type: Number,
    default: 500
  },
  minFat: {
    type: Number,
    default: 0
  },
  maxFat: {
    type: Number,
    default: 100
  }
});

// Add index for faster queries
exerciseSchema.index({ 
  difficulty: 1, 
  goalType: 1, 
  equipmentNeeded: 1,
  minAge: 1,
  maxAge: 1,
  minWeight: 1,
  maxWeight: 1,
  minFat: 1,
  maxFat: 1
});

module.exports = mongoose.model('Exercise', exerciseSchema);
const mongoose = require('mongoose');

const planExerciseSchema = new mongoose.Schema({
  name: { type: String, required: true },
  muscleArea: { type: String, required: true },
  sets: { type: Number, required: true },
  reps: { type: Number, required: true }
}, { _id: false });

const dayPlanSchema = new mongoose.Schema({
  day: { type: String, required: true }, // e.g., 'Day 1'
  muscleAreas: [{ type: String, required: true }],
  exercises: { type: [planExerciseSchema], default: [] }
}, { _id: false });

const userProductionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  goal: { type: String, enum: ['Bulk', 'Cut', 'Maintain'], required: true },
  daySplit: { type: String, required: true }, // e.g., '4-day'
  dailyWorkoutPlan: { type: [dayPlanSchema], default: [] }
}, { timestamps: true });

userProductionSchema.index({ userId: 1 }, { unique: true });

module.exports = mongoose.model('UserProduction', userProductionSchema);
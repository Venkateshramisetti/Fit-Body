const mongoose = require('mongoose');

const goalConfigSchema = new mongoose.Schema({
  sets: { type: Number, required: true },
  reps: { type: Number, required: true }
}, { _id: false });

const userExerciseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  muscleArea: { type: String, required: true, trim: true }, // e.g., 'Chest'
  goalConfigs: {
    Bulk: { type: goalConfigSchema, required: false },
    Cut: { type: goalConfigSchema, required: false },
    Maintain: { type: goalConfigSchema, required: false }
  }
}, { timestamps: true });

userExerciseSchema.index({ muscleArea: 1, name: 1 });

module.exports = mongoose.model('UserExercise', userExerciseSchema);
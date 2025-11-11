const mongoose = require('mongoose');

const userOnboardingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  goal: { type: String, enum: ['Bulk', 'Cut', 'Maintain'], required: true },
  days: { type: Number, min: 1, max: 7, required: true },
  answers: { type: Object, default: {} } // optional: store other question answers
}, { timestamps: true });

module.exports = mongoose.model('UserOnboarding', userOnboardingSchema);
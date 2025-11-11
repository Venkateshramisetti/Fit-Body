const mongoose = require('mongoose');

const dietPlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  goal: {
    type: String,
    enum: ['maintain', 'cut', 'bulk'],
    required: true,
  },
  coverUrl: {
    type: String,
    required: true,
    trim: true,
  },
  title: {
    type: String,
    trim: true,
  },
}, { timestamps: true });

dietPlanSchema.index({ userId: 1, goal: 1, createdAt: -1 });

module.exports = mongoose.model('DietPlan', dietPlanSchema);
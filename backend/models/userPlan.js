const mongoose = require('mongoose');

const UserPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    goalType: { type: String },
    // The most recently generated/regenerated plan (not yet saved/locked)
    current: { type: mongoose.Schema.Types.Mixed, default: null },
    // The explicitly saved/locked plan
    saved: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  {
    timestamps: true,
    collection: 'userplan', // exact collection name as requested
  }
);

module.exports = mongoose.model('UserPlan', UserPlanSchema);
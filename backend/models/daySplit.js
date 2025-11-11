const mongoose = require('mongoose');

const daySchema = new mongoose.Schema({
  dayLabel: { type: String, required: true }, // e.g., 'Day 1'
  muscleAreas: [{ type: String, required: true }]
});

const daySplitSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // e.g., '3-day', '4-day', '5-day'
  days: { type: [daySchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('DaySplit', daySplitSchema);
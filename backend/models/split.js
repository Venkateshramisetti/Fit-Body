const mongoose = require('mongoose');

// Generic Split schema to map existing 'splits' collection structure shown by user
// We keep strict: false to allow flexible nested fields like workouts/exercises/steps/gifLink
const splitSchema = new mongoose.Schema({
  splitType: { type: String, required: true, unique: true },
  days: { type: [mongoose.Schema.Types.Mixed], default: [] }
}, { timestamps: true, strict: false });

// Explicitly bind model to 'splits' collection name
module.exports = mongoose.model('Split', splitSchema, 'splits');
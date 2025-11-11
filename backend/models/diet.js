const mongoose = require('mongoose');

// Map to existing MongoDB collection named 'diet'
const dietSchema = new mongoose.Schema({
  // e.g., 'vegetarian', 'nonveg', 'vegan', 'keto', 'balanced', etc.
  type: { type: String, trim: true },
  // 'bulk' | 'cut' | 'recomposition' | 'maintain'
  goal: { type: String, trim: true },
  title: { type: String, trim: true },
  description: { type: String, trim: true },
  coverUrl: { type: String, trim: true },
  macros: {
    calories: { type: Number },
    protein: { type: Number },
    carbs: { type: Number },
    fats: { type: Number }
  },
  meals: [
    {
      name: { type: String, trim: true },
      description: { type: String, trim: true },
      timeOfDay: { type: String, trim: true }, // Breakfast, Lunch, etc.
      calories: { type: Number },
      protein: { type: Number },
      carbs: { type: Number },
      fats: { type: Number },
      imageUrl: { type: String, trim: true }
    }
  ]
}, { timestamps: true, collection: 'diet' });

// Helpful index to query by type + goal
try {
  dietSchema.index({ type: 1, goal: 1, createdAt: -1 });
} catch (_) {}

module.exports = mongoose.model('Diet', dietSchema);
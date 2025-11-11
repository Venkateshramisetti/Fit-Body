const mongoose = require('mongoose');

const yogaCoverSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  category: {
    type: String,
    required: true,
    trim: true,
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

yogaCoverSchema.index({ userId: 1, category: 1, createdAt: -1 });

module.exports = mongoose.model('YogaCover', yogaCoverSchema);
const express = require('express');
const router = express.Router();
const Exercise = require('../models/exercise');
const { protect } = require('../middleware/auth');

// @desc    Fetch all exercises
// @route   GET /api/exercises
// @access  Public
router.get('/', async (req, res) => {
  try {
    const exercises = await Exercise.find({});
    res.json({
      success: true,
      count: exercises.length,
      data: exercises
    });
  } catch (error) {
    console.error('Error fetching exercises:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching exercises',
      error: error.message
    });
  }
});

// @desc    Fetch exercise by ID
// @route   GET /api/exercises/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const exercise = await Exercise.findById(req.params.id);
    if (!exercise) {
      return res.status(404).json({ 
        success: false, 
        message: 'Exercise not found' 
      });
    }
    res.json({
      success: true,
      data: exercise
    });
  } catch (error) {
    console.error('Error fetching exercise:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching exercise',
      error: error.message
    });
  }
});

module.exports = router;
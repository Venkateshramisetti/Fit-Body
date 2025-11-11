const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const progressController = require('../controllers/progressController');

// Create a new progress log
router.post('/', auth, progressController.createProgressLog);

// Get all progress logs for a user
router.get('/', auth, progressController.getProgressLogs);

// Get a specific progress log
router.get('/:id', auth, progressController.getProgressLog);

// Update a progress log
router.put('/:id', auth, progressController.updateProgressLog);

// Delete a progress log
router.delete('/:id', auth, progressController.deleteProgressLog);

// Get progress statistics
router.get('/stats/summary', auth, progressController.getProgressStats);

module.exports = router;
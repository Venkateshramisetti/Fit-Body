const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const { regenerateWeeklyPlans } = require('../controllers/planRegenerationController');

// @route   POST /api/plans/regenerate
// @desc    Manually trigger regeneration of workout plans older than 7 days
// @access  Admin only
router.post('/regenerate', [auth, admin], regenerateWeeklyPlans);

module.exports = router;
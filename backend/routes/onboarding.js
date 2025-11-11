const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const onboardingController = require('../controllers/onboardingController');

// Save onboarding answers (goal + days)
router.post('/', auth, onboardingController.submitOnboarding);

// Get onboarding for authenticated user
router.get('/', auth, onboardingController.getMyOnboarding);

module.exports = router;
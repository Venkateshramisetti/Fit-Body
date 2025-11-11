const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { submitOnboarding, getPlanForUser, generateFromOnboarding } = require('../controllers/productionController');

// Submit onboarding data and generate plan
router.post('/onboarding', auth, submitOnboarding);

// Generate plan from saved onboarding answers
router.post('/generate', auth, generateFromOnboarding);

// Get plan for current user
router.get('/plan', auth, getPlanForUser);

module.exports = router;
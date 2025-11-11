const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getMyDietByAnswers } = require('../controllers/dietController');

// All diet routes require authentication
router.use(auth);

// GET /api/diet/my
router.get('/my', getMyDietByAnswers);

module.exports = router;
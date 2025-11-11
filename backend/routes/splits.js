const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getMySplitByQuestion } = require('../controllers/splitController');

// GET /api/splits/my/:questionId
router.get('/my/:questionId', auth, getMySplitByQuestion);

module.exports = router;
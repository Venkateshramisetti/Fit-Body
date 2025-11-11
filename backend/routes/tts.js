const express = require('express');
const router = express.Router();
const { synthesize } = require('../controllers/ttsController');
const auth = require('../middleware/auth');

// Synthesize speech from text
router.post('/synthesize', auth, synthesize);

module.exports = router;
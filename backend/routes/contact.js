const express = require('express');
const router = express.Router();
const { submitContact } = require('../controllers/contactController');

// @route   POST /api/contact
// @desc    Submit contact message
// @access  Public
router.post('/', submitContact);

module.exports = router;
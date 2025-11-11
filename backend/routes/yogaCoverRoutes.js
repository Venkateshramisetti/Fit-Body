const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const yogaCoverController = require('../controllers/yogaCoverController');

router.use(auth);

router.get('/', yogaCoverController.getCovers);
router.post('/', yogaCoverController.createCover);
router.get('/google-images', yogaCoverController.googleImages);

module.exports = router;
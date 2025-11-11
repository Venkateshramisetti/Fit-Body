const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const dietPlanController = require('../controllers/dietPlanController');

router.use(auth);

router.get('/', dietPlanController.getPlans);
router.post('/', dietPlanController.createPlan);
router.get('/google-images', dietPlanController.googleImages);

module.exports = router;
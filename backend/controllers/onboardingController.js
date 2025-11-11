const UserOnboarding = require('../models/userOnboarding');

// Save or update onboarding answers (goal and days)
exports.submitOnboarding = async (req, res) => {
  try {
    const userId = req.user._id;
    const { goal, days, answers } = req.body;

    if (!goal || !days) {
      return res.status(400).json({ message: 'goal and days are required' });
    }

    const update = { goal, days, answers: answers || {} };

    const doc = await UserOnboarding.findOneAndUpdate(
      { userId },
      update,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.json({ message: 'Onboarding saved', onboarding: doc });
  } catch (err) {
    console.error('submitOnboarding error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get onboarding for current user
exports.getMyOnboarding = async (req, res) => {
  try {
    const userId = req.user._id;
    const doc = await UserOnboarding.findOne({ userId });
    if (!doc) return res.status(404).json({ message: 'Onboarding not found' });
    return res.json(doc);
  } catch (err) {
    console.error('getMyOnboarding error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};
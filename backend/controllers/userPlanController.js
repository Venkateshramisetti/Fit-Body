const UserPlan = require('../models/userPlan');

// GET /api/userplan - fetch current user's plan (both current and saved)
exports.getUserPlan = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const doc = await UserPlan.findOne({ userId }).lean();
    if (!doc) return res.json({ current: null, saved: null, goalType: null });

    return res.json({ current: doc.current || null, saved: doc.saved || null, goalType: doc.goalType || null, updatedAt: doc.updatedAt });
  } catch (err) {
    console.error('getUserPlan error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PUT /api/userplan/current - set or update the current (unsaved) plan
exports.setCurrentPlan = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { plan, goalType } = req.body || {};
    if (!plan) return res.status(400).json({ message: 'Missing plan payload' });

    const update = { current: plan };
    if (goalType) update.goalType = goalType;

    const doc = await UserPlan.findOneAndUpdate(
      { userId },
      { $set: update, $setOnInsert: { userId } },
      { new: true, upsert: true }
    );

    return res.json({ success: true, current: doc.current, saved: doc.saved || null, goalType: doc.goalType || null });
  } catch (err) {
    console.error('setCurrentPlan error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// POST /api/userplan/save - save/lock the provided plan (or copy current -> saved)
exports.saveCurrentPlan = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { plan, goalType } = req.body || {};

    // Load or create doc
    let doc = await UserPlan.findOne({ userId });
    if (!doc) {
      doc = new UserPlan({ userId, goalType: goalType || null, current: plan || null, saved: plan || null });
      await doc.save();
      return res.json({ success: true, current: doc.current, saved: doc.saved, goalType: doc.goalType || null });
    }

    if (plan) {
      // Explicitly provided plan replaces saved (and also becomes current for consistency)
      doc.current = plan;
      doc.saved = plan;
      if (goalType) doc.goalType = goalType;
    } else {
      // No plan provided: copy current -> saved
      doc.saved = doc.current || null;
      if (goalType) doc.goalType = goalType;
    }

    await doc.save();
    return res.json({ success: true, current: doc.current || null, saved: doc.saved || null, goalType: doc.goalType || null });
  } catch (err) {
    console.error('saveCurrentPlan error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};
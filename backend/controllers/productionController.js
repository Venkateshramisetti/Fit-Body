const DaySplit = require('../models/daySplit');
const UserExercise = require('../models/userExercises');
const UserProduction = require('../models/userProduction');
const UserOnboarding = require('../models/userOnboarding');

// Helper to sample N random items from an array
function sampleArray(arr, n) {
  if (!arr || arr.length === 0) return [];
  const copy = [...arr];
  const result = [];
  n = Math.min(n, copy.length);
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * copy.length);
    result.push(copy[idx]);
    copy.splice(idx, 1);
  }
  return result;
}

// Apply goal-based sets/reps from exercise goalConfigs
function applyGoalConfig(exercise, goal) {
  const cfg = exercise.goalConfigs?.[goal];
  // Default fallback if missing config
  const sets = cfg?.sets ?? 3;
  const reps = cfg?.reps ?? 10;
  return {
    name: exercise.name,
    muscleArea: exercise.muscleArea,
    sets,
    reps,
  };
}

// Build a day plan: ensure coverage of each muscle area and fill remainder randomly to 7–8 exercises
async function buildDayPlan(muscleAreas, goal) {
  // Fetch exercises per muscle area
  const areaPools = {};
  for (const area of muscleAreas) {
    const exercises = await UserExercise.find({ muscleArea: area }).lean();
    areaPools[area] = exercises;
  }
  
  // Ensure at least one per area
  const selected = [];
  for (const area of muscleAreas) {
    const pool = areaPools[area] || [];
    if (pool.length > 0) {
      const pick = sampleArray(pool, 1)[0];
      if (pick) selected.push(applyGoalConfig(pick, goal));
    }
  }

  // Flatten all pools for remaining picks
  const all = muscleAreas.flatMap(a => areaPools[a] || []);
  const targetTotal = 7 + Math.floor(Math.random() * 2); // 7 or 8 exercises total
  const remainingNeeded = Math.max(0, targetTotal - selected.length);
  const remaining = sampleArray(all, remainingNeeded);
  remaining.forEach(ex => selected.push(applyGoalConfig(ex, goal)));

  return {
    muscleAreas,
    exercises: selected
  };
}

// POST /api/production/onboarding
// Upsert goal and daySplit, generate plan and save in userProduction
exports.submitOnboarding = async (req, res) => {
  try {
    const userId = req.user?._id;
    const { goal, daySplit } = req.body;

    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    if (!goal || !daySplit) return res.status(400).json({ success: false, message: 'goal and daySplit are required' });

    // Upsert userProduction base data
    const base = await UserProduction.findOneAndUpdate(
      { userId },
      { $set: { goal, daySplit } },
      { new: true, upsert: true }
    );

    // Fetch day split definition
    const split = await DaySplit.findOne({ name: daySplit }).lean();
    if (!split) {
      return res.status(404).json({ success: false, message: 'Day split not found in database' });
    }

    const planDays = [];
    for (const d of split.days) {
      const dayPlan = await buildDayPlan(d.muscleAreas, goal);
      planDays.push({ day: d.dayLabel, muscleAreas: dayPlan.muscleAreas, exercises: dayPlan.exercises });
    }

    base.dailyWorkoutPlan = planDays;
    await base.save();

    return res.json({ success: true, data: base });
  } catch (err) {
    console.error('submitOnboarding error:', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// New: Generate plan using the saved onboarding answers (goal + days)
exports.generateFromOnboarding = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const onboarding = await UserOnboarding.findOne({ userId }).lean();
    if (!onboarding) {
      return res.status(404).json({ success: false, message: 'Onboarding not found for user' });
    }

    const goal = onboarding.goal;
    const days = onboarding.days;
    const daySplitName = `${days}-day`;

    const split = await DaySplit.findOne({ name: daySplitName }).lean();
    if (!split) {
      return res.status(404).json({ success: false, message: `Day split '${daySplitName}' not found in database` });
    }

    let base = await UserProduction.findOneAndUpdate(
      { userId },
      { $set: { goal, daySplit: daySplitName } },
      { new: true, upsert: true }
    );

    const planDays = [];
    for (const d of split.days) {
      const dayPlan = await buildDayPlan(d.muscleAreas, goal);
      planDays.push({ day: d.dayLabel, muscleAreas: dayPlan.muscleAreas, exercises: dayPlan.exercises });
    }

    base.dailyWorkoutPlan = planDays;
    await base.save();

    return res.json({ success: true, data: base });
  } catch (err) {
    console.error('generateFromOnboarding error:', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};

// GET /api/production/plan
exports.getPlanForUser = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const doc = await UserProduction.findOne({ userId }).lean();
    if (!doc) return res.status(404).json({ success: false, message: 'Plan not found for user' });

    return res.json({ success: true, data: doc });
  } catch (err) {
    console.error('getPlanForUser error:', err);
    return res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
};
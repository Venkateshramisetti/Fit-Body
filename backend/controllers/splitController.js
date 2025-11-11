const Split = require('../models/split');
const User = require('../models/user');
const DaySplit = require('../models/daySplit');
const UserExercise = require('../models/userExercises');
const Exercise = require('../models/exercise');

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

// Map user/profile goal to UserExercise goalConfigs keys
function normalizeGoalToConfigKey(user) {
  // Prefer onboarding/production style keys if present; otherwise map profile
  const profileGoal = user?.profile?.goal; // 'bulk' | 'cut' | 'recomposition'
  let goal = profileGoal;

  // If profile goal is missing, try to infer from answers
  if (!goal && Array.isArray(user?.answers)) {
    const goalAns = user.answers.find(a => {
      const q = (a?.question || '').toLowerCase();
      return String(a?.questionId) === '68dbf610c6ca21b3aed485eb' || q.includes('goal');
    });
    if (goalAns && goalAns.answer) goal = goalAns.answer;
  }

  if (!goal) return 'Maintain';
  const g = String(goal).toLowerCase();
  if (g.includes('bulk')) return 'Bulk';
  if (g.includes('cut')) return 'Cut';
  if (g.includes('maintain')) return 'Maintain';
  if (g.includes('recomp')) return 'Maintain'; // fallback mapping for recomposition
  return 'Maintain';
}

// Apply goal-based sets/reps from exercise goalConfigs
function applyGoalConfig(exercise, goalKey) {
  const cfg = exercise.goalConfigs?.[goalKey];
  const sets = cfg?.sets ?? 3;
  const reps = cfg?.reps ?? 10;
  return {
    name: exercise.name,
    muscleArea: exercise.muscleArea,
    sets,
    reps,
  };
}

// Build a day plan: prioritize exercises by the order of targeted muscle areas
// Ensures at least one exercise per targeted area, then fills sequentially
// with all exercises from the first area before moving to the next.
async function buildDayPlan(muscleAreas, goalKey) {
  const areaPools = {};
  for (const area of muscleAreas) {
    const exercises = await UserExercise.find({ muscleArea: area }).lean();
    areaPools[area] = exercises;
  }

  const selected = [];
  const seen = new Set();
  const pushUnique = (ex) => {
    if (!ex) return false;
    const key = `${ex.name}|${ex.muscleArea}`;
    if (seen.has(key)) return false;
    selected.push(applyGoalConfig(ex, goalKey));
    seen.add(key);
    return true;
  };

  const pushUniqueFromExerciseModel = (ex, areaAlias) => {
    if (!ex) return false;
    const name = ex.exerciseName;
    const area = areaAlias || (ex.muscleGroup ? ex.muscleGroup.charAt(0).toUpperCase() + ex.muscleGroup.slice(1) : 'Chest');
    const key = `${name}|${area}`;
    if (seen.has(key)) return false;
    selected.push({
      name,
      muscleArea: area,
      sets: typeof ex.recommendedSets === 'number' ? ex.recommendedSets : 3,
      reps: ex.recommendedReps || '8-12'
    });
    seen.add(key);
    return true;
  };

  const targetTotal = 7 + Math.floor(Math.random() * 2); // 7 or 8

  // Special: Chest sub-muscle coverage first when chest is in focus
  const hasChest = muscleAreas.some(a => String(a).toLowerCase().includes('chest'));
  if (hasChest) {
    const chestExercises = await Exercise.find({ muscleGroup: 'chest' }).lean();
    const upper = chestExercises.filter(e => String(e.targetMuscle).toLowerCase().includes('upper chest'));
    const lower = chestExercises.filter(e => String(e.targetMuscle).toLowerCase().includes('lower chest'));
    const middle = chestExercises.filter(e => {
      const t = String(e.targetMuscle).toLowerCase();
      return t.includes('chest') && !t.includes('upper') && !t.includes('lower');
    });

    // Ensure sub-muscle coverage: Upper, Middle, Lower
    pushUniqueFromExerciseModel(sampleArray(upper, 1)[0], 'Chest');
    pushUniqueFromExerciseModel(sampleArray(middle, 1)[0], 'Chest');
    pushUniqueFromExerciseModel(sampleArray(lower, 1)[0], 'Chest');

    // If we still need more and chest is first area, continue adding chest variations first
    const firstArea = muscleAreas[0];
    if (firstArea && String(firstArea).toLowerCase().includes('chest')) {
      const chestRemaining = chestExercises.filter(e => {
        const name = e.exerciseName;
        const area = 'Chest';
        const key = `${name}|${area}`;
        return !seen.has(key);
      });
      while (selected.length < targetTotal && chestRemaining.length > 0) {
        const pick = sampleArray(chestRemaining, 1)[0];
        const idx = chestRemaining.findIndex(e => e && pick && e.exerciseName === pick.exerciseName);
        if (idx > -1) chestRemaining.splice(idx, 1);
        pushUniqueFromExerciseModel(pick, 'Chest');
      }
    }
  }

  // 1) Ensure coverage: pick one per area, preserving order (first area gets picked first)
  for (const area of muscleAreas) {
    const pool = areaPools[area] || [];
    if (pool.length > 0) {
      const pick = sampleArray(pool.filter(ex => !seen.has(`${ex.name}|${ex.muscleArea}`)), 1)[0];
      if (pick) pushUnique(pick);
    }
  }

  // 2) Sequential fill: exhaust first area's remaining exercises before moving to next
  for (const area of muscleAreas) {
    const pool = areaPools[area] || [];
    // candidates not yet selected
    const remaining = pool.filter(ex => !seen.has(`${ex.name}|${ex.muscleArea}`));
    // While we still need more and this area has candidates, keep adding from this area
    while (selected.length < targetTotal && remaining.length > 0) {
      const pick = sampleArray(remaining, 1)[0];
      // Remove picked from remaining to avoid re-sampling same element
      const idx = remaining.findIndex(e => e && pick && e.name === pick.name && e.muscleArea === pick.muscleArea);
      if (idx > -1) remaining.splice(idx, 1);
      pushUnique(pick);
    }
    if (selected.length >= targetTotal) break;
  }

  // 3) Fallback to global pool if still short
  const stillNeeded = Math.max(0, targetTotal - selected.length);
  if (stillNeeded > 0) {
    const globalPool = await UserExercise.find({}).lean();
    const globalCandidates = globalPool.filter(ex => !seen.has(`${ex.name}|${ex.muscleArea}`));
    const globalFill = sampleArray(globalCandidates, stillNeeded);
    globalFill.forEach(ex => pushUnique(ex));
  }

  return {
    muscleAreas,
    exercises: selected
  };
}

// GET /api/splits/my/:questionId
// Returns user's goal and the split document matched from 'splits' collection
// Also computes a per-day plan of 7–8 exercises covering targeted muscles
exports.getMySplitByQuestion = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { questionId } = req.params;

    const user = await User.findById(userId).lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const answers = Array.isArray(user.answers) ? user.answers : [];
    const match = answers.find(a => String(a.questionId) === String(questionId));
    let answer = match?.answer;

    if (answer === undefined || answer === null || (typeof answer === 'string' && answer.trim() === '')) {
      return res.status(404).json({ message: 'Answer not found for provided questionId' });
    }

    // Normalize to splitType like '3-day', '4-day', etc.
    let splitType;
    if (typeof answer === 'number') {
      splitType = `${answer}-day`;
    } else if (Array.isArray(answer)) {
      const num = answer.map(v => Number(v)).find(n => !isNaN(n) && n > 0);
      if (num) splitType = `${num}-day`;
    } else if (typeof answer === 'string') {
      const trimmed = answer.trim();
      const numMatch = trimmed.match(/\d+/);
      if (numMatch) {
        splitType = `${numMatch[0]}-day`;
      } else {
        splitType = trimmed.toLowerCase();
      }
    }

    if (!splitType) {
      return res.status(400).json({ message: 'Could not derive splitType from answer' });
    }

    // Case-insensitive match on splitType
    const splitDoc = await Split.findOne({ splitType: new RegExp(`^${splitType}$`, 'i') }).lean();
    if (!splitDoc) {
      return res.status(404).json({ message: `Split not found for splitType: ${splitType}` });
    }

    // Compute per-day workouts using DaySplit + UserExercises
    const goalKey = normalizeGoalToConfigKey(user);
    const dayDef = await DaySplit.findOne({ name: splitDoc.splitType }).lean();
    let generatedDailyWorkouts = [];

    if (dayDef && Array.isArray(dayDef.days)) {
      for (const d of dayDef.days) {
        const plan = await buildDayPlan(d.muscleAreas || [], goalKey);
        generatedDailyWorkouts.push({ day: d.dayLabel, muscleAreas: plan.muscleAreas, exercises: plan.exercises });
      }
    }

    return res.json({
      goal: user.profile?.goal || 'general',
      splitType: splitDoc.splitType,
      split: splitDoc,
      generatedDailyWorkouts
    });
  } catch (err) {
    console.error('getMySplitByQuestion error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
}
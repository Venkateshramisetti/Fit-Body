const Diet = require('../models/diet');
const User = require('../models/user');

function normalizeGoal(answer) {
  const s = String(answer || '').toLowerCase();
  if (!s) return null;
  if (s.includes('bulk')) return 'bulk';
  if (s.includes('cut') || s.includes('fat') || s.includes('loss')) return 'cut';
  if (s.includes('recomp')) return 'recomposition';
  if (s.includes('maintain')) return 'maintain';
  return null;
}

function normalizeDietType(answer) {
  const s = String(answer || '').toLowerCase();
  if (!s) return null;
  if (s.includes('vegan')) return 'vegan';
  if (s.includes('vegetarian') || s === 'veg') return 'vegetarian';
  if (s.includes('non-veg') || s.includes('non veg') || s.includes('omnivore') || s.includes('mixed')) return 'nonveg';
  if (s.includes('keto')) return 'keto';
  if (s.includes('low-carb')) return 'low-carb';
  if (s.includes('mediterranean')) return 'mediterranean';
  if (s.includes('high-protein')) return 'high-protein';
  if (s.includes('balanced')) return 'balanced';
  return null;
}

// Build flexible regex for type synonyms and spacing/hyphen variations
function buildTypeRegex(typeOrRaw) {
  const t = String(typeOrRaw || '').toLowerCase().trim();
  if (!t) return null;
  const patterns = {
    'nonveg': 'non[-\\s]?veg|omnivore|mixed',
    'vegetarian': 'vegetarian|veg',
    'vegan': 'vegan',
    'keto': 'keto',
    'low-carb': 'low[-\\s]?carb',
    'mediterranean': 'mediterranean',
    'high-protein': 'high[-\\s]?protein',
    'balanced': 'balanced|general'
  };
  const pat = patterns[t] || t.replace(/\s+/g, '[-\\s]?');
  // Not anchored: we want to match substrings like "Vegan (3)"
  return new RegExp(`${pat}`, 'i');
}

// Build flexible regex for goal synonyms (kept for potential future use)
function buildGoalRegex(goalOrRaw) {
  const g = String(goalOrRaw || '').toLowerCase().trim();
  if (!g) return null;
  const patterns = {
    'bulk': 'bulk|mass\\s*gain|muscle\\s*gain',
    'cut': 'cut|fat\\s*loss|weight\\s*loss',
    'recomposition': 'recomp(?:osition)?|recomposition',
    'maintain': 'maintain'
  };
  const pat = patterns[g] || g.replace(/\s+/g, '\\s*');
  return new RegExp(`${pat}`, 'i');
}

// Helper to map plan variant meal items into frontend-friendly shape
function mapMealsFromVariant(variant) {
  const rawMeals = Array.isArray(variant?.meal_plan) ? variant.meal_plan : [];
  return rawMeals.map((m, idx) => ({
    name: m.meal || `Meal ${idx + 1}`,
    description: m.quantity || null,
    timeOfDay: m.time || null,
    calories: m.calories || null,
    protein: typeof m.estimated_protein_g === 'number' ? m.estimated_protein_g : null,
    carbs: m.carbs || null,
    fats: m.fats || null,
    imageUrl: null
  }));
}

// GET /api/diet/my
// Use question answers to pick a diet plan from 'diet' collection
// - QuestionId '68dbf610c6ca21b3aed485f3' => diet type/preference
// - QuestionId '68dbf610c6ca21b3aed485eb' => primary fitness goal (bulk/cut/recomposition)
exports.getMyDietByAnswers = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const user = await User.findById(userId).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const answers = Array.isArray(user.answers) ? user.answers : [];

    // Explicit question IDs as requested
    const dietPrefAns = answers.find(a => String(a.questionId) === '68dbf610c6ca21b3aed485f3');
    const goalAns = answers.find(a => String(a.questionId) === '68dbf610c6ca21b3aed485eb');

    if (!dietPrefAns || dietPrefAns.answer === undefined || dietPrefAns.answer === null || (typeof dietPrefAns.answer === 'string' && dietPrefAns.answer.trim() === '')) {
      return res.status(404).json({ message: 'Diet preference answer not found for question 68dbf610c6ca21b3aed485f3' });
    }
    if (!goalAns || goalAns.answer === undefined || goalAns.answer === null || (typeof goalAns.answer === 'string' && goalAns.answer.trim() === '')) {
      return res.status(404).json({ message: 'Fitness goal answer not found for question 68dbf610c6ca21b3aed485eb' });
    }

    const goalNormalized = normalizeGoal(goalAns.answer);
    if (!goalNormalized) {
      return res.status(400).json({ message: 'Unable to interpret fitness goal answer', rawGoal: goalAns.answer });
    }
    const typeNormalized = normalizeDietType(dietPrefAns.answer) || String(dietPrefAns.answer).toLowerCase();

    const dietNameRegex = buildTypeRegex(typeNormalized);

    // Query diet document by diet_name (supports substrings like "Vegan (3)")
    let dietDoc = await Diet.findOne({ diet_name: { $regex: dietNameRegex } }).lean();

    // Fallback: legacy shape with top-level 'type'
    if (!dietDoc) {
      dietDoc = await Diet.findOne({ type: dietNameRegex }).lean();
    }

    if (!dietDoc) {
      return res.status(404).json({
        message: 'No diet document found matching your diet preference',
        goal: goalNormalized,
        type: typeNormalized,
        diet: null,
        answers: {
          dietPreferenceQuestionId: '68dbf610c6ca21b3aed485f3',
          dietPreferenceRaw: dietPrefAns?.answer ?? null,
          goalQuestionId: '68dbf610c6ca21b3aed485eb',
          goalRaw: goalAns?.answer ?? null
        }
      });
    }

    // Select correct plan variant from sub_entries using goal
    const sub = dietDoc.sub_entries || dietDoc.subEntries || {};
    const goalKeyMap = {
      bulk: 'bulk_diet_plan',
      cut: 'cut_diet_plan',
      recomposition: 'recomposition_diet_plan',
      maintain: 'recomposition_diet_plan' // fallback to recomposition for maintenance
    };
    const planKey = goalKeyMap[goalNormalized] || 'recomposition_diet_plan';
    const variant = sub?.[planKey];

    if (!variant) {
      return res.status(404).json({
        message: `No ${goalNormalized} plan variant found for the selected diet`,
        goal: goalNormalized,
        type: typeNormalized,
        diet: null,
        answers: {
          dietPreferenceQuestionId: '68dbf610c6ca21b3aed485f3',
          dietPreferenceRaw: dietPrefAns?.answer ?? null,
          goalQuestionId: '68dbf610c6ca21b3aed485eb',
          goalRaw: goalAns?.answer ?? null
        }
      });
    }

    const meals = mapMealsFromVariant(variant);

    return res.json({
      goal: goalNormalized,
      type: typeNormalized,
      answers: {
        dietPreferenceQuestionId: '68dbf610c6ca21b3aed485f3',
        dietPreferenceRaw: dietPrefAns?.answer ?? null,
        goalQuestionId: '68dbf610c6ca21b3aed485eb',
        goalRaw: goalAns?.answer ?? null
      },
      diet: {
        id: dietDoc._id,
        title: (dietDoc.diet_name ? `${dietDoc.diet_name}` : (dietDoc.title || `${typeNormalized}`)) + ` - ${goalNormalized} Plan`,
        description: variant?.description || dietDoc.description || 'Diet plan tailored to your preferences and goals.',
        coverUrl: dietDoc.coverUrl || null,
        macros: dietDoc.macros || {},
        meals
      }
    });
  } catch (err) {
    console.error('getMyDietByAnswers error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};
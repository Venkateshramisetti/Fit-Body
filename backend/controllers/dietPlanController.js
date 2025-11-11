const DietPlan = require('../models/dietPlan');

const axios = (() => {
  try { return require('axios'); } catch { return null; }
})();

exports.getPlans = async (req, res) => {
  try {
    const plans = await DietPlan.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(plans);
  } catch (err) {
    console.error('getPlans error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createPlan = async (req, res) => {
  try {
    const { goal, coverUrl, title } = req.body;
    if (!goal || !coverUrl) {
      return res.status(400).json({ message: 'goal and coverUrl are required' });
    }
    const plan = await DietPlan.create({ userId: req.user._id, goal, coverUrl, title });
    res.status(201).json(plan);
  } catch (err) {
    console.error('createPlan error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.googleImages = async (req, res) => {
  try {
    const q = (req.query.q || 'diet plan cover').toString();
    const key = process.env.GOOGLE_API_KEY;
    const cx = process.env.GOOGLE_CSE_ID;

    if (axios && key && cx) {
      try {
        const { data } = await axios.get('https://www.googleapis.com/customsearch/v1', {
          params: { key, cx, q, searchType: 'image', num: 10, safe: 'active' }
        });
        const images = (data.items || []).map(item => item.link).filter(Boolean);
        return res.json({ images });
      } catch (apiErr) {
        console.warn('Google CSE error, falling back to defaults:', apiErr?.message);
      }
    }

    // Fallback: curated Unsplash images related to healthy food
    const fallback = [
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1502741338009-cac2772e18bc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1478144592103-25e218a04891?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1453831362806-3d527ad2f67a?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1524594154900-2869d01ade5b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546069901-eacef0df6022?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1506084868230-3d2f07b73d7f?auto=format&fit=crop&w=800&q=80'
    ];
    res.json({ images: fallback });
  } catch (err) {
    console.error('googleImages error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
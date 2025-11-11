const YogaCover = require('../models/yogaCover');

// Optional Google Custom Search integration
// Set env GOOGLE_API_KEY and GOOGLE_CSE_ID to enable live search
const axios = (() => {
  try { return require('axios'); } catch { return null; }
})();

exports.getCovers = async (req, res) => {
  try {
    const covers = await YogaCover.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(covers);
  } catch (err) {
    console.error('getCovers error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createCover = async (req, res) => {
  try {
    const { category, coverUrl, title } = req.body;
    if (!category || !coverUrl) {
      return res.status(400).json({ message: 'category and coverUrl are required' });
    }
    const cover = await YogaCover.create({ userId: req.user._id, category, coverUrl, title });
    res.status(201).json(cover);
  } catch (err) {
    console.error('createCover error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.googleImages = async (req, res) => {
  try {
    const q = (req.query.q || 'yoga cover').toString();
    const key = process.env.GOOGLE_API_KEY;
    const cx = process.env.GOOGLE_CSE_ID;

    if (axios && key && cx) {
      try {
        const { data } = await axios.get('https://www.googleapis.com/customsearch/v1', {
          params: {
            key,
            cx,
            q,
            searchType: 'image',
            num: 10,
            safe: 'active'
          }
        });
        const images = (data.items || []).map(item => item.link).filter(Boolean);
        return res.json({ images });
      } catch (apiErr) {
        console.warn('Google CSE error, falling back to defaults:', apiErr?.message);
      }
    }

    // Fallback: curated Unsplash images related to yoga
    const fallback = [
      'https://images.unsplash.com/photo-1599926600979-3a7e10334bd6?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1530281700549-e82e7bf110d6?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1534430480872-3498386e7856?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1528164344705-47542687000d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1544365850-0c9b70734f68?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519852476561-5df30be3fbd7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1545207147-0f1d5a8d0b04?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1552196563-55cdaf0eaae8?auto=format&fit=crop&w=800&q=80'
    ];
    res.json({ images: fallback });
  } catch (err) {
    console.error('googleImages error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
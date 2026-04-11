const express = require('express');
const router = express.Router();
const Mentor = require('../models/Mentor');
const { protect } = require('../middleware/auth');

// ─── GET /api/mentors ─────────────────────────────────────────────────────────
// Query params:
//   search   = keyword (matches name or skills)
//   category = Web Dev | Mobile | Data Science | DSA | Backend | Other
//   minPrice, maxPrice
//   sort     = rating | price_asc | price_desc | reviews (default: rating)
//   page, limit
router.get('/', async (req, res) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      sort = 'rating',
      page = 1,
      limit = 10,
    } = req.query;

    // Build query filter
    const filter = { isAvailable: true };

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { skills: { $elemMatch: { $regex: search, $options: 'i' } } },
        { title: { $regex: search, $options: 'i' } },
      ];
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (minPrice || maxPrice) {
      filter.pricePerSession = {};
      if (minPrice) filter.pricePerSession.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerSession.$lte = Number(maxPrice);
    }

    // Sort options
    const sortMap = {
      rating: { averageRating: -1 },
      price_asc: { pricePerSession: 1 },
      price_desc: { pricePerSession: -1 },
      reviews: { totalReviews: -1 },
    };
    const sortQuery = sortMap[sort] || sortMap.rating;

    const skip = (Number(page) - 1) * Number(limit);

    const [mentors, total] = await Promise.all([
      Mentor.find(filter).sort(sortQuery).skip(skip).limit(Number(limit)),
      Mentor.countDocuments(filter),
    ]);

    res.json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      mentors,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/mentors/:id ─────────────────────────────────────────────────────
// Get single mentor detail
router.get('/:id', async (req, res) => {
  try {
    const mentor = await Mentor.findById(req.params.id);
    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: 'Mentor not found.' });
    }
    res.json({ success: true, mentor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── POST /api/mentors/:id/reviews ───────────────────────────────────────────
// Add a review to a mentor (auth required)
// Body: { rating, comment }
router.post('/:id/reviews', protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating) {
      return res
        .status(400)
        .json({ success: false, message: 'Rating is required.' });
    }

    const mentor = await Mentor.findById(req.params.id);
    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: 'Mentor not found.' });
    }

    // Prevent duplicate reviews
    const alreadyReviewed = mentor.reviews.find(
      (r) => r.user.toString() === req.user._id.toString()
    );
    if (alreadyReviewed) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this mentor.',
      });
    }

    mentor.reviews.push({
      user: req.user._id,
      userName: req.user.name,
      rating: Number(rating),
      comment,
    });

    mentor.updateRatingStats();
    await mentor.save();

    res.status(201).json({
      success: true,
      message: 'Review added!',
      averageRating: mentor.averageRating,
      totalReviews: mentor.totalReviews,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
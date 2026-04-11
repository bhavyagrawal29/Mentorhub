const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const { protect } = require('../middleware/auth');

// Helper: generate JWT token
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// Helper: send token response
const sendTokenResponse = (user, statusCode, res) => {
  const token = signToken(user._id);
  const userObj = {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    bio: user.bio,
    avatarSeed: user.avatarSeed,
    skillsToLearn: user.skillsToLearn,
    joinedDate: user.joinedDate,
  };
  res.status(statusCode).json({ success: true, token, user: userObj });
};

// ─── POST /api/auth/register ────────────────────────────────────────────────
// Body: { name, email, password, role?, bio?, skillsToLearn? }
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, bio, skillsToLearn } = req.body;

    // Check if email already used
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered. Please log in.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'Junior Developer',
      bio: bio || 'Learning and growing every day.',
      skillsToLearn: skillsToLearn || [],
      avatarSeed: name.toLowerCase().replace(/\s/g, '') + Date.now(),
    });

    sendTokenResponse(user, 201, res);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// ─── POST /api/auth/login ────────────────────────────────────────────────────
// Body: { email, password }
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, message: 'Please provide email and password.' });
    }

    // Need to explicitly select password (it's excluded by default)
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res
        .status(401)
        .json({ success: false, message: 'Invalid email or password.' });
    }

    // Update last active
    user.lastActive = Date.now();
    await user.save({ validateBeforeSave: false });

    sendTokenResponse(user, 200, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/auth/me ────────────────────────────────────────────────────────
// Get currently logged-in user
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      user: {
        ...user.toObject(),
        daysActive: user.daysActive,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;

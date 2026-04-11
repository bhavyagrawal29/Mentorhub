const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Session = require('../models/Session');
const { protect } = require('../middleware/auth');

// All profile routes require authentication
router.use(protect);

// ─── GET /api/profile ────────────────────────────────────────────────────────
// Get full profile with stats
router.get('/', async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    // Aggregate session stats for this user
    const totalSessions = await Session.countDocuments({ user: req.user._id });

    const completedSessions = await Session.countDocuments({
      user: req.user._id,
      status: 'completed',
    });

    // Total learning hours (each session = 1 hr by default)
    const sessionDocs = await Session.find({
      user: req.user._id,
      status: 'completed',
    });
    const totalHours = sessionDocs.reduce(
      (sum, s) => sum + s.durationMinutes / 60,
      0
    );

    // Unique mentors count
    const uniqueMentors = await Session.distinct('mentor', {
      user: req.user._id,
    });

    res.json({
      success: true,
      profile: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        bio: user.bio,
        avatarSeed: user.avatarSeed,
        skillsToLearn: user.skillsToLearn,
        joinedDate: user.joinedDate,
        lastActive: user.lastActive,
        daysActive: user.daysActive,
        stats: {
          totalSessions,
          completedSessions,
          totalHours: Math.round(totalHours),
          mentorsCount: uniqueMentors.length,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── PUT /api/profile ────────────────────────────────────────────────────────
// Update profile (name, bio, role, skillsToLearn)
router.put('/', async (req, res) => {
  try {
    const allowedFields = ['name', 'bio', 'role', 'skillsToLearn'];
    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, message: 'Profile updated!', user });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// ─── PUT /api/profile/password ───────────────────────────────────────────────
// Change password
router.put('/password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both current and new password.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password changed successfully!' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
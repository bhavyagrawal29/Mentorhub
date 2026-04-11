const express = require('express');
const router = express.Router();
const Session = require('../models/session');
const Mentor = require('../models/mentor');
const { protect } = require('../middleware/auth');

// All session routes require authentication
router.use(protect);

// ─── POST /api/sessions ───────────────────────────────────────────────────────
// Book a session with a mentor
// Body: { mentorId, scheduledAt, topic, durationMinutes?, notes? }
router.post('/', async (req, res) => {
  try {
    const { mentorId, scheduledAt, topic, durationMinutes, notes } = req.body;

    if (!mentorId || !scheduledAt || !topic) {
      return res.status(400).json({
        success: false,
        message: 'mentorId, scheduledAt, and topic are required.',
      });
    }

    // Check mentor exists and is available
    const mentor = await Mentor.findById(mentorId);
    if (!mentor) {
      return res
        .status(404)
        .json({ success: false, message: 'Mentor not found.' });
    }
    if (!mentor.isAvailable) {
      return res
        .status(400)
        .json({ success: false, message: 'This mentor is currently unavailable.' });
    }

    // Check for scheduling conflict (same mentor, same time slot)
    const conflictingSession = await Session.findOne({
      mentor: mentorId,
      scheduledAt: new Date(scheduledAt),
      status: { $in: ['pending', 'confirmed'] },
    });
    if (conflictingSession) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is already booked. Please choose another time.',
      });
    }

    const session = await Session.create({
      user: req.user._id,
      mentor: mentorId,
      scheduledAt: new Date(scheduledAt),
      topic,
      durationMinutes: durationMinutes || 60,
      notes,
      price: mentor.pricePerSession,
    });

    // Populate mentor info before sending response
    await session.populate('mentor', 'name title avatarSeed');

    res.status(201).json({
      success: true,
      message: `Session booked with ${mentor.name}! They will confirm shortly.`,
      session,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/sessions ───────────────────────────────────────────────────────
// Get all sessions for the logged-in user
// Query: ?status=pending|confirmed|completed|cancelled
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;

    const sessions = await Session.find(filter)
      .populate('mentor', 'name title avatarSeed pricePerSession')
      .sort({ scheduledAt: 1 });

    // Summary counts
    const summary = {
      total: await Session.countDocuments({ user: req.user._id }),
      pending: await Session.countDocuments({ user: req.user._id, status: 'pending' }),
      confirmed: await Session.countDocuments({ user: req.user._id, status: 'confirmed' }),
      completed: await Session.countDocuments({ user: req.user._id, status: 'completed' }),
      cancelled: await Session.countDocuments({ user: req.user._id, status: 'cancelled' }),
    };

    res.json({ success: true, summary, sessions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/sessions/:id ───────────────────────────────────────────────────
// Get single session detail
router.get('/:id', async (req, res) => {
  try {
    const session = await Session.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).populate('mentor', 'name title avatarSeed bio pricePerSession skills');

    if (!session) {
      return res
        .status(404)
        .json({ success: false, message: 'Session not found.' });
    }

    res.json({ success: true, session });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── PUT /api/sessions/:id/cancel ────────────────────────────────────────────
// Cancel a session (only if pending or confirmed)
router.put('/:id/cancel', async (req, res) => {
  try {
    const session = await Session.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!session) {
      return res
        .status(404)
        .json({ success: false, message: 'Session not found.' });
    }

    if (!['pending', 'confirmed'].includes(session.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a session that is already ${session.status}.`,
      });
    }

    session.status = 'cancelled';
    await session.save();

    res.json({ success: true, message: 'Session cancelled.', session });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
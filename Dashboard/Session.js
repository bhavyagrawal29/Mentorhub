const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Mentor',
      required: true,
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Session date and time is required'],
    },
    durationMinutes: {
      type: Number,
      default: 60,
    },
    topic: {
      type: String,
      required: [true, 'Please describe what you want to learn'],
      maxlength: 300,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    price: {
      type: Number,
      required: true,
    },
    notes: {
      type: String,
      maxlength: 500,
    },
    meetingLink: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Session', sessionSchema);
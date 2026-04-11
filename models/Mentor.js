const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userName: String,
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

const mentorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Mentor name is required'],
      trim: true,
    },
    title: {
      type: String,
      required: true, // e.g. "Senior Software Engineer at Google"
    },
    bio: {
      type: String,
      required: true,
      maxlength: 500,
    },
    skills: {
      type: [String],
      required: true, // e.g. ["React", "Node.js", "System Design"]
    },
    category: {
      type: String,
      enum: ['Web Dev', 'Mobile', 'Data Science', 'DSA', 'Backend', 'Other'],
      required: true,
    },
    pricePerSession: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: '₹',
    },
    avatarSeed: {
      type: String,
      default: 'mentor',
    },
    reviews: [reviewSchema],
    averageRating: {
      type: Number,
      default: 0,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Recalculate average rating when reviews change
mentorSchema.methods.updateRatingStats = function () {
  if (this.reviews.length === 0) {
    this.averageRating = 0;
    this.totalReviews = 0;
  } else {
    const sum = this.reviews.reduce((acc, r) => acc + r.rating, 0);
    this.averageRating = parseFloat((sum / this.reviews.length).toFixed(1));
    this.totalReviews = this.reviews.length;
  }
};

module.exports = mongoose.model('Mentor', mentorSchema);
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // never return password in queries
    },
    role: {
      type: String,
      default: 'Junior Developer',
    },
    bio: {
      type: String,
      default: 'Learning and growing every day.',
      maxlength: 300,
    },
    avatarSeed: {
      type: String,
      default: 'junior',
    },
    skillsToLearn: {
      type: [String],
      default: ['React.js', 'Node.js'],
    },
    joinedDate: {
      type: Date,
      default: Date.now,
    },
    lastActive: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Virtual: days active
userSchema.virtual('daysActive').get(function () {
  const diff = Date.now() - new Date(this.joinedDate).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
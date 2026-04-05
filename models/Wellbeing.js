const mongoose = require('mongoose');

const wellbeingSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, trim: true },

    // stored as YYYY-MM-DD so one entry per calendar day
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'],
    },

    mood: {
      type: String,
      required: [true, 'Mood is required'],
      enum: ['great', 'good', 'neutral', 'bad', 'terrible'],
    },

    stressLevel: {
      type: Number,
      min: [1, 'Stress level must be at least 1'],
      max: [10, 'Stress level cannot exceed 10'],
      default: 5,
    },

    sleepHours: {
      type: Number,
      required: [true, 'Sleep hours are required'],
      min: [0, 'Sleep hours cannot be negative'],
      max: [24, 'Sleep hours cannot exceed 24'],
    },

    waterIntake: {
      type: Number,
      min: [0, 'Water intake cannot be negative'],
      max: [20, 'Water intake limit exceeded'],
      default: 0,
    },

    notes: {
      type: String,
      maxlength: [250, 'Notes cannot exceed 250 characters'],
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

// One check-in per student per day
wellbeingSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Wellbeing', wellbeingSchema);

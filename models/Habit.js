const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema(
  {
    userId:      { type: String, required: true, trim: true },
    name:        { type: String, required: [true, 'Habit name is required'], trim: true, maxlength: 100 },
    targetValue: { type: Number, required: true, min: [0.1, 'Target must be greater than 0'] },
    unit:        { type: String, default: 'times', trim: true },
    color:       { type: String, default: '#7c3aed' },

    // YYYY-MM-DD strings of dates this habit was completed
    completedDates: [{ type: String }],

    streak: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Unique habit name per user
habitSchema.index({ userId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Habit', habitSchema);

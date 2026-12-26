const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  recruiter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  candidate: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  role: { type: String, required: true, trim: true, maxlength: 120 },
  interviewType: {
    type: String,
    enum: ['general', 'behavioural', 'technical', 'hr'],
    default: 'general',
  },
  language: { type: String, enum: ['english', 'hindi'], default: 'english' },
  scheduledAt: { type: Date, required: true, index: true },
  status: {
    type: String,
    enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
    default: 'scheduled',
  },
  report: { type: mongoose.Schema.Types.ObjectId, ref: 'Report', default: null },
  finalDecision: {
    type: String,
    enum: ['pending', 'hire', 'advance', 'hold', 'decline'],
    default: 'pending',
  },
  recruiterNotes: { type: String, maxlength: 2000, default: '' },
  startedAt: { type: Date },
  completedAt: { type: Date },
}, { timestamps: true });

assignmentSchema.index({ recruiter: 1, scheduledAt: -1 });
assignmentSchema.index({ candidate: 1, scheduledAt: 1 });

module.exports = mongoose.model('AIInterviewAssignment', assignmentSchema);

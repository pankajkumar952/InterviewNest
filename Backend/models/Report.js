const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema({
  question:    { type: String, default: '' },
  answer:      { type: String, default: '' },
  analysis:    { type: String, default: '' },
  score:       { type: Number, default: null },
  isFallback:  { type: Boolean, default: false },
  source:      { type: String, default: 'llm' },
  strengths:   [{ type: String }],
  improvements:[{ type: String }],
  modelAnswer: { type: String, default: '' },
  wordCount:   { type: Number, default: 0  },
  fillerCount: { type: Number, default: 0  },
  skipped:     { type: Boolean, default: false },
});

const reportSchema = new mongoose.Schema({
  user:              { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignment:        { type: mongoose.Schema.Types.ObjectId, ref: 'AIInterviewAssignment', default: null },
  role:              { type: String, required: true },
  scoreVerified:     { type: Boolean, default: false },
  avgScore:          { type: Number, default: null },
  totalQuestions:    { type: Number, default: 0 },
  answeredQuestions: { type: Number, default: 0 },
  strongAnswers:     { type: Number, default: 0 },
  records:           [recordSchema],
}, { timestamps: true });

reportSchema.index(
  { assignment: 1 },
  { unique: true, partialFilterExpression: { assignment: { $type: 'objectId' } } }
);
reportSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);
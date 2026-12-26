const assert = require('node:assert/strict');
const { test } = require('node:test');
const mongoose = require('mongoose');
const AIInterviewAssignment = require('../models/AIInterviewAssignment');
const { start, updateDecision } = require('../controllers/aiInterviewController');

const invoke = async (handler, req) => {
  let statusCode;
  let responseBody;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      responseBody = payload;
      return this;
    },
  };
  await handler(req, res);
  return { statusCode, responseBody };
};

test('candidate start lookup is scoped to the authenticated candidate', async () => {
  const originalFindOne = AIInterviewAssignment.findOne;
  const assignmentId = new mongoose.Types.ObjectId().toString();
  const candidateId = new mongoose.Types.ObjectId().toString();
  let query;
  AIInterviewAssignment.findOne = async (filter) => {
    query = filter;
    return null;
  };

  try {
    const result = await invoke(start, {
      params: { id: assignmentId },
      user: { id: candidateId },
    });

    assert.deepEqual(query, { _id: assignmentId, candidate: candidateId });
    assert.equal(result.statusCode, 404);
  } finally {
    AIInterviewAssignment.findOne = originalFindOne;
  }
});

test('HR decision lookup is scoped to the owning recruiter', async () => {
  const originalFindOne = AIInterviewAssignment.findOne;
  const assignmentId = new mongoose.Types.ObjectId().toString();
  const recruiterId = new mongoose.Types.ObjectId().toString();
  let query;
  AIInterviewAssignment.findOne = async (filter) => {
    query = filter;
    return null;
  };

  try {
    const result = await invoke(updateDecision, {
      params: { id: assignmentId },
      user: { id: recruiterId, role: 'recruiter' },
      body: { finalDecision: 'hire', recruiterNotes: '' },
    });

    assert.deepEqual(query, { _id: assignmentId, recruiter: recruiterId });
    assert.equal(result.statusCode, 404);
  } finally {
    AIInterviewAssignment.findOne = originalFindOne;
  }
});

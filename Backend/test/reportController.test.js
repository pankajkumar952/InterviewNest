const assert = require('node:assert/strict');
const { test } = require('node:test');
const mongoose = require('mongoose');
const Report = require('../models/Report');
const AIInterviewAssignment = require('../models/AIInterviewAssignment');
const { saveReport } = require('../controllers/aiController');

const invokeSaveReport = async (body) => {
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
  await saveReport({ user: { id: 'test-user' }, body }, res);
  return { statusCode, responseBody };
};

test('saved report totals are calculated from normalized answer records', async () => {
  const originalCreate = Report.create;
  let savedData;
  Report.create = async (data) => {
    savedData = data;
    return data;
  };

  try {
    const result = await invokeSaveReport({
      role: 'Engineer',
      avgScore: 99,
      totalQuestions: 4,
      answeredQuestions: 4,
      strongAnswers: 4,
      records: [
        { answer: 'A complete answer', score: 80 },
        { answer: '', score: 100, skipped: true },
      ],
    });

    assert.equal(result.statusCode, 201);
    assert.equal(savedData.avgScore, 80);
    assert.equal(savedData.totalQuestions, 4);
    assert.equal(savedData.answeredQuestions, 1);
    assert.equal(savedData.strongAnswers, 1);
  } finally {
    Report.create = originalCreate;
  }
});

test('saved report average remains unavailable without scored answers', async () => {
  const originalCreate = Report.create;
  let savedData;
  Report.create = async (data) => {
    savedData = data;
    return data;
  };

  try {
    const result = await invokeSaveReport({
      role: 'Engineer',
      avgScore: 90,
      records: [{ answer: 'No analysis yet', score: null }],
    });

    assert.equal(result.statusCode, 201);
    assert.equal(savedData.avgScore, null);
    assert.equal(result.responseBody.report.avgScore, null);
  } finally {
    Report.create = originalCreate;
  }
});

test('assigned report retries complete an assignment without creating a duplicate report', async () => {
  const originalAssignmentFindOne = AIInterviewAssignment.findOne;
  const originalReportFindOne = Report.findOne;
  const assignmentId = new mongoose.Types.ObjectId();
  const reportId = new mongoose.Types.ObjectId();
  const assignment = {
    _id: assignmentId,
    status: 'in_progress',
    report: null,
    save: async () => {},
  };
  const existingReport = { _id: reportId, avgScore: 80 };

  AIInterviewAssignment.findOne = async () => assignment;
  Report.findOne = async () => existingReport;

  try {
    const result = await invokeSaveReport({
      role: 'Engineer',
      assignmentId: assignmentId.toString(),
      records: [],
    });

    assert.equal(result.statusCode, 200);
    assert.equal(result.responseBody.report, existingReport);
    assert.equal(assignment.status, 'completed');
    assert.equal(assignment.report, reportId);
  } finally {
    AIInterviewAssignment.findOne = originalAssignmentFindOne;
    Report.findOne = originalReportFindOne;
  }
});

test('new assigned reports are linked and complete the interview assignment', async () => {
  const originalAssignmentFindOne = AIInterviewAssignment.findOne;
  const originalReportFindOne = Report.findOne;
  const originalReportCreate = Report.create;
  const assignmentId = new mongoose.Types.ObjectId();
  const reportId = new mongoose.Types.ObjectId();
  const assignment = {
    _id: assignmentId,
    role: 'Engineer',
    status: 'in_progress',
    report: null,
    save: async () => {},
  };
  let savedData;

  AIInterviewAssignment.findOne = async () => assignment;
  Report.findOne = async () => null;
  Report.create = async (data) => {
    savedData = data;
    return { ...data, _id: reportId };
  };

  try {
    const result = await invokeSaveReport({
      role: 'Engineer',
      assignmentId: assignmentId.toString(),
      records: [{ question: 'Q', answer: 'A', score: 80 }],
    });

    assert.equal(result.statusCode, 201);
    assert.equal(savedData.assignment, assignmentId);
    assert.equal(savedData.scoreVerified, false);
    assert.equal(assignment.status, 'completed');
    assert.equal(assignment.report, reportId);
  } finally {
    AIInterviewAssignment.findOne = originalAssignmentFindOne;
    Report.findOne = originalReportFindOne;
    Report.create = originalReportCreate;
  }
});

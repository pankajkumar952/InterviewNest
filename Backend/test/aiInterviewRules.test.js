const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  canStartScheduledInterview,
  validateScheduleInput,
} = require('../services/aiInterviewRules');

describe('scheduled AI interview rules', () => {
  const now = new Date('2026-01-01T10:00:00.000Z');

  it('normalizes valid recruiter schedule input', () => {
    const result = validateScheduleInput({
      candidateEmail: ' Candidate@Example.com ',
      role: ' Senior Engineer ',
      scheduledAt: '2026-01-01T11:00:00.000Z',
      interviewType: 'technical',
      language: 'hindi',
    }, now);

    assert.equal(result.value.candidateEmail, 'candidate@example.com');
    assert.equal(result.value.role, 'Senior Engineer');
    assert.equal(result.value.language, 'hindi');
    assert.equal(result.value.interviewType, 'technical');
  });

  it('rejects invalid emails and past or invalid dates', () => {
    assert.match(validateScheduleInput({
      candidateEmail: 'not-an-email',
      role: 'Engineer',
      scheduledAt: '2026-01-01T11:00:00.000Z',
    }, now).error, /email/);
    assert.match(validateScheduleInput({
      candidateEmail: 'candidate@example.com',
      role: 'Engineer',
      scheduledAt: 'not-a-date',
    }, now).error, /future/);
  });

  it('opens the candidate start window 15 minutes before the slot', () => {
    const slot = new Date('2026-01-01T11:00:00.000Z');
    assert.equal(canStartScheduledInterview(slot, new Date('2026-01-01T10:44:59.999Z')), false);
    assert.equal(canStartScheduledInterview(slot, new Date('2026-01-01T10:45:00.000Z')), true);
    assert.equal(canStartScheduledInterview(slot, new Date('2026-01-01T11:20:00.000Z')), true);
  });
});

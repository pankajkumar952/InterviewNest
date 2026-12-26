const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const aiService = require('../services/groqService');

describe('AI provider fallbacks', () => {
  const previousApiKey = process.env.GROQ_API_KEY;

  before(() => {
    delete process.env.GROQ_API_KEY;
  });

  after(() => {
    if (previousApiKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = previousApiKey;
  });

  it('marks fallback questions as generic and identifies their source', async () => {
    const result = await aiService.generateQuestions('Product Designer', 3);

    assert.equal(result.questions.length, 3);
    assert.equal(result.isFallback, true);
    assert.equal(result.source, 'fallback');
    assert.deepEqual(result.data.questions, result.questions);
  });

  it('uses Hindi fallback questions when Hindi was selected', async () => {
    const result = await aiService.generateQuestions('Product Designer', 2, 'hindi');

    assert.equal(result.questions.length, 2);
    assert.match(result.questions[0], /अपने/);
    assert.match(result.questions[0], /भूमिका/);
    assert.equal(result.source, 'fallback');
  });

  it('returns Hindi feedback for empty or unattempted answers', async () => {
    const result = await aiService.analyzeAnswer('प्रश्न', 'नहीं पता', 'इंजीनियर', 'hindi');

    assert.equal(result.score, null);
    assert.match(result.analysis, /उत्तर नहीं दिया गया/);
    assert.equal(result.source, 'fallback');
  });

  it('does not present unavailable or rule-based answers as AI scores', async () => {
    const providerUnavailable = await aiService.analyzeAnswer(
      'Describe a project challenge.',
      'In my previous role I coordinated multiple teams through a complex project delivery.',
      'Project Manager'
    );
    const ruleBased = await aiService.analyzeAnswer('Describe your experience.', 'idk');

    assert.equal(providerUnavailable.score, null);
    assert.equal(providerUnavailable.isFallback, true);
    assert.equal(providerUnavailable.source, 'fallback');
    assert.ok(providerUnavailable.reason);
    assert.equal(ruleBased.score, null);
    assert.equal(ruleBased.source, 'fallback');
  });

  it('classifies provider rate limits and timeouts for explicit fallback reporting', () => {
    assert.equal(aiService.getProviderFailureReason({ status: 429 }), 'rate_limited');
    assert.equal(aiService.getProviderFailureReason({ code: 'ETIMEDOUT' }), 'timeout');
  });
});

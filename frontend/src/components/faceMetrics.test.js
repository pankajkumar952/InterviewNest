import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildFaceReport } from './faceMetrics.js';

describe('buildFaceReport', () => {
  it('returns null when no frames were recorded', () => {
    assert.equal(buildFaceReport([]), null);
  });

  it('summarizes measured frames without inventing scores', () => {
    const report = buildFaceReport([
      { faceCount: 1, faceAlignmentScore: 80, expressionBalanceScore: 60, expression: 'neutral' },
      { faceCount: 0, faceAlignmentScore: 0, expressionBalanceScore: 0, expression: null },
      { faceCount: 2, faceAlignmentScore: 0, expressionBalanceScore: 0, expression: 'happy' },
    ]);

    assert.deepEqual(report, {
      totalFrames: 3,
      faceAlignmentPct: 80,
      expressionBalancePct: 60,
      attentionIndicatorPct: 71,
      multiFacePct: 33,
      noFacePct: 33,
      expressionBreakdown: [
        { expression: 'neutral', pct: 33 },
        { expression: 'happy', pct: 33 },
      ],
      dominantExpression: 'neutral',
    });
  });

  it('keeps percentages within bounds and handles no detected faces', () => {
    const report = buildFaceReport([
      { faceCount: 0 },
      { faceCount: 0 },
    ]);

    assert.equal(report.faceAlignmentPct, 0);
    assert.equal(report.expressionBalancePct, 0);
    assert.equal(report.attentionIndicatorPct, 0);
    assert.equal(report.noFacePct, 100);
    assert.equal(report.dominantExpression, 'neutral');
  });
});

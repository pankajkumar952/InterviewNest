const clampPercent = (value) => Math.min(100, Math.max(0, Math.round(value)));

export function buildFaceReport(history) {
  if (!Array.isArray(history) || history.length === 0) return null;

  const totalFrames = history.length;
  const faceFrames = history.filter((frame) => frame.faceCount === 1);
  const average = (frames, key) => frames.length
    ? frames.reduce((sum, frame) => sum + (Number.isFinite(frame[key]) ? frame[key] : 0), 0) / frames.length
    : 0;
  const faceAlignmentPct = clampPercent(average(faceFrames, 'faceAlignmentScore'));
  const expressionBalancePct = clampPercent(average(faceFrames, 'expressionBalanceScore'));
  const multiFacePct = clampPercent(
    history.filter((frame) => frame.faceCount > 1).length / totalFrames * 100
  );
  const noFacePct = clampPercent(
    history.filter((frame) => frame.faceCount === 0).length / totalFrames * 100
  );

  const expressionCounts = new Map();
  history.forEach((frame) => {
    if (frame.expression) {
      expressionCounts.set(frame.expression, (expressionCounts.get(frame.expression) || 0) + 1);
    }
  });
  const expressionBreakdown = Array.from(expressionCounts, ([expression, count]) => ({
    expression,
    pct: clampPercent(count / totalFrames * 100),
  })).sort((a, b) => b.pct - a.pct);

  return {
    totalFrames,
    faceAlignmentPct,
    expressionBalancePct,
    attentionIndicatorPct: clampPercent(faceAlignmentPct * 0.55 + expressionBalancePct * 0.45),
    multiFacePct,
    noFacePct,
    expressionBreakdown,
    dominantExpression: expressionBreakdown[0]?.expression || 'neutral',
  };
}

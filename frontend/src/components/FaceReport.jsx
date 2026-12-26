const LABELS = {
  happy: 'Happy',
  sad: 'Sad',
  angry: 'Angry',
  fearful: 'Fearful',
  disgusted: 'Disgusted',
  surprised: 'Surprised',
  neutral: 'Neutral',
};

function Metric({ label, value }) {
  return (
    <div style={{ background: '#111827', border: '1px solid #1e293b', borderRadius: 12, padding: 16 }}>
      <div style={{ fontSize: 24, fontWeight: 800, color: '#a5b4fc' }}>{value}%</div>
      <div style={{ color: '#94a3b8', fontSize: 12 }}>{label}</div>
    </div>
  );
}

export default function FaceReport({ report, onClose }) {
  if (!report) return null;

  const expressions = Array.isArray(report.expressionBreakdown) ? report.expressionBreakdown : [];

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000, display: 'flex',
      alignItems: 'center', justifyContent: 'center', padding: 20,
      background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(5px)',
    }}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="face-report-title"
        style={{
          width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto',
          padding: 28, color: '#e2e8f0', background: '#0f172a',
          border: '1px solid #1e293b', borderRadius: 18, fontFamily: 'Inter, sans-serif',
        }}
      >
        <header style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h2 id="face-report-title" style={{ margin: 0 }}>Visual cues summary</h2>
            <p style={{ color: '#94a3b8', fontSize: 13 }}>
              {report.totalFrames} sampled frames; face-analysis estimates only
            </p>
          </div>
          <button onClick={onClose} aria-label="Close report">Close</button>
        </header>

        <p style={{
          padding: 12, color: '#cbd5e1', background: '#1e293b',
          borderRadius: 8, fontSize: 13, lineHeight: 1.5,
        }}>
          These computer-vision estimates can be inaccurate and are not measurements of
          eye contact, confidence, attention, personality, or job suitability.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          <Metric label="Face alignment estimate" value={report.faceAlignmentPct} />
          <Metric label="Expression balance estimate" value={report.expressionBalancePct} />
          <Metric label="Combined visual indicator" value={report.attentionIndicatorPct} />
          <Metric label="Frames with no face detected" value={report.noFacePct} />
          <Metric label="Frames with multiple faces" value={report.multiFacePct} />
        </div>

        <h3 style={{ margin: '24px 0 12px' }}>Detected expression labels (model estimates)</h3>
        {expressions.length === 0 && <p>No expressions were recorded.</p>}
        {expressions.map(({ expression, pct }) => (
          <div key={expression} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>{LABELS[expression] || expression}</span>
              <span>{pct}%</span>
            </div>
            <div style={{ height: 6, marginTop: 4, background: '#1e293b', borderRadius: 4 }}>
              <div style={{
                width: `${Math.min(100, Math.max(0, pct))}%`,
                height: '100%', background: '#818cf8', borderRadius: 4,
              }} />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

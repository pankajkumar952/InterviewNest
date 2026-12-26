import { useEffect, useRef, useState, useCallback } from 'react';
import * as faceapi from 'face-api.js';
import { buildFaceReport } from './faceMetrics';

const MAX_ANALYSIS_FRAMES = 3600;

export default function FaceAnalyzer({ videoRef, isActive, onReport, onMultiFace }) {
  const canvasRef      = useRef(null);
  const intervalRef    = useRef(null);
  const historyRef     = useRef([]);
  const loadedRef      = useRef(false);
  const analyzeRef     = useRef(null);
  const noFaceRef      = useRef(0);
  const onReportRef    = useRef(onReport);

  const [status, setStatus]           = useState('loading');
  const [faceCount, setFaceCount]     = useState(0);  // LIVE count, updates every frame
  const [noFace, setNoFace]           = useState(false);

  // Load models
  useEffect(() => {
    const load = async () => {
      if (loadedRef.current) { setStatus('ready'); return; }
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
          faceapi.nets.faceExpressionNet.loadFromUri('/models'),
          faceapi.nets.faceLandmark68TinyNet.loadFromUri('/models'),
        ]);
        loadedRef.current = true;
        setStatus('ready');
      } catch (e) {
        console.error('❌ Face model error:', e);
        setStatus('error');
      }
    };
    load();
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    onReportRef.current = onReport;
  }, [onReport]);

  const recordFrame = useCallback((frame) => {
    historyRef.current.push(frame);
    if (historyRef.current.length > MAX_ANALYSIS_FRAMES) historyRef.current.shift();
  }, []);

  const analyze = useCallback(async () => {
    const video  = videoRef?.current;
    const canvas = canvasRef?.current;
    if (!video || !canvas) return;
    if (video.readyState < 2 || video.videoWidth === 0) return;

    const ctx = canvas.getContext('2d');
    const displaySize = {
      width:  video.clientWidth  || video.videoWidth  || 320,
      height: video.clientHeight || video.videoHeight || 240,
    };
    canvas.width  = displaySize.width;
    canvas.height = displaySize.height;

    try {
      const options = new faceapi.TinyFaceDetectorOptions({
        inputSize: 224, scoreThreshold: 0.38,
      });

      const allFaces = await faceapi.detectAllFaces(video, options)
        .withFaceLandmarks(true)
        .withFaceExpressions();
      const count = allFaces.length;

      // ── ALWAYS update faceCount state — this makes warnings dynamic ──
      setFaceCount(count);

      if (count > 1) {
        noFaceRef.current  = 0;
        setNoFace(false);
        onMultiFace?.();

        // Draw red boxes around extra faces
        faceapi.matchDimensions(canvas, displaySize);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const resizedAll = faceapi.resizeResults(allFaces, displaySize);
        resizedAll.forEach((det, i) => {
          ctx.strokeStyle = i === 0 ? 'rgba(99,102,241,0.4)' : '#ef4444';
          ctx.lineWidth   = i === 0 ? 1.5 : 2.5;
          ctx.strokeRect(det.box.x, det.box.y, det.box.width, det.box.height);
        });
      } else if (count === 0) {
        // No face — clear canvas immediately
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        noFaceRef.current += 1;
        if (noFaceRef.current >= 5) setNoFace(true);
        // Still record this frame
        recordFrame({
          time: Date.now(), expression: null,
          faceAlignmentScore: 0, expressionBalanceScore: 0, faceCount: 0,
        });
        return;
      } else {
        // Exactly 1 face — clear and draw subtle box
        noFaceRef.current = 0;
        setNoFace(false);
      }

      const result = allFaces[0];
      if (!result) return;

      faceapi.matchDimensions(canvas, displaySize);
      const resized = faceapi.resizeResults(result, displaySize);

      // Single face: just draw thin box, NO landmarks
      if (count === 1) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const box = resized.detection.box;
        ctx.strokeStyle = 'rgba(99,102,241,0.3)';
        ctx.lineWidth   = 1.5;
        ctx.strokeRect(box.x, box.y, box.width, box.height);
      }

      // Face alignment estimate based on facial landmarks.
      const lms = result.landmarks.positions;
      const lec = {
        x: lms.slice(36,42).reduce((s,p)=>s+p.x,0)/6,
        y: lms.slice(36,42).reduce((s,p)=>s+p.y,0)/6,
      };
      const rec = {
        x: lms.slice(42,48).reduce((s,p)=>s+p.x,0)/6,
        y: lms.slice(42,48).reduce((s,p)=>s+p.y,0)/6,
      };
      const nose    = lms[30], chin  = lms[8];
      const eyeMidX = (lec.x + rec.x) / 2;
      const eyeMidY = (lec.y + rec.y) / 2;
      const eyeW    = Math.abs(rec.x - lec.x);
      const faceH   = Math.abs(chin.y - eyeMidY);
      const noseH   = Math.abs(nose.y - eyeMidY);

      const horizOffset = Math.abs(nose.x - eyeMidX) / (eyeW + 1);
      const vertRatio   = noseH / (faceH + 1);

      const horizScore = Math.max(0, 100 - (horizOffset / 0.25) * 100);
      const vertScore  = vertRatio >= 0.28 && vertRatio <= 0.58
        ? 100
        : vertRatio < 0.28
          ? Math.max(0, (vertRatio / 0.28) * 100)
          : Math.max(0, ((0.72 - vertRatio) / 0.14) * 100);
      const faceAlignmentScore = Math.round((horizScore * 0.6) + (vertScore * 0.4));

      // Expression-balance estimate; it is not a measure of confidence.
      const exp      = result.expressions;
      const positive = (exp.neutral||0) + (exp.happy||0);
      const negative = (exp.fearful||0) + (exp.sad||0) + (exp.angry||0)*1.5;
      const expressionBalanceScore = Math.round(Math.min(100, Math.max(0,
        (positive * 100) - (negative * 60)
      )));

      const sorted = Object.entries(exp).sort((a,b)=>b[1]-a[1]);
      const top    = sorted[0];

      recordFrame({
        time:       Date.now(),
        expression: top[0],
        faceAlignmentScore,
        expressionBalanceScore,
        faceCount:  count,
      });

    } catch (error) {
      console.error('Face analysis frame failed:', error);
      setStatus('error');
    }
  }, [onMultiFace, recordFrame, videoRef]);

  useEffect(() => { analyzeRef.current = analyze; }, [analyze]);

  useEffect(() => {
    clearInterval(intervalRef.current);

    if (status === 'ready' && isActive) {
      let cancelled = false;
      const analyzeNextFrame = async () => {
        await analyzeRef.current?.();
        if (!cancelled) intervalRef.current = setTimeout(analyzeNextFrame, 1000);
      };
      intervalRef.current = setTimeout(analyzeNextFrame, 800);
      return () => {
        cancelled = true;
        clearTimeout(intervalRef.current);
      };
    }

    if (!isActive && historyRef.current.length > 0) {
      const report = buildFaceReport(historyRef.current);
      onReportRef.current?.(report);
      historyRef.current = [];
    } else if (!isActive) {
      onReportRef.current?.(null);
    }

    return () => clearTimeout(intervalRef.current);
  }, [status, isActive]);

  return (
    <>
      {/* Canvas — thin box only */}
      <canvas ref={canvasRef} style={{
        position:'absolute', top:0, left:0,
        width:'100%', height:'100%',
        pointerEvents:'none', zIndex:5,
      }}/>

      {/* ── DYNAMIC multi-face warning — shows/hides based on LIVE faceCount ── */}
      {isActive && faceCount > 1 && (
        <div style={{
          position:'absolute', top:0, left:0, right:0, zIndex:20,
          background:'rgba(220,38,38,0.95)',
          padding:'8px 10px',
          display:'flex', alignItems:'center', gap:8,
          animation:'fadeIn 0.2s ease',
        }}>
          <span style={{fontSize:15,flexShrink:0}}>⚠️</span>
          <div>
            <div style={{fontSize:11,fontWeight:800,color:'white',lineHeight:1.3}}>
              {faceCount} PEOPLE DETECTED
            </div>
            <div style={{fontSize:9,color:'rgba(255,255,255,0.88)'}}>
              Only you should be visible during the interview
            </div>
          </div>
        </div>
      )}

      {/* ── DYNAMIC no-face warning — shows/hides based on LIVE state ── */}
      {isActive && noFace && faceCount === 0 && (
        <div style={{
          position:'absolute', top:0, left:0, right:0, zIndex:20,
          background:'rgba(217,119,6,0.95)',
          padding:'8px 10px',
          display:'flex', alignItems:'center', gap:8,
        }}>
          <span style={{fontSize:15,flexShrink:0}}>👤</span>
          <div>
            <div style={{fontSize:11,fontWeight:800,color:'white',lineHeight:1.3}}>
              FACE NOT DETECTED
            </div>
            <div style={{fontSize:9,color:'rgba(255,255,255,0.88)'}}>
              Move closer and look at the camera
            </div>
          </div>
        </div>
      )}

      {/* Tiny status dot */}
      {isActive && (
        <div style={{
          position:'absolute', bottom:8, right:8, zIndex:10,
          width:6, height:6, borderRadius:'50%', opacity:0.7,
          background: status === 'error' ? '#ef4444' : status === 'ready' ? '#10b981' : '#f59e0b',
        }}/>
      )}
      {isActive && status === 'error' && (
        <div role="alert" style={{
          position: 'absolute', bottom: 20, right: 8, zIndex: 10,
          padding: '4px 8px', borderRadius: 6, background: '#7f1d1d',
          color: 'white', fontSize: 10,
        }}>
          Face analysis unavailable; call continues
        </div>
      )}
    </>
  );
}
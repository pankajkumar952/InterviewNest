import { useEffect, useRef } from 'react';

const TRAIL_LIFETIME = 680;
const MAX_TRAIL_PARTICLES = 150;
const TRAIL_COLORS = ['#2dd4bf', '#5eead4', '#22d3ee', '#99f6e4'];

export default function CursorTrail() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const motionPreference = window.matchMedia(
      '(prefers-reduced-motion: reduce), (hover: none), (pointer: coarse)'
    );

    if (!ctx || motionPreference.matches) return undefined;

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let frame = 0;
    let pointerActive = false;
    let cursorX = 0;
    let cursorY = 0;
    const particles = [];

    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const drawTrail = (now) => {
      for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        const age = (now - particle.time) / particle.life;
        if (age >= 1) {
          particles.splice(i, 1);
          continue;
        }

        const fade = 1 - age;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vx *= 0.985;
        particle.vy *= 0.985;

        ctx.save();
        ctx.globalAlpha = fade * particle.opacity;
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.angle);
        ctx.shadowColor = particle.color;
        ctx.shadowBlur = particle.radius * 2;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, particle.radius * particle.stretch, particle.radius, 0, 0, Math.PI * 2);
        ctx.fill();

        if (particle.bright) {
          ctx.globalAlpha = fade;
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#ecfeff';
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0.7, particle.radius * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      return particles.length > 0;
    };

    const animate = (now) => {
      ctx.clearRect(0, 0, width, height);

      const hasTrail = drawTrail(now);

      if (hasTrail) {
        frame = requestAnimationFrame(animate);
      } else {
        frame = 0;
      }
    };

    const startAnimation = () => {
      if (!frame) frame = requestAnimationFrame(animate);
    };

    const onPointerMove = (event) => {
      if (event.pointerType !== 'mouse') return;

      const x = event.clientX;
      const y = event.clientY;
      const now = performance.now();
      if (pointerActive) {
        const dx = x - cursorX;
        const dy = y - cursorY;
        const distance = Math.hypot(dx, dy);
        if (distance > 0.5) {
          const steps = Math.min(Math.ceil(distance / 5), 18);

          for (let step = 1; step <= steps; step++) {
            const progress = step / steps;
            const pointX = cursorX + dx * progress;
            const pointY = cursorY + dy * progress;
            const angle = Math.atan2(dy, dx);
            const spread = 2 + Math.random() * 5;
            const offset = (Math.random() - 0.5) * spread * 2;
            const color = TRAIL_COLORS[Math.floor(Math.random() * TRAIL_COLORS.length)];
            particles.push({
              x: pointX - Math.sin(angle) * offset,
              y: pointY + Math.cos(angle) * offset,
              vx: (Math.random() - 0.5) * 0.5,
              vy: (Math.random() - 0.5) * 0.5,
              time: now,
              life: TRAIL_LIFETIME * (0.65 + Math.random() * 0.55),
              radius: 1.4 + Math.random() * 2.3,
              stretch: 0.8 + Math.random() * 1.25,
              angle: angle + (Math.random() - 0.5) * 1.2,
              color,
              opacity: 0.55 + Math.random() * 0.45,
              bright: Math.random() < 0.32,
            });
            if (Math.random() < 0.45) {
              particles.push({
                x: pointX + (Math.random() - 0.5) * 10,
                y: pointY + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 0.4,
                vy: (Math.random() - 0.5) * 0.4,
                time: now,
                life: TRAIL_LIFETIME * (0.5 + Math.random() * 0.45),
                radius: 1 + Math.random() * 1.5,
                stretch: 0.8 + Math.random() * 1.2,
                angle: Math.random() * Math.PI,
                color: TRAIL_COLORS[Math.floor(Math.random() * TRAIL_COLORS.length)],
                opacity: 0.45 + Math.random() * 0.4,
                bright: false,
              });
            }
          }
          if (particles.length > MAX_TRAIL_PARTICLES) {
            particles.splice(0, particles.length - MAX_TRAIL_PARTICLES);
          }
        }
      }

      cursorX = x;
      cursorY = y;
      pointerActive = true;
      startAnimation();
    };

    const onPointerLeave = (event) => {
      if (event.pointerType === 'mouse' && event.relatedTarget === null) {
        pointerActive = false;
        startAnimation();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!document.hidden && (pointerActive || particles.length)) {
        startAnimation();
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerout', onPointerLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerout', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 999999,
      }}
    />
  );
}

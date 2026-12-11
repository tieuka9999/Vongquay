import React, { useEffect, useRef } from 'react';

interface ConfettiOverlayProps {
  active: boolean;
  colors: string[];
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  opacity: number;
  shape: 'rect' | 'circle';
}

export const ConfettiOverlay: React.FC<ConfettiOverlayProps> = ({ active, colors }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const palette =
      colors.length > 0
        ? colors
        : ['#2563EB', '#DC2626', '#F59E0B', '#059669', '#7C3AED'];

    const particles: Particle[] = [];
    const w = window.innerWidth;
    const h = window.innerHeight;

    // Launch bursts from left & right sides + top center
    for (let i = 0; i < 120; i++) {
      const fromLeft = i % 3 === 0;
      const fromRight = i % 3 === 1;
      const startX = fromLeft ? w * 0.15 : fromRight ? w * 0.85 : w * 0.5;
      const startY = fromLeft || fromRight ? h * 0.65 : h * 0.25;

      const angle = fromLeft
        ? -Math.PI / 3 + (Math.random() - 0.5) * 0.9
        : fromRight
          ? (-2 * Math.PI) / 3 + (Math.random() - 0.5) * 0.9
          : Math.random() * Math.PI * 2;
      const speed = 5 + Math.random() * 11;

      particles.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3,
        size: 6 + Math.random() * 6,
        color: palette[i % palette.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        opacity: 1,
        shape: i % 4 === 0 ? 'circle' : 'rect',
      });
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.26; // gravity
        p.vx *= 0.99;
        p.rotation += p.vRot;

        if (elapsed > 1800) {
          p.opacity = Math.max(0, p.opacity - 0.02);
        }

        if (p.opacity > 0.01 && p.y < window.innerHeight + 40) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
          }
          ctx.restore();
        }
      }

      if (alive && elapsed < 3600) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active, colors]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
      aria-hidden="true"
    />
  );
};

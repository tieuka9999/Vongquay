import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getContrastTextColor, getSliceColors, WheelSettings } from '../types/wheel';
import { soundEngine } from '../utils/soundEngine';

export interface SpinResult {
  name: string;
  index: number;
  color: string;
}

interface WheelCanvasProps {
  entries: string[];
  paletteColors: string[];
  settings: WheelSettings;
  isSpinning: boolean;
  spinRequestCounter: number;
  onSpinStart: () => void;
  onSpinEnd: (result: SpinResult) => void;
}

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function truncateToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

export const WheelCanvas: React.FC<WheelCanvasProps> = ({
  entries,
  paletteColors,
  settings,
  isSpinning,
  spinRequestCounter,
  onSpinStart,
  onSpinEnd,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const rotationRef = useRef<number>(0);
  const pointerDeflectionRef = useRef<number>(0);
  const pointerVelocityRef = useRef<number>(0);
  const spinningRef = useRef<boolean>(false);
  const spinStartTimeRef = useRef<number>(0);
  const spinStartAngleRef = useRef<number>(0);
  const spinTargetAngleRef = useRef<number>(0);
  const lastPegIndexRef = useRef<number>(0);
  const lastHandledCounterRef = useRef<number>(spinRequestCounter);

  const [hoveredName, setHoveredName] = useState<string>('');
  const [canvasSize, setCanvasSize] = useState<number>(560);

  const sliceColors = useMemo(
    () => getSliceColors(entries.length, paletteColors),
    [entries.length, paletteColors]
  );

  // Store latest props in refs so the 60fps animation loop always reads fresh config
  const entriesRef = useRef(entries);
  const colorsRef = useRef(sliceColors);
  const settingsRef = useRef(settings);
  const onSpinEndRef = useRef(onSpinEnd);

  entriesRef.current = entries;
  colorsRef.current = sliceColors;
  settingsRef.current = settings;
  onSpinEndRef.current = onSpinEnd;

  const getIndexAtPointer = useCallback((angleRad: number, count: number): number => {
    if (count <= 0) return -1;
    const sliceAngle = (Math.PI * 2) / count;
    const twoPi = Math.PI * 2;
    const normalized = ((-angleRad % twoPi) + twoPi) % twoPi;
    return Math.floor(normalized / sliceAngle) % count;
  }, []);

  const triggerSpin = useCallback(() => {
    if (spinningRef.current || entriesRef.current.length === 0) return;

    soundEngine.unlock();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const durationSec = prefersReducedMotion ? 0.6 : settingsRef.current.spinDuration;
    const extraSpins = prefersReducedMotion
      ? 1
      : Math.max(4, Math.round(durationSec * 1.35));
    const randomFinalOffset = Math.random() * Math.PI * 2;

    const currentRot = rotationRef.current;
    const twoPi = Math.PI * 2;
    const currentRemainder = ((currentRot % twoPi) + twoPi) % twoPi;
    const targetDelta =
      extraSpins * twoPi + ((randomFinalOffset - currentRemainder + twoPi) % twoPi);

    spinningRef.current = true;
    spinStartTimeRef.current = performance.now();
    spinStartAngleRef.current = currentRot;
    spinTargetAngleRef.current = currentRot + targetDelta;

    const sliceAngle = twoPi / entriesRef.current.length;
    lastPegIndexRef.current = Math.floor(currentRot / sliceAngle);

    onSpinStart();
  }, [onSpinStart]);

  // Listen for external spin triggers (Top Bar CTA or Spacebar)
  useEffect(() => {
    if (spinRequestCounter !== lastHandledCounterRef.current) {
      lastHandledCounterRef.current = spinRequestCounter;
      triggerSpin();
    }
  }, [spinRequestCounter, triggerSpin]);

  // Responsive square sizing via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const maxDim = Math.min(rect.width, Math.max(320, window.innerHeight - 170));
      const next = Math.max(290, Math.min(680, Math.floor(maxDim)));
      setCanvasSize(next);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    window.addEventListener('resize', updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Main 60fps canvas render + physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastFrameTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
      lastFrameTime = now;

      const list = entriesRef.current;
      const colors = colorsRef.current;
      const cfg = settingsRef.current;
      const count = list.length;

      // 1. Update rotation physics
      if (spinningRef.current && count > 0) {
        const durationMs = (prefersReducedMotion ? 0.6 : cfg.spinDuration) * 1000;
        const elapsed = now - spinStartTimeRef.current;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = easeOutQuint(progress);

        const prevRot = rotationRef.current;
        const nextRot =
          spinStartAngleRef.current +
          (spinTargetAngleRef.current - spinStartAngleRef.current) * eased;
        rotationRef.current = nextRot;

        // Detect peg crossings for audio tick + pointer flapper deflection
        const sliceAngle = (Math.PI * 2) / count;
        const currentPegIndex = Math.floor(nextRot / sliceAngle);
        if (currentPegIndex !== lastPegIndexRef.current) {
          lastPegIndexRef.current = currentPegIndex;
          const speedRatio = Math.max(0, 1 - progress);
          // Deflect pointer upward/counter-clockwise slightly as peg pushes through
          pointerDeflectionRef.current = -0.34 - speedRatio * 0.14;
          pointerVelocityRef.current = 0;

          if (cfg.soundEnabled) {
            soundEngine.playTick(cfg.tickSound, cfg.volume, speedRatio);
          }
        }

        // Update currently pointed name subtly
        if (Math.abs(nextRot - prevRot) > 0.0001) {
          const idx = getIndexAtPointer(nextRot, count);
          if (idx >= 0) {
            setHoveredName(list[idx]);
          }
        }

        if (progress >= 1) {
          spinningRef.current = false;
          rotationRef.current = spinTargetAngleRef.current;
          const winIndex = getIndexAtPointer(rotationRef.current, count);
          if (winIndex >= 0) {
            const winName = list[winIndex];
            const winColor = colors[winIndex] || '#2563EB';
            setHoveredName(winName);
            onSpinEndRef.current({
              name: winName,
              index: winIndex,
              color: winColor,
            });
          }
        }
      } else if (cfg.idleSpin && !prefersReducedMotion && count > 0) {
        // Gentle ambient rotation when idle
        rotationRef.current += dt * 0.14;
      }

      // Spring physics for pointer flapper return
      const stiffness = 240;
      const damping = 18;
      const force = -stiffness * pointerDeflectionRef.current;
      pointerVelocityRef.current += force * dt;
      pointerVelocityRef.current *= Math.exp(-damping * dt);
      pointerDeflectionRef.current += pointerVelocityRef.current * dt;

      // 2. Draw high-DPI wheel
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelSize = Math.floor(canvasSize * dpr);
      if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
        canvas.width = pixelSize;
        canvas.height = pixelSize;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvasSize, canvasSize);

      const cx = canvasSize / 2;
      const cy = canvasSize / 2;
      const pointerMargin = Math.max(26, canvasSize * 0.055);
      const radius = canvasSize / 2 - pointerMargin;
      const hubRadius = Math.max(34, radius * 0.145);

      const isDark = document.documentElement.classList.contains('dark');

      // Outer subtle drop shadow
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy + 4, radius + 5, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? 'rgba(0, 0, 0, 0.45)' : 'rgba(15, 23, 42, 0.12)';
      ctx.fill();
      ctx.restore();

      if (count === 0) {
        // Clean empty state wheel
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? '#1E293B' : '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = isDark ? '#334155' : '#CBD5E1';
        ctx.stroke();

        ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
        ctx.font = `600 ${Math.max(14, Math.round(radius * 0.075))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Chưa có tên học sinh', cx, cy - 10);
        ctx.font = `400 ${Math.max(12, Math.round(radius * 0.055))}px "DM Sans", sans-serif`;
        ctx.fillText('Thêm danh sách ở cột bên phải', cx, cy + 16);
        ctx.restore();

        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const sliceAngle = (Math.PI * 2) / count;
      const rot = rotationRef.current;

      // Draw slices
      for (let i = 0; i < count; i++) {
        const startA = rot + i * sliceAngle;
        const endA = startA + sliceAngle;
        const fill = colors[i % colors.length];

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startA, endA);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();

        if (count > 1) {
          ctx.lineWidth = count > 36 ? 1 : 1.75;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.stroke();
        }

        // Draw slice label
        const midA = startA + sliceAngle / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(midA);

        const textColor = getContrastTextColor(fill);
        ctx.fillStyle = textColor;

        // Calculate optimal font size that fits both slice arc height and radial length
        const arcHeightAtMid = 2 * (radius * 0.65) * Math.sin(sliceAngle / 2);
        const maxFontSize =
          count <= 6 ? 22 : count <= 12 ? 19 : count <= 24 ? 15 : count <= 40 ? 12 : 10;
        const fontSize = Math.max(
          9,
          Math.min(maxFontSize, Math.floor(arcHeightAtMid * 0.68))
        );

        ctx.font = `600 ${fontSize}px "DM Sans", "Plus Jakarta Sans", sans-serif`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'right';

        const innerPad = hubRadius + 16;
        const outerPad = radius - 18;
        const availableRadialWidth = Math.max(40, outerPad - innerPad);
        const label = truncateToWidth(ctx, list[i], availableRadialWidth);

        ctx.fillText(label, outerPad, 0);
        ctx.restore();
      }

      // Outer rim ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(5, radius * 0.025);
      ctx.strokeStyle = isDark ? '#334155' : '#FFFFFF';
      ctx.stroke();

      // Outer brass/slate pegs at slice boundaries
      if (count <= 60) {
        const pegRadius = count > 30 ? 2.5 : 3.8;
        for (let i = 0; i < count; i++) {
          const angle = rot + i * sliceAngle;
          const px = cx + Math.cos(angle) * (radius - 1);
          const py = cy + Math.sin(angle) * (radius - 1);

          ctx.beginPath();
          ctx.arc(px, py, pegRadius, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? '#F8FAFC' : '#1E293B';
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
        }
      }

      // Center Hub
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, hubRadius + 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, hubRadius, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#0F172A' : '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = isDark ? '#475569' : '#E2E8F0';
      ctx.stroke();

      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.font = `800 ${Math.max(12, Math.round(hubRadius * 0.34))}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spinningRef.current ? '•••' : 'QUAY', cx, cy);
      ctx.restore();

      // Right-side 3 o'clock mechanical pointer flapper
      ctx.save();
      const pivotX = cx + radius + pointerMargin * 0.65;
      const pivotY = cy;
      ctx.translate(pivotX, pivotY);
      ctx.rotate(pointerDeflectionRef.current);

      const pointerLen = pointerMargin * 0.95 + 10;
      const pointerHalfH = Math.max(11, pointerMargin * 0.42);

      // Pointer shadow
      ctx.beginPath();
      ctx.moveTo(-pointerLen, 2);
      ctx.lineTo(8, -pointerHalfH + 2);
      ctx.lineTo(8, pointerHalfH + 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.fill();

      // Pointer body
      ctx.beginPath();
      ctx.moveTo(-pointerLen, 0);
      ctx.lineTo(8, -pointerHalfH);
      ctx.arc(8, 0, pointerHalfH, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = '#EF4444';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Pivot rivet
      ctx.beginPath();
      ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [canvasSize, getIndexAtPointer]);

  return (
    <div
      ref={containerRef}
      className="flex w-full flex-col items-center justify-center select-none"
    >
      <div className="relative flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={canvasSize}
          height={canvasSize}
          style={{ width: canvasSize, height: canvasSize }}
          onClick={triggerSpin}
          role="button"
          tabIndex={0}
          aria-label="Quay vòng quay gọi tên học sinh"
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              triggerSpin();
            }
          }}
          className={`rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
            entries.length > 0 && !isSpinning
              ? 'cursor-pointer transition-transform duration-150 active:scale-[0.99]'
              : 'cursor-default'
          }`}
        />
      </div>

      {/* Live readout bar below the wheel */}
      <div className="mt-3 flex min-h-8 items-center justify-center gap-3 text-center">
        {isSpinning && hoveredName ? (
          <p className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 truncate max-w-md">
            {hoveredName}
          </p>
        ) : entries.length > 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Nhấp vào vòng quay hoặc nhấn phím{' '}
            <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Space
            </kbd>{' '}
            để quay
          </p>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Thêm ít nhất 1 tên để bắt đầu quay
          </p>
        )}
      </div>
    </div>
  );
};

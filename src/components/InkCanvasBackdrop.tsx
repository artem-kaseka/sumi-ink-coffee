import { useEffect, useRef } from 'react';
import { getBean, getRoast } from '../data/coffeeData';
import type { InkCanvasBackdropProps } from '../types/coffee';
import '../styles/ink-animations.css';

interface InkBloomRing {
  x: number;
  y: number;
  age: number;
  duration: number;
  maxRadius: number;
  r: number;
  g: number;
  b: number;
  baseAlpha: number;
  vertexOffsets: number[];
  vertexPhases: number[];
  isStamp: boolean;
}

interface InkDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  duration: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
}

interface MistWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  thickness: number;
  phase: number;
  freq: number;
  amp: number;
  alpha: number;
}

function parseHexColor(hex: string | undefined): [number, number, number] {
  if (!hex) return [17, 18, 20];
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b];
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b];
    }
  }
  return [17, 18, 20];
}

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function createMistWisps(width: number, height: number): MistWisp[] {
  const wisps: MistWisp[] = [];
  const count = 7;
  for (let i = 0; i < count; i += 1) {
    const edgeSide = i % 2 === 0 ? 0.14 : 0.86;
    wisps.push({
      x: width * (edgeSide + (Math.random() - 0.5) * 0.24),
      y: height * (0.2 + Math.random() * 0.72),
      vx: (Math.random() - 0.5) * 8,
      vy: -9 - Math.random() * 11,
      length: 110 + Math.random() * 140,
      thickness: 22 + Math.random() * 28,
      phase: Math.random() * Math.PI * 2,
      freq: 0.45 + Math.random() * 0.55,
      amp: 14 + Math.random() * 22,
      alpha: 0.024 + Math.random() * 0.022,
    });
  }
  return wisps;
}

function drawOrganicLoop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  offsets: number[],
  phases: number[],
  ageSec: number
) {
  const n = offsets.length;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i += 1) {
    const angle = (i / n) * Math.PI * 2;
    const wobble =
      1 +
      offsets[i] * 0.16 +
      Math.sin(ageSec * 2.1 + phases[i]) * 0.032;
    const rad = radius * wobble;
    pts.push({
      x: cx + Math.cos(angle) * rad,
      y: cy + Math.sin(angle) * rad,
    });
  }

  ctx.beginPath();
  const last = pts[n - 1];
  const first = pts[0];
  ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
  for (let i = 0; i < n; i += 1) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const midX = (curr.x + next.x) * 0.5;
    const midY = (curr.y + next.y) * 0.5;
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
  }
  ctx.closePath();
}

export function InkCanvasBackdrop({
  activeStep,
  selection,
  burst,
}: InkCanvasBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const lastBurstIdRef = useRef<number | null>(null);
  const reducedMotionRef = useRef<boolean>(false);

  const ringsRef = useRef<InkBloomRing[]>([]);
  const dropletsRef = useRef<InkDroplet[]>([]);
  const wispsRef = useRef<MistWisp[]>([]);
  const mistPresenceRef = useRef<number>(0);

  const stepRef = useRef(activeStep);
  stepRef.current = activeStep;

  const selectionRef = useRef(selection);
  selectionRef.current = selection;

  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844,
    dpr: 1,
  });

  const startLoopRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mediaQuery.matches;

    const syncSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (wispsRef.current.length === 0) {
        wispsRef.current = createMistWisps(width, height);
      }
    };

    syncSize();

    const stopLoop = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };

    const tick = (now: number) => {
      if (reducedMotionRef.current) {
        ctx.clearRect(0, 0, sizeRef.current.width, sizeRef.current.height);
        stopLoop();
        return;
      }

      const dt =
        lastTimeRef.current === 0
          ? 0.016
          : Math.min(0.05, Math.max(0.004, (now - lastTimeRef.current) / 1000));
      lastTimeRef.current = now;

      const { width, height } = sizeRef.current;
      ctx.clearRect(0, 0, width, height);

      // Smoothly ramp ambient brew mist presence
      const targetMist = stepRef.current === 'brew' ? 1 : 0;
      const mistStep = targetMist > mistPresenceRef.current ? dt * 0.9 : -dt * 1.1;
      mistPresenceRef.current = Math.max(
        0,
        Math.min(1, mistPresenceRef.current + mistStep)
      );

      if (mistPresenceRef.current > 0.004) {
        const bean = getBean(selectionRef.current.bean);
        const roast = getRoast(selectionRef.current.roast);
        const [mr, mg, mb] = parseHexColor(bean.inkTint);
        const smokeScale = 0.72 + roast.smokeDensity * 0.55;
        const tSec = now * 0.001;

        for (let i = 0; i < wispsRef.current.length; i += 1) {
          const w = wispsRef.current[i];
          w.x += (w.vx + Math.sin(tSec * w.freq + w.phase) * 7) * dt;
          w.y += w.vy * dt;

          if (w.y + w.length < -40) {
            w.y = height + 60 + Math.random() * 80;
            const side = i % 2 === 0 ? 0.14 : 0.86;
            w.x = width * (side + (Math.random() - 0.5) * 0.28);
          }

          const alpha = w.alpha * mistPresenceRef.current * smokeScale;
          const sway = Math.sin(tSec * w.freq + w.phase) * w.amp;
          const grad = ctx.createRadialGradient(
            w.x,
            w.y,
            2,
            w.x + sway * 0.3,
            w.y - w.length * 0.35,
            w.length * 0.78
          );
          grad.addColorStop(0, `rgba(${mr}, ${mg}, ${mb}, ${alpha.toFixed(4)})`);
          grad.addColorStop(
            0.55,
            `rgba(${mr}, ${mg}, ${mb}, ${(alpha * 0.45).toFixed(4)})`
          );
          grad.addColorStop(1, `rgba(${mr}, ${mg}, ${mb}, 0)`);

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(w.x, w.y + w.length * 0.35);
          ctx.bezierCurveTo(
            w.x - sway,
            w.y + w.length * 0.05,
            w.x + sway,
            w.y - w.length * 0.25,
            w.x - sway * 0.4,
            w.y - w.length * 0.65
          );
          ctx.lineCap = 'round';
          ctx.lineWidth = w.thickness;
          ctx.strokeStyle = grad;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw expanding organic wet-paper ink bloom rings
      const activeRings: InkBloomRing[] = [];
      for (let i = 0; i < ringsRef.current.length; i += 1) {
        const ring = ringsRef.current[i];
        ring.age += dt;
        const progress = ring.age / ring.duration;
        if (progress >= 1) continue;
        activeRings.push(ring);

        const eased = easeOutCubic(progress);
        const radius = 10 + ring.maxRadius * eased;
        const fadeOut = Math.pow(1 - progress, 1.45);
        const alpha = ring.baseAlpha * fadeOut;

        // Soft interior feathered watercolor bleed
        const fillGrad = ctx.createRadialGradient(
          ring.x,
          ring.y,
          radius * 0.08,
          ring.x,
          ring.y,
          radius * 1.06
        );
        fillGrad.addColorStop(
          0,
          `rgba(${ring.r}, ${ring.g}, ${ring.b}, ${(alpha * 0.24).toFixed(4)})`
        );
        fillGrad.addColorStop(
          0.74,
          `rgba(${ring.r}, ${ring.g}, ${ring.b}, ${(alpha * 0.46).toFixed(4)})`
        );
        fillGrad.addColorStop(
          0.94,
          `rgba(${ring.r}, ${ring.g}, ${ring.b}, ${(alpha * 0.72).toFixed(4)})`
        );
        fillGrad.addColorStop(1, `rgba(${ring.r}, ${ring.g}, ${ring.b}, 0)`);

        ctx.save();
        drawOrganicLoop(
          ctx,
          ring.x,
          ring.y,
          radius,
          ring.vertexOffsets,
          ring.vertexPhases,
          ring.age
        );
        ctx.fillStyle = fillGrad;
        ctx.fill();

        // Wet-paper capillary outer edge line
        ctx.strokeStyle = `rgba(${ring.r}, ${ring.g}, ${ring.b}, ${(
          alpha * (ring.isStamp ? 1.55 : 1.05)
        ).toFixed(4)})`;
        ctx.lineWidth = ring.isStamp ? 2.1 - eased * 1.1 : 1.5 - eased * 0.85;
        ctx.stroke();

        // Subtle secondary inner echo ring
        if (radius > 24) {
          drawOrganicLoop(
            ctx,
            ring.x,
            ring.y,
            radius * 0.68,
            ring.vertexOffsets,
            ring.vertexPhases,
            ring.age + 0.35
          );
          ctx.strokeStyle = `rgba(${ring.r}, ${ring.g}, ${ring.b}, ${(
            alpha * 0.48
          ).toFixed(4)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
        ctx.restore();
      }
      ringsRef.current = activeRings;

      // Draw radiating feathered ink splash droplets
      const activeDroplets: InkDroplet[] = [];
      for (let i = 0; i < dropletsRef.current.length; i += 1) {
        const drop = dropletsRef.current[i];
        drop.age += dt;
        const progress = drop.age / drop.duration;
        if (progress >= 1) continue;
        activeDroplets.push(drop);

        // Paper friction slows droplets quickly into settled micro-blots
        const drag = Math.pow(0.06, dt);
        drop.vx *= drag;
        drop.vy *= drag;
        drop.x += drop.vx * dt;
        drop.y += drop.vy * dt;

        const speed = Math.hypot(drop.vx, drop.vy);
        const fade = Math.pow(1 - progress, 1.35);
        const bleedRadius = drop.radius * (1 + progress * 0.55);
        const alpha = drop.alpha * fade;

        ctx.save();
        // Soft paper halo around settled droplet
        const halo = ctx.createRadialGradient(
          drop.x,
          drop.y,
          bleedRadius * 0.2,
          drop.x,
          drop.y,
          bleedRadius * 2.1
        );
        halo.addColorStop(
          0,
          `rgba(${drop.r}, ${drop.g}, ${drop.b}, ${(alpha * 0.42).toFixed(4)})`
        );
        halo.addColorStop(1, `rgba(${drop.r}, ${drop.g}, ${drop.b}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(drop.x, drop.y, bleedRadius * 2.1, 0, Math.PI * 2);
        ctx.fill();

        // Core droplet with slight motion elongation while flying
        ctx.translate(drop.x, drop.y);
        if (speed > 18) {
          ctx.rotate(Math.atan2(drop.vy, drop.vx));
          const stretch = Math.min(2.1, 1 + speed / 220);
          ctx.scale(stretch, 1 / Math.sqrt(stretch));
        }
        ctx.fillStyle = `rgba(${drop.r}, ${drop.g}, ${drop.b}, ${alpha.toFixed(4)})`;
        ctx.beginPath();
        ctx.arc(0, 0, bleedRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      dropletsRef.current = activeDroplets;

      const keepRunning =
        ringsRef.current.length > 0 ||
        dropletsRef.current.length > 0 ||
        stepRef.current === 'brew' ||
        mistPresenceRef.current > 0.004;

      if (keepRunning) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        lastTimeRef.current = 0;
      }
    };

    startLoopRef.current = () => {
      if (reducedMotionRef.current) return;
      if (rafRef.current === null) {
        lastTimeRef.current = 0;
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
      if (event.matches) {
        ringsRef.current = [];
        dropletsRef.current = [];
        mistPresenceRef.current = 0;
        ctx.clearRect(0, 0, sizeRef.current.width, sizeRef.current.height);
        stopLoop();
      } else if (stepRef.current === 'brew') {
        startLoopRef.current();
      }
    };

    window.addEventListener('resize', syncSize);
    mediaQuery.addEventListener('change', handleMotionChange);

    if (stepRef.current === 'brew' && !reducedMotionRef.current) {
      startLoopRef.current();
    }

    return () => {
      stopLoop();
      window.removeEventListener('resize', syncSize);
      mediaQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  // Wake ambient ink mist loop whenever entering or leaving brew step
  useEffect(() => {
    if (reducedMotionRef.current) return;
    if (activeStep === 'brew' || mistPresenceRef.current > 0.004) {
      startLoopRef.current();
    }
  }, [activeStep]);

  // Spawn organic wet-paper bloom + 10-16 splash droplets on each new burst
  useEffect(() => {
    if (!burst || burst.id === lastBurstIdRef.current) return;
    lastBurstIdRef.current = burst.id;
    if (reducedMotionRef.current) return;

    const { width, height } = sizeRef.current;
    const originX =
      Number.isFinite(burst.x) && burst.x > 0 ? burst.x : width * 0.5;
    const originY =
      Number.isFinite(burst.y) && burst.y > 0 ? burst.y : height * 0.36;

    const intensity = Math.max(0.5, Math.min(2, burst.intensity ?? 1));
    const isStamp = burst.kind === 'stamp';
    const fallbackTint = isStamp
      ? '#C8372D'
      : getBean(selectionRef.current.bean).inkTint;
    const [r, g, b] = parseHexColor(burst.tint ?? fallbackTint);

    const vertexCount = 24;
    const vertexOffsets: number[] = [];
    const vertexPhases: number[] = [];
    for (let i = 0; i < vertexCount; i += 1) {
      vertexOffsets.push((Math.random() - 0.5) * 2);
      vertexPhases.push(Math.random() * Math.PI * 2);
    }

    ringsRef.current.push({
      x: originX,
      y: originY,
      age: 0,
      duration: isStamp ? 1.05 : 1.18,
      maxRadius: (isStamp ? 105 : 88) * intensity,
      r,
      g,
      b,
      baseAlpha: isStamp ? 0.32 : 0.21,
      vertexOffsets,
      vertexPhases,
      isStamp,
    });

    const dropletCount = 10 + Math.floor(Math.random() * 7); // 10 to 16 droplets
    for (let i = 0; i < dropletCount; i += 1) {
      const baseAngle = (i / dropletCount) * Math.PI * 2;
      const angle = baseAngle + (Math.random() - 0.5) * 0.48;
      const speed = (110 + Math.random() * 195) * intensity;
      const startOffset = 6 + Math.random() * 10;

      dropletsRef.current.push({
        x: originX + Math.cos(angle) * startOffset,
        y: originY + Math.sin(angle) * startOffset,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.3 + Math.random() * 2.7,
        age: 0,
        duration: 0.85 + Math.random() * 0.55,
        r,
        g,
        b,
        alpha: (isStamp ? 0.44 : 0.3) + Math.random() * 0.14,
      });
    }

    // Cap particle backlog if user clicks very rapidly
    if (ringsRef.current.length > 10) {
      ringsRef.current = ringsRef.current.slice(-10);
    }
    if (dropletsRef.current.length > 140) {
      dropletsRef.current = dropletsRef.current.slice(-140);
    }

    startLoopRef.current();
  }, [burst]);

  return (
    <canvas
      ref={canvasRef}
      className="ink-canvas-backdrop"
      aria-hidden="true"
    />
  );
}

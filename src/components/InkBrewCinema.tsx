import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { getBean, getCoffeeType, getRoast } from '../data/coffeeData';
import type {
  CoffeeTypeId,
  InkBrewCinemaProps,
} from '../types/coffee';
import '../styles/ink-animations.css';

interface TouchRipple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

interface FallingGrain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  sides: number;
}

interface InkTendrilPoint {
  x: number;
  y: number;
}

interface InkTendril {
  points: InkTendrilPoint[];
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  seed: number;
  width: number;
}

interface VaporPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  radius: number;
  phase: number;
}

interface CondensationBead {
  x: number;
  y: number;
  vy: number;
  radius: number;
}

const SCENE_W = 560;
const SCENE_H = 320;

const STAGE_SHORT_PREINFUSE: Record<CoffeeTypeId, string> = {
  pourover: 'Bloom',
  espresso: 'Tamp',
  flatwhite: 'Steam',
  colddrip: 'Chill',
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp01(t);
  return 1 - inv * inv * inv;
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.round(sec));
  const mins = Math.floor(clamped / 60);
  const rem = clamped % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

function drawBeanIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle: number,
  rgb: [number, number, number]
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(247, 246, 242, 0.34)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.65, 0.4);
  ctx.bezierCurveTo(-rx * 0.2, -ry * 0.35, rx * 0.2, ry * 0.35, rx * 0.65, -0.4);
  ctx.stroke();

  ctx.strokeStyle = '#111214';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawGearBurr(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  teeth: number,
  angle: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i += 1) {
    const a = (i / (teeth * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? radius + 3.5 : radius - 2.2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = 'rgba(17, 18, 20, 0.08)';
  ctx.fill();
  ctx.strokeStyle = '#111214';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.38, 0, Math.PI * 2);
  ctx.strokeStyle = '#4a4d52';
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();
}

function drawSteamRibbons(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  count: number,
  clock: number,
  density: number,
  height = 84
) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const spread = count === 1 ? 0 : (i / (count - 1) - 0.5) * 48;
    const sx = cx + spread;
    const phase = clock * (1.45 + i * 0.18) + i * 1.65;
    const alpha = (0.14 + density * 0.16) * (1 - Math.abs(spread) / 72);

    ctx.beginPath();
    ctx.moveTo(sx, baseY);
    for (let step = 1; step <= 14; step += 1) {
      const f = step / 14;
      const sway = Math.sin(phase - f * 3.8) * (5 + f * 12);
      ctx.lineTo(sx + sway, baseY - f * height);
    }
    ctx.strokeStyle = `rgba(17, 18, 20, ${alpha.toFixed(4)})`;
    ctx.lineWidth = 1.8 - (i % 2) * 0.45 + density * 0.7;
    ctx.stroke();
  }
  ctx.restore();
}

function drawFacetedIceCube(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  tintAlpha = 0.1
) {
  const half = size * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = `rgba(247, 246, 242, ${(0.58 - tintAlpha * 0.3).toFixed(3)})`;
  ctx.strokeStyle = 'rgba(17, 18, 20, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-half + 2, -half);
  ctx.lineTo(half, -half + 2);
  ctx.lineTo(half - 2, half);
  ctx.lineTo(-half, half - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Internal crystalline facet reflection
  ctx.strokeStyle = 'rgba(17, 18, 20, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-half + 4, -half + 5);
  ctx.lineTo(half * 0.35, -half + 5);
  ctx.lineTo(half * 0.35, half * 0.35);
  ctx.moveTo(-half + 5, half * 0.45);
  ctx.lineTo(0, 0);
  ctx.stroke();

  ctx.restore();
}

function drawBackgroundWash(
  ctx: CanvasRenderingContext2D,
  rgb: [number, number, number],
  clock: number,
  stageIndex: number
) {
  const [r, g, b] = rgb;
  const cx = SCENE_W * 0.5 + Math.sin(clock * 0.35 + stageIndex) * 14;
  const cy = SCENE_H * 0.52 + Math.cos(clock * 0.28 + stageIndex) * 8;
  const rad = 185;
  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, rad);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.13)`);
  grad.addColorStop(0.58, `rgba(${r}, ${g}, ${b}, 0.06)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fill();

  // Dry-brush horizon grounding stroke
  ctx.strokeStyle = 'rgba(17, 18, 20, 0.24)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(92, 276);
  ctx.quadraticCurveTo(280, 278, 468, 275);
  ctx.stroke();
}

function drawRosettaArt(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  progress: number
) {
  const p = clamp01(progress);
  if (p <= 0.04) return;

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle concentric latte microfoam halo
  const haloP = clamp01(p / 0.25);
  ctx.strokeStyle = `rgba(247, 246, 242, ${(haloP * 0.34).toFixed(3)})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.72 * haloP, ry * 0.68 * haloP, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 6 pairs of negative-space paper-white rosetta leaf petals fanning outward
  const leafReveal = clamp01((p - 0.14) / 0.68);
  const totalPairs = 6;
  for (let i = 0; i < totalPairs; i += 1) {
    const startThreshold = i / totalPairs;
    const localP = clamp01((leafReveal - startThreshold * 0.72) / 0.36);
    if (localP <= 0.01) continue;

    const eased = easeOutCubic(localP);
    const frac = i / (totalPairs - 1);
    const yPos = lerp(ry * 0.44, -ry * 0.26, frac);
    const spanX = lerp(rx * 0.56, rx * 0.24, frac) * eased;
    const thickness = lerp(8.5, 5.2, frac) * eased;

    for (const side of [-1, 1]) {
      ctx.fillStyle = '#f7f6f2';
      ctx.beginPath();
      ctx.moveTo(0, yPos + 1.5);
      ctx.bezierCurveTo(
        side * spanX * 0.38,
        yPos - thickness * 1.15,
        side * spanX * 0.88,
        yPos - thickness * 0.6,
        side * spanX,
        yPos + thickness * 0.38
      );
      ctx.bezierCurveTo(
        side * spanX * 0.76,
        yPos + thickness * 1.05,
        side * spanX * 0.32,
        yPos + thickness * 0.62,
        0,
        yPos + 2.5
      );
      ctx.closePath();
      ctx.fill();

      // Delicate dark espresso crease inside petal
      ctx.strokeStyle = 'rgba(17, 18, 20, 0.28)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(side * 3, yPos + 1);
      ctx.quadraticCurveTo(
        side * spanX * 0.5,
        yPos - thickness * 0.15,
        side * spanX * 0.82,
        yPos + thickness * 0.24
      );
      ctx.stroke();
    }
  }

  // Top tulip heart crown + final bisecting pull-through stem stroke
  const crownP = clamp01((p - 0.72) / 0.28);
  if (crownP > 0.01) {
    const ce = easeOutCubic(crownP);
    ctx.fillStyle = '#f7f6f2';
    ctx.beginPath();
    ctx.moveTo(0, -ry * 0.32);
    ctx.bezierCurveTo(
      -rx * 0.24 * ce,
      -ry * 0.62 * ce,
      -rx * 0.36 * ce,
      -ry * 0.22,
      0,
      -ry * 0.14
    );
    ctx.bezierCurveTo(
      rx * 0.36 * ce,
      -ry * 0.22,
      rx * 0.24 * ce,
      -ry * 0.62 * ce,
      0,
      -ry * 0.32
    );
    ctx.fill();

    // Crisp pull-through stem slicing gently down center
    ctx.strokeStyle = '#f7f6f2';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -ry * 0.44);
    ctx.lineTo(0, lerp(-ry * 0.44, ry * 0.48, ce));
    ctx.stroke();
  }

  ctx.restore();
}

function drawStageGrind(
  ctx: CanvasRenderingContext2D,
  coffeeType: CoffeeTypeId,
  stageProgress: number,
  clock: number,
  roastRgb: [number, number, number],
  smokeDensity: number,
  grains: FallingGrain[],
  burrAngle: number
) {
  const [rr, rg, rb] = roastRgb;

  // Hopper funnel above burrs
  ctx.save();
  ctx.strokeStyle = '#111214';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(228, 34);
  ctx.lineTo(332, 34);
  ctx.lineTo(304, 96);
  ctx.lineTo(256, 96);
  ctx.closePath();
  ctx.fillStyle = 'rgba(247, 246, 242, 0.52)';
  ctx.fill();
  ctx.stroke();

  // Whole roasted beans cascading down the hopper
  for (let i = 0; i < 6; i += 1) {
    const cycle = (clock * 0.95 + i * 0.18) % 1;
    const bx = 280 + Math.sin(i * 2.4 + clock * 1.5) * (24 * (1 - cycle * 0.65));
    const by = lerp(42, 102, cycle);
    const scaleDown = cycle > 0.82 ? 1 - (cycle - 0.82) / 0.18 : 1;
    if (scaleDown > 0.1) {
      drawBeanIcon(
        ctx,
        bx,
        by,
        8.5 * scaleDown,
        5.8 * scaleDown,
        clock * 2.2 + i,
        roastRgb
      );
    }
  }

  // Burr grinder housing & meshing counter-rotating steel burrs
  ctx.strokeStyle = '#111214';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(240, 96);
  ctx.lineTo(320, 96);
  ctx.lineTo(312, 144);
  ctx.lineTo(292, 152);
  ctx.lineTo(268, 152);
  ctx.lineTo(248, 144);
  ctx.closePath();
  ctx.fillStyle = 'rgba(238, 237, 231, 0.85)';
  ctx.fill();
  ctx.stroke();

  drawGearBurr(ctx, 265, 121, 14, 9, burrAngle);
  drawGearBurr(ctx, 295, 121, 14, 9, -burrAngle + 0.35);

  // Falling method-accurate ink grounds (plus static fallback grains on frame 0 / reduced motion)
  ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
  if (grains.length === 0) {
    const isCoarse = coffeeType === 'colddrip';
    const isFine = coffeeType === 'espresso' || coffeeType === 'flatwhite';
    const fallbackSize = isCoarse ? 4.2 : isFine ? 1.5 : 2.5;
    for (let i = 0; i < 8; i += 1) {
      const gx = 280 + Math.sin(i * 2.1) * 11;
      const gy = 158 + i * 10;
      ctx.beginPath();
      ctx.arc(gx, gy, fallbackSize, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 0; i < grains.length; i += 1) {
    const g = grains[i];
    if (g.sides >= 4) {
      // Coarse angular flakes for cold drip
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      ctx.beginPath();
      ctx.moveTo(-g.size, -g.size * 0.55);
      ctx.lineTo(g.size * 0.8, -g.size * 0.85);
      ctx.lineTo(g.size, g.size * 0.65);
      ctx.lineTo(-g.size * 0.6, g.size * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fine powder cloud for espresso & flat white
  if (coffeeType === 'espresso' || coffeeType === 'flatwhite') {
    const cloudGrad = ctx.createRadialGradient(280, 214, 6, 280, 214, 48);
    cloudGrad.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, 0.16)`);
    cloudGrad.addColorStop(1, `rgba(${rr}, ${rg}, ${rb}, 0)`);
    ctx.fillStyle = cloudGrad;
    ctx.beginPath();
    ctx.arc(280, 214, 48, 0, Math.PI * 2);
    ctx.fill();
  }

  // Accumulating grounds mound + method-specific catch vessel
  const pileH = 6 + easeOutCubic(stageProgress) * 34;

  if (coffeeType === 'pourover') {
    // Paper-lined V60 cone catching medium-fine grounds
    ctx.beginPath();
    ctx.moveTo(234, 248);
    ctx.quadraticCurveTo(280, 248 - pileH * 1.15, 326, 248);
    ctx.lineTo(294, 272);
    ctx.lineTo(266, 272);
    ctx.closePath();
    ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.fill();

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(214, 198);
    ctx.lineTo(346, 198);
    ctx.lineTo(296, 272);
    ctx.lineTo(264, 272);
    ctx.closePath();
    ctx.stroke();

    // Ribbed interior lines
    ctx.strokeStyle = 'rgba(17, 18, 20, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(238, 200);
    ctx.lineTo(272, 268);
    ctx.moveTo(322, 200);
    ctx.lineTo(288, 268);
    ctx.stroke();
  } else if (coffeeType === 'colddrip') {
    // Tall Kyoto cylindrical glass grounds chamber
    ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.beginPath();
    ctx.moveTo(246, 268);
    ctx.lineTo(246, 268 - pileH);
    ctx.quadraticCurveTo(280, 268 - pileH - 8, 314, 268 - pileH);
    ctx.lineTo(314, 268);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(242, 196);
    ctx.lineTo(318, 196);
    ctx.lineTo(314, 272);
    ctx.lineTo(246, 272);
    ctx.closePath();
    ctx.stroke();
  } else {
    // Steel portafilter basket + handle for espresso & flatwhite
    ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.beginPath();
    ctx.moveTo(234, 232);
    ctx.quadraticCurveTo(280, 232 - pileH * 1.08, 326, 232);
    ctx.lineTo(320, 268);
    ctx.lineTo(240, 268);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(226, 220);
    ctx.lineTo(334, 220);
    ctx.lineTo(322, 270);
    ctx.quadraticCurveTo(280, 278, 238, 270);
    ctx.closePath();
    ctx.stroke();

    // Portafilter handle extending left
    ctx.beginPath();
    ctx.moveTo(228, 232);
    ctx.lineTo(148, 226);
    ctx.quadraticCurveTo(138, 232, 148, 240);
    ctx.lineTo(230, 244);
    ctx.stroke();
  }

  // Subtle dry-ground aroma wisps
  drawSteamRibbons(ctx, 280, 198, 2, clock, smokeDensity * 0.45, 42);
  ctx.restore();
}

function drawStagePreinfuse(
  ctx: CanvasRenderingContext2D,
  coffeeType: CoffeeTypeId,
  stageProgress: number,
  clock: number,
  roastRgb: [number, number, number],
  smokeDensity: number,
  vapors: VaporPuff[]
) {
  const [rr, rg, rb] = roastRgb;
  ctx.save();

  if (coffeeType === 'pourover') {
    const pourEase = easeInOutCubic(clamp01(stageProgress / 0.22));
    const spiralAngle = clock * 3.4;
    const spiralX = 294 + Math.cos(spiralAngle) * 16 * pourEase;
    const spiralY = 148 + Math.sin(spiralAngle) * 4;

    // Gooseneck kettle gliding and tipping on upper left
    ctx.save();
    ctx.translate(164, 96);
    ctx.rotate(lerp(-0.08, 0.24, pourEase));
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.fillStyle = 'rgba(247, 246, 242, 0.78)';
    ctx.beginPath();
    ctx.moveTo(-46, -24);
    ctx.lineTo(14, -28);
    ctx.lineTo(22, 28);
    ctx.lineTo(-42, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Lid & handle
    ctx.beginPath();
    ctx.moveTo(-42, -24);
    ctx.quadraticCurveTo(-16, -38, 12, -28);
    ctx.moveTo(-45, -16);
    ctx.bezierCurveTo(-72, -16, -72, 22, -43, 24);
    ctx.stroke();

    // Gooseneck S-spout
    ctx.beginPath();
    ctx.moveTo(19, 18);
    ctx.bezierCurveTo(48, 18, 56, -20, 88, -24);
    ctx.quadraticCurveTo(96, -24, 100, -16);
    ctx.stroke();
    ctx.restore();

    // Spiral pouring water ribbon
    if (pourEase > 0.1) {
      ctx.strokeStyle = 'rgba(17, 18, 20, 0.56)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(260, 102);
      ctx.quadraticCurveTo(278, 118, spiralX, spiralY);
      ctx.stroke();
    }

    // Swelling blooming coffee bed inside V60
    const swell = easeOutCubic(stageProgress) * 16;
    ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.beginPath();
    ctx.moveTo(246, 160);
    ctx.quadraticCurveTo(294, 146 - swell, 342, 160);
    ctx.lineTo(310, 198);
    ctx.lineTo(278, 198);
    ctx.closePath();
    ctx.fill();

    // Expanding carbon-dioxide bloom rings across bed surface
    for (let i = 0; i < 3; i += 1) {
      const rp = (clock * 0.72 + i * 0.33) % 1;
      ctx.strokeStyle = `rgba(247, 246, 242, ${(1 - rp) * 0.65})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(294, 152 - swell * 0.45, 8 + rp * 34, 3 + rp * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Ribbed glass V60 cone & server beneath
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(234, 136);
    ctx.lineTo(354, 136);
    ctx.lineTo(310, 200);
    ctx.lineTo(278, 200);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(244, 202);
    ctx.lineTo(344, 202);
    ctx.moveTo(254, 202);
    ctx.lineTo(238, 266);
    ctx.quadraticCurveTo(240, 274, 294, 274);
    ctx.quadraticCurveTo(348, 274, 350, 266);
    ctx.lineTo(334, 202);
    ctx.stroke();

    // Rising bloom steam ribbons
    drawSteamRibbons(ctx, 294, 128, 3, clock, 0.35 + smokeDensity * 0.6, 68);
  } else if (coffeeType === 'espresso') {
    // Left half: Tamper pressing flush + portafilter locking into group head
    const tampP = easeInOutCubic(clamp01(stageProgress / 0.44));
    const lockP = easeInOutCubic(clamp01((stageProgress - 0.46) / 0.32));

    // Heavy group head above
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.fillStyle = 'rgba(238, 237, 231, 0.9)';
    ctx.beginPath();
    ctx.rect(164, 56, 112, 34);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(152, 56);
    ctx.lineTo(288, 56);
    ctx.stroke();

    // Portafilter basket lifting up to lock after tamp
    const pfY = lerp(192, 92, lockP);
    const moundCompression = lerp(16, 2, tampP);

    ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.beginPath();
    ctx.moveTo(178, pfY + 12);
    ctx.quadraticCurveTo(220, pfY + 12 - moundCompression, 262, pfY + 12);
    ctx.lineTo(256, pfY + 42);
    ctx.lineTo(184, pfY + 42);
    ctx.closePath();
    ctx.fill();

    // Portafilter body & swinging bayonet handle
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(172, pfY + 4);
    ctx.lineTo(268, pfY + 4);
    ctx.lineTo(258, pfY + 44);
    ctx.quadraticCurveTo(220, pfY + 52, 182, pfY + 44);
    ctx.closePath();
    ctx.stroke();

    const handleEndX = lerp(102, 148, lockP);
    const handleEndY = pfY + lerp(16, 22, lockP);
    ctx.beginPath();
    ctx.moveTo(174, pfY + 16);
    ctx.lineTo(handleEndX, handleEndY);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Descending calligraphic tamper (fades out once locked)
    if (lockP < 0.2) {
      const tamperAlpha = 1 - lockP / 0.2;
      const tamperY = lerp(118, pfY + 8, tampP);
      ctx.save();
      ctx.globalAlpha = tamperAlpha;
      ctx.strokeStyle = '#111214';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(247, 246, 242, 0.9)';
      ctx.beginPath();
      ctx.rect(182, tamperY - 8, 76, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(212, tamperY - 8);
      ctx.bezierCurveTo(206, tamperY - 26, 202, tamperY - 46, 220, tamperY - 50);
      ctx.bezierCurveTo(238, tamperY - 46, 234, tamperY - 26, 228, tamperY - 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Crisp horizontal ink shockwave at flush tamp impact
    if (stageProgress > 0.34 && stageProgress < 0.62) {
      const sp = (stageProgress - 0.34) / 0.28;
      ctx.strokeStyle = `rgba(17, 18, 20, ${(1 - sp) * 0.58})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(220, pfY + 8, 42 + sp * 46, 6 + sp * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Lock snap ring around group collar
    if (stageProgress > 0.72) {
      const lp = clamp01((stageProgress - 0.72) / 0.24);
      ctx.strokeStyle = `rgba(200, 55, 45, ${(1 - lp) * 0.65})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(220, 92, 56 + lp * 28, 12 + lp * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Right side: Analog hand-inked pressure gauge sweeping to 9.0 bar with vermilion needle
    const gx = 414;
    const gy = 166;
    const gr = 56;

    ctx.fillStyle = 'rgba(247, 246, 242, 0.9)';
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner dial ticks (0 to 12 bar arc)
    for (let t = 0; t <= 12; t += 1) {
      const a = lerp(Math.PI * 0.78, Math.PI * 2.22, t / 12);
      const isMajor = t % 3 === 0;
      const isNineBar = t === 9;
      ctx.strokeStyle = isNineBar ? '#c8372d' : '#111214';
      ctx.lineWidth = isNineBar ? 2.4 : isMajor ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * (gr - (isMajor ? 13 : 8)), gy + Math.sin(a) * (gr - (isMajor ? 13 : 8)));
      ctx.lineTo(gx + Math.cos(a) * (gr - 3), gy + Math.sin(a) * (gr - 3));
      ctx.stroke();
    }

    // Vermilion 9-bar target arc highlight
    ctx.strokeStyle = 'rgba(200, 55, 45, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(gx, gy, gr - 16, lerp(Math.PI * 0.78, Math.PI * 2.22, 8 / 12), lerp(Math.PI * 0.78, Math.PI * 2.22, 10 / 12));
    ctx.stroke();

    // Sweeping vermilion needle with live 9-bar micro-tremor
    const pressureFrac = easeOutCubic(clamp01((stageProgress - 0.35) / 0.55));
    const tremor = pressureFrac > 0.9 ? Math.sin(clock * 28) * 0.025 : 0;
    const needleAngle = lerp(Math.PI * 0.78, lerp(Math.PI * 0.78, Math.PI * 2.22, 9 / 12), pressureFrac) + tremor;
    ctx.strokeStyle = '#c8372d';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx - Math.cos(needleAngle) * 10, gy - Math.sin(needleAngle) * 10);
    ctx.lineTo(gx + Math.cos(needleAngle) * (gr - 14), gy + Math.sin(needleAngle) * (gr - 14));
    ctx.stroke();

    ctx.fillStyle = '#111214';
    ctx.beginPath();
    ctx.arc(gx, gy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (coffeeType === 'flatwhite') {
    // Left side: Espresso base pulling into stoneware tulip cup
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(148, 86);
    ctx.lineTo(220, 86);
    ctx.lineTo(212, 114);
    ctx.lineTo(156, 114);
    ctx.closePath();
    ctx.stroke();

    // Twin ristretto threads
    ctx.strokeStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(174, 118);
    ctx.lineTo(176, 196);
    ctx.moveTo(194, 118);
    ctx.lineTo(192, 196);
    ctx.stroke();

    // Tulip cup filling with dark espresso base
    const shotLevel = lerp(246, 214, easeOutCubic(stageProgress));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(132, 190);
    ctx.bezierCurveTo(132, 238, 152, 258, 184, 258);
    ctx.bezierCurveTo(216, 258, 236, 238, 236, 190);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.fillRect(126, shotLevel, 116, 266 - shotLevel);
    ctx.restore();

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(132, 190);
    ctx.bezierCurveTo(132, 238, 152, 258, 184, 258);
    ctx.bezierCurveTo(216, 258, 236, 238, 236, 190);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(184, 190, 52, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Right side: Milk pitcher steaming under angled steam wand with misty sumi vapor clouds
    for (let i = 0; i < vapors.length; i += 1) {
      const v = vapors[i];
      const vp = v.age / v.maxAge;
      const alpha = Math.sin(vp * Math.PI) * 0.16;
      const rad = v.radius * (0.7 + vp * 1.45);
      const grad = ctx.createRadialGradient(v.x, v.y, 2, v.x, v.y, rad);
      grad.addColorStop(0, `rgba(17, 18, 20, ${alpha.toFixed(4)})`);
      grad.addColorStop(1, 'rgba(17, 18, 20, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(v.x, v.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Diagonal steam wand
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(432, 72);
    ctx.lineTo(372, 178);
    ctx.stroke();

    // Tilted stainless milk pitcher
    ctx.save();
    ctx.translate(382, 210);
    ctx.rotate(-0.14 + Math.sin(clock * 4) * 0.02);
    ctx.fillStyle = 'rgba(247, 246, 242, 0.85)';
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-38, -42);
    ctx.lineTo(34, -42);
    ctx.lineTo(42, 44);
    ctx.lineTo(-42, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pitcher handle
    ctx.beginPath();
    ctx.moveTo(36, -28);
    ctx.bezierCurveTo(64, -24, 62, 26, 40, 28);
    ctx.stroke();

    // Swirling glossy milk vortex inside rim
    ctx.strokeStyle = 'rgba(17, 18, 20, 0.35)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(-2, -38, 30, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-2, -38, 12, clock * 6, clock * 6 + Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  } else {
    // Cold Drip: Ice chamber filling with faceted ice cubes, cold condensation gleams, swelling first drop
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2;
    // Architectural tower vertical rods
    ctx.beginPath();
    ctx.moveTo(192, 34);
    ctx.lineTo(192, 274);
    ctx.moveTo(368, 34);
    ctx.lineTo(368, 274);
    ctx.stroke();

    // Upper glass ice chamber tapering into narrow nozzle
    ctx.fillStyle = 'rgba(247, 246, 242, 0.56)';
    ctx.beginPath();
    ctx.moveTo(224, 48);
    ctx.lineTo(336, 48);
    ctx.lineTo(330, 174);
    ctx.quadraticCurveTo(324, 202, 280, 214);
    ctx.quadraticCurveTo(236, 202, 230, 174);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ice cubes tumbling gently into chamber
    const cubeSpecs: [number, number, number, number, number][] = [
      [258, 166, 30, -0.18, 0.0],
      [302, 168, 32, 0.22, 0.1],
      [280, 138, 31, -0.09, 0.2],
      [252, 114, 28, 0.26, 0.3],
      [304, 116, 29, -0.24, 0.38],
    ];
    for (let i = 0; i < cubeSpecs.length; i += 1) {
      const [tx, ty, sz, ang, delay] = cubeSpecs[i];
      const cp = easeOutCubic(clamp01((stageProgress - delay) / 0.26));
      if (cp <= 0) continue;
      const cy = lerp(40, ty, cp);
      drawFacetedIceCube(ctx, tx, cy, sz, ang + (1 - cp) * 0.5);
    }

    // Crisp condensation gleam droplets along cold glass exterior
    const gleamAlpha = easeOutCubic(clamp01((stageProgress - 0.3) / 0.45));
    if (gleamAlpha > 0.02) {
      const gleamPts: [number, number, number][] = [
        [232, 108, 2.2],
        [236, 146, 2.8],
        [326, 122, 2.5],
        [322, 164, 2.1],
        [244, 184, 1.9],
      ];
      ctx.fillStyle = `rgba(17, 18, 20, ${(gleamAlpha * 0.38).toFixed(3)})`;
      for (let i = 0; i < gleamPts.length; i += 1) {
        const [gx, gy, gr] = gleamPts[i];
        ctx.beginPath();
        ctx.arc(gx, gy + Math.sin(clock * 1.4 + i) * 1.2, gr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Needle valve collar
    ctx.strokeStyle = '#c8372d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(268, 214);
    ctx.lineTo(292, 214);
    ctx.stroke();

    // First glossy dark drop swelling slowly on the tapered glass tip
    const dropSwell = easeInOutCubic(clamp01((stageProgress - 0.48) / 0.52));
    if (dropSwell > 0.02) {
      const drx = 2.2 + dropSwell * 4.4;
      const dry = 3.2 + dropSwell * 7.6;
      const dy = 218 + dropSwell * 9;
      ctx.fillStyle = '#111214';
      ctx.beginPath();
      ctx.moveTo(280, 214);
      ctx.bezierCurveTo(280 + drx, dy - dry * 0.1, 280 + drx, dy + dry * 0.85, 280, dy + dry);
      ctx.bezierCurveTo(280 - drx, dy + dry * 0.85, 280 - drx, dy - dry * 0.1, 280, 214);
      ctx.closePath();
      ctx.fill();

      // Specular gleam highlight inside drop
      ctx.fillStyle = 'rgba(247, 246, 242, 0.78)';
      ctx.beginPath();
      ctx.arc(280 - drx * 0.34, dy + dry * 0.28, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawStageExtract(
  ctx: CanvasRenderingContext2D,
  coffeeType: CoffeeTypeId,
  stageProgress: number,
  clock: number,
  roastRgb: [number, number, number],
  beanRgb: [number, number, number],
  smokeDensity: number,
  tendrils: InkTendril[]
) {
  const [rr, rg, rb] = roastRgb;
  const [br, bg, bb] = beanRgb;
  ctx.save();

  if (coffeeType === 'pourover') {
    // Gooseneck kettle continuing rhythmic spiral pour
    const spiralX = 290 + Math.cos(clock * 3.8) * 14;
    ctx.save();
    ctx.translate(158, 72);
    ctx.rotate(0.24 + Math.sin(clock * 2.2) * 0.03);
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(247, 246, 242, 0.82)';
    ctx.beginPath();
    ctx.moveTo(-42, -22);
    ctx.lineTo(14, -26);
    ctx.lineTo(20, 24);
    ctx.lineTo(-38, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(18, 14);
    ctx.bezierCurveTo(46, 14, 52, -18, 84, -22);
    ctx.quadraticCurveTo(92, -22, 95, -14);
    ctx.stroke();
    ctx.restore();

    // Pour ribbon into V60
    ctx.strokeStyle = 'rgba(17, 18, 20, 0.56)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(250, 78);
    ctx.quadraticCurveTo(270, 94, spiralX, 118);
    ctx.stroke();

    // Ribbed glass V60 cone
    ctx.fillStyle = `rgba(${rr}, ${rg}, ${rb}, 0.84)`;
    ctx.beginPath();
    ctx.moveTo(252, 120);
    ctx.lineTo(328, 120);
    ctx.lineTo(302, 162);
    ctx.lineTo(278, 162);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(234, 102);
    ctx.lineTo(346, 102);
    ctx.lineTo(302, 164);
    ctx.lineTo(278, 164);
    ctx.closePath();
    ctx.stroke();

    // Rising coffee level inside ribbed glass server with animated dual-frequency sine meniscus waves
    const fillTopY = lerp(266, 204, easeOutCubic(stageProgress));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(248, 166);
    ctx.lineTo(224, 264);
    ctx.quadraticCurveTo(226, 274, 290, 274);
    ctx.quadraticCurveTo(354, 274, 356, 264);
    ctx.lineTo(332, 166);
    ctx.closePath();
    ctx.clip();

    const liqGrad = ctx.createLinearGradient(0, fillTopY, 0, 274);
    liqGrad.addColorStop(
      0,
      `rgba(${Math.round(lerp(rr, br, 0.25))}, ${Math.round(lerp(rg, bg, 0.25))}, ${Math.round(lerp(rb, bb, 0.25))}, 0.86)`
    );
    liqGrad.addColorStop(1, `rgba(${rr}, ${rg}, ${rb}, 0.96)`);

    ctx.beginPath();
    ctx.moveTo(216, fillTopY);
    for (let x = 216; x <= 364; x += 4) {
      const wave =
        Math.sin((x - 216) * 0.085 + clock * 4.4) * 2.4 +
        Math.cos((x - 216) * 0.17 - clock * 6.2) * 1.1;
      ctx.lineTo(x, fillTopY + wave);
    }
    ctx.lineTo(364, 280);
    ctx.lineTo(216, 280);
    ctx.closePath();
    ctx.fillStyle = liqGrad;
    ctx.fill();

    // Paper-white light highlight along meniscus ridge
    ctx.strokeStyle = 'rgba(247, 246, 242, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = 228; x <= 352; x += 4) {
      const wave =
        Math.sin((x - 216) * 0.085 + clock * 4.4) * 2.4 +
        Math.cos((x - 216) * 0.17 - clock * 6.2) * 1.1;
      if (x === 228) ctx.moveTo(x, fillTopY + wave);
      else ctx.lineTo(x, fillTopY + wave);
    }
    ctx.stroke();
    ctx.restore();

    // Steady falling glossy dark droplets from V60 tip to meniscus
    for (let d = 0; d < 2; d += 1) {
      const dp = (clock * 1.65 + d * 0.5) % 1;
      const dy = lerp(168, fillTopY, dp * dp);
      ctx.fillStyle = '#111214';
      ctx.beginPath();
      ctx.ellipse(290, dy, 2.8, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();

      if (dp > 0.84) {
        const rp = (dp - 0.84) / 0.16;
        ctx.strokeStyle = `rgba(247, 246, 242, ${(1 - rp) * 0.72})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(290, fillTopY, 5 + rp * 24, 2 + rp * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Server glass outline & handle
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(238, 166);
    ctx.lineTo(342, 166);
    ctx.moveTo(248, 166);
    ctx.lineTo(224, 264);
    ctx.quadraticCurveTo(226, 274, 290, 274);
    ctx.quadraticCurveTo(354, 274, 356, 264);
    ctx.lineTo(332, 166);
    ctx.moveTo(338, 182);
    ctx.bezierCurveTo(378, 186, 378, 248, 352, 252);
    ctx.stroke();

    drawSteamRibbons(ctx, 290, 96, 3, clock, 0.35 + smokeDensity * 0.55, 58);
  } else if (coffeeType === 'espresso') {
    // Locked twin-spout portafilter overhead
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.fillStyle = 'rgba(238, 237, 231, 0.9)';
    ctx.beginPath();
    ctx.rect(224, 42, 112, 28);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(232, 70);
    ctx.lineTo(328, 70);
    ctx.lineTo(320, 108);
    ctx.quadraticCurveTo(280, 116, 240, 108);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Portafilter handle
    ctx.beginPath();
    ctx.moveTo(234, 84);
    ctx.lineTo(132, 78);
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Twin curved spouts
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(272, 112);
    ctx.quadraticCurveTo(270, 126, 258, 128);
    ctx.moveTo(288, 112);
    ctx.quadraticCurveTo(290, 126, 302, 128);
    ctx.stroke();

    // Heated demitasse filling with swirling espresso + layered crema crown
    const fillY = lerp(258, 198, easeOutCubic(stageProgress));
    const cremaH = 6 + stageProgress * 12;

    // Twin viscous tiger-striped streams pouring steadily into demitasse
    const sway = Math.sin(clock * 11) * 1.2;
    for (const sx of [258, 302]) {
      const targetX = sx === 258 ? 264 : 296;
      ctx.strokeStyle = `rgb(${rr}, ${rg}, ${rb})`;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, 128);
      ctx.quadraticCurveTo(sx + sway, 164, targetX, fillY + 4);
      ctx.stroke();

      // Tiger-stripe warm highlight core flowing downward
      ctx.strokeStyle = `rgba(${Math.round(lerp(rr, 178, 0.45))}, ${Math.round(lerp(rg, 122, 0.45))}, ${Math.round(lerp(rb, 74, 0.45))}, 0.72)`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -clock * 46;
      ctx.beginPath();
      ctx.moveTo(sx, 128);
      ctx.quadraticCurveTo(sx + sway, 164, targetX, fillY + 4);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Demitasse body clipped liquid + crema crown
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(220, 186);
    ctx.lineTo(340, 186);
    ctx.lineTo(328, 254);
    ctx.quadraticCurveTo(280, 268, 232, 254);
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.fillRect(216, fillY + cremaH * 0.5, 130, 270 - fillY);

    // Rich hazelnut-ink crema layer
    const cremaGrad = ctx.createLinearGradient(0, fillY, 0, fillY + cremaH);
    cremaGrad.addColorStop(
      0,
      `rgb(${Math.round(lerp(rr, 168, 0.42))}, ${Math.round(lerp(rg, 116, 0.42))}, ${Math.round(lerp(rb, 74, 0.42))})`
    );
    cremaGrad.addColorStop(1, `rgb(${rr}, ${rg}, ${rb})`);
    ctx.fillStyle = cremaGrad;
    ctx.fillRect(216, fillY, 130, cremaH);
    ctx.restore();

    // Demitasse outline, swirling crema ellipse, handle & saucer
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(220, 186);
    ctx.lineTo(340, 186);
    ctx.lineTo(328, 254);
    ctx.quadraticCurveTo(280, 268, 232, 254);
    ctx.closePath();
    ctx.stroke();

    // Swirling surface crema arc
    ctx.strokeStyle = 'rgba(247, 246, 242, 0.46)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(280, fillY + 2, 46, 5.5, 0, clock * 1.4, clock * 1.4 + Math.PI * 1.3);
    ctx.stroke();

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(337, 200);
    ctx.bezierCurveTo(372, 202, 370, 240, 331, 240);
    ctx.moveTo(188, 264);
    ctx.quadraticCurveTo(280, 278, 372, 264);
    ctx.stroke();

    drawSteamRibbons(ctx, 280, 178, 2, clock, 0.3 + smokeDensity * 0.5, 52);
  } else if (coffeeType === 'flatwhite') {
    // Wide stoneware tulip cup viewed at 3/4 top angle with dark espresso ink canvas
    const cupCx = 256;
    const cupCy = 186;
    const rimRx = 96;
    const rimRy = 64;

    // Cup outer ceramic rim & handle
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cupCx - rimRx, cupCy);
    ctx.bezierCurveTo(cupCx - rimRx - 34, cupCy - 8, cupCx - rimRx - 34, cupCy + 34, cupCx - rimRx + 4, cupCy + 24);
    ctx.stroke();

    ctx.fillStyle = '#f7f6f2';
    ctx.beginPath();
    ctx.ellipse(cupCx, cupCy + 8, rimRx + 7, rimRy + 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rich dark espresso canvas inside cup
    const espressoGrad = ctx.createRadialGradient(cupCx, cupCy, 14, cupCx, cupCy, rimRx);
    espressoGrad.addColorStop(
      0,
      `rgb(${Math.round(lerp(rr, 98, 0.22))}, ${Math.round(lerp(rg, 66, 0.22))}, ${Math.round(lerp(rb, 44, 0.22))})`
    );
    espressoGrad.addColorStop(1, `rgb(${rr}, ${rg}, ${rb})`);
    ctx.fillStyle = espressoGrad;
    ctx.beginPath();
    ctx.ellipse(cupCx, cupCy, rimRx - 4, rimRy - 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Live blooming negative-space paper-white rosetta artwork
    drawRosettaArt(ctx, cupCx, cupCy, rimRx - 10, rimRy - 8, stageProgress);

    // Tilting steamed milk pitcher oscillating dynamically as it pours
    const wiggle = stageProgress < 0.78 ? Math.sin(clock * 7.5) * 9 : 0;
    const pullBack = easeInOutCubic(stageProgress);
    const spoutX = lerp(cupCx + 42, cupCx + 8, pullBack) + wiggle * 0.4;
    const spoutY = lerp(cupCy + 16, cupCy - 26, pullBack);
    const pitcherX = lerp(398, 376, pullBack);
    const pitcherY = lerp(96, 78, pullBack);

    // Continuous paper-white pouring milk ribbon from pitcher to rosetta surface
    ctx.save();
    ctx.strokeStyle = '#f7f6f2';
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pitcherX - 38, pitcherY + 26);
    ctx.quadraticCurveTo(pitcherX - 58, lerp(pitcherY + 48, spoutY, 0.55), spoutX, spoutY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(17, 18, 20, 0.38)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Milk pitcher silhouette
    ctx.save();
    ctx.translate(pitcherX, pitcherY);
    ctx.rotate(-0.56 - pullBack * 0.14);
    ctx.fillStyle = 'rgba(247, 246, 242, 0.92)';
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(14, -36);
    ctx.lineTo(54, 18);
    ctx.lineTo(-4, 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(38, -4);
    ctx.bezierCurveTo(64, 6, 56, 40, 24, 36);
    ctx.stroke();
    ctx.restore();
  } else {
    // Kyoto Cold Drip: Slow dark ink beads triggering real 2D Canvas swirling sumi-e ink diffusion tendrils!
    const carafeLeft = 212;
    const carafeRight = 348;
    const waterTopY = 148;
    const carafeBottomY = 270;

    // Narrow upper glass drip tip
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(260, 32);
    ctx.lineTo(275, 62);
    ctx.lineTo(285, 62);
    ctx.lineTo(300, 32);
    ctx.stroke();

    // Lower cold glass carafe clipped water & swirling ink diffusion tendrils
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(carafeLeft, 118);
    ctx.lineTo(carafeRight, 118);
    ctx.lineTo(carafeRight + 8, carafeBottomY);
    ctx.quadraticCurveTo(280, carafeBottomY + 8, carafeLeft - 8, carafeBottomY);
    ctx.closePath();
    ctx.clip();

    // Progressive rich chilled cold brew deepening across stage
    const brewDepthAlpha = lerp(0.06, 0.84, easeInOutCubic(stageProgress));
    const waterGrad = ctx.createLinearGradient(0, waterTopY, 0, carafeBottomY);
    waterGrad.addColorStop(
      0,
      `rgba(${Math.round(lerp(rr, br, 0.35))}, ${Math.round(lerp(rg, bg, 0.35))}, ${Math.round(lerp(rb, bb, 0.35))}, ${(brewDepthAlpha * 0.72).toFixed(4)})`
    );
    waterGrad.addColorStop(
      1,
      `rgba(${rr}, ${rg}, ${rb}, ${brewDepthAlpha.toFixed(4)})`
    );
    ctx.fillStyle = waterGrad;
    ctx.fillRect(carafeLeft - 12, waterTopY, carafeRight - carafeLeft + 24, carafeBottomY - waterTopY + 12);

    // Real 2D Canvas swirling sumi-e ink diffusion tendrils blooming downward around the ice
    if (tendrils.length === 0 && stageProgress > 0.1) {
      ctx.strokeStyle = 'rgba(17, 18, 20, 0.36)';
      ctx.lineCap = 'round';
      for (let b = -2; b <= 2; b += 1) {
        ctx.lineWidth = 3.2 - Math.abs(b) * 0.4;
        ctx.beginPath();
        ctx.moveTo(280 + b * 4, 150);
        ctx.bezierCurveTo(
          280 + b * 18,
          178,
          280 - b * 10,
          208,
          280 + b * 24,
          246
        );
        ctx.stroke();
      }
    }
    for (let i = 0; i < tendrils.length; i += 1) {
      const td = tendrils[i];
      if (td.points.length < 2) continue;
      const p = td.age / td.maxAge;
      const alpha = Math.sin(clamp01(p) * Math.PI) * 0.62;

      ctx.strokeStyle = `rgba(17, 18, 20, ${alpha.toFixed(4)})`;
      ctx.lineWidth = td.width * (1 + p * 1.4);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(td.points[0].x, td.points[0].y);
      for (let k = 1; k < td.points.length; k += 1) {
        ctx.lineTo(td.points[k].x, td.points[k].y);
      }
      ctx.stroke();
    }

    // Floating faceted hand-inked ice cubes submerged in the glass
    drawFacetedIceCube(ctx, 250, 186 + Math.sin(clock * 1.2) * 1.5, 34, -0.18, brewDepthAlpha);
    drawFacetedIceCube(ctx, 306, 194 + Math.cos(clock * 1.1) * 1.5, 36, 0.22, brewDepthAlpha);
    drawFacetedIceCube(ctx, 276, 232 + Math.sin(clock * 0.9 + 1) * 1.2, 34, 0.08, brewDepthAlpha);
    drawFacetedIceCube(ctx, 240, 238, 28, -0.25, brewDepthAlpha);

    // Surface ripple rings where droplets strike cold water
    const dropPhase = (clock * 1.18) % 1;
    if (dropPhase > 0.72) {
      const rp = (dropPhase - 0.72) / 0.28;
      ctx.strokeStyle = `rgba(17, 18, 20, ${(1 - rp) * 0.45})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(280, waterTopY + 2, 6 + rp * 38, 2 + rp * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Patient swelling & falling dark ink bead from nozzle to cold water
    const dp = (clock * 1.18) % 1;
    if (dp < 0.48) {
      const s = dp / 0.48;
      ctx.fillStyle = '#111214';
      ctx.beginPath();
      ctx.ellipse(280, 66 + s * 6, 2.2 + s * 2.2, 3.2 + s * 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (dp < 0.78) {
      const fall = (dp - 0.48) / 0.3;
      const dy = lerp(72, waterTopY, fall * fall);
      ctx.fillStyle = '#111214';
      ctx.beginPath();
      ctx.ellipse(280, dy, 3.6, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp outer glass carafe outline
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(carafeLeft, 118);
    ctx.lineTo(carafeRight, 118);
    ctx.lineTo(carafeRight + 8, carafeBottomY);
    ctx.quadraticCurveTo(280, carafeBottomY + 8, carafeLeft - 8, carafeBottomY);
    ctx.closePath();
    ctx.stroke();

    // Water surface meniscus hairline
    ctx.strokeStyle = 'rgba(17, 18, 20, 0.34)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(carafeLeft - 2, waterTopY);
    ctx.quadraticCurveTo(280, waterTopY + 3, carafeRight + 2, waterTopY);
    ctx.stroke();
  }

  ctx.restore();
}

function drawStageFinish(
  ctx: CanvasRenderingContext2D,
  coffeeType: CoffeeTypeId,
  stageProgress: number,
  clock: number,
  roastRgb: [number, number, number],
  smokeDensity: number,
  condensation: CondensationBead[],
  stampRippleAge: number
) {
  const [rr, rg, rb] = roastRgb;
  const enter = easeOutCubic(clamp01(stageProgress / 0.28));

  ctx.save();
  ctx.translate(0, (1 - enter) * 8);

  if (coffeeType === 'pourover') {
    // Finished hero warm ceramic tasting cup + glass server silhouette beside it
    ctx.strokeStyle = 'rgba(17, 18, 20, 0.36)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(156, 152);
    ctx.lineTo(208, 152);
    ctx.lineTo(224, 256);
    ctx.quadraticCurveTo(182, 266, 140, 256);
    ctx.closePath();
    ctx.stroke();

    // Dark brewed reserve in server
    ctx.fillStyle = `rgba(${rr}, ${rg}, ${rb}, 0.72)`;
    ctx.beginPath();
    ctx.moveTo(148, 214);
    ctx.lineTo(216, 214);
    ctx.lineTo(222, 254);
    ctx.quadraticCurveTo(182, 263, 142, 254);
    ctx.closePath();
    ctx.fill();

    // Hero warm ceramic cup foreground
    ctx.fillStyle = '#f7f6f2';
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(246, 174);
    ctx.lineTo(366, 174);
    ctx.lineTo(356, 256);
    ctx.quadraticCurveTo(306, 272, 256, 256);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dark clarified coffee surface
    ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.beginPath();
    ctx.ellipse(306, 174, 58, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Specular paper sheen curve on coffee surface
    ctx.strokeStyle = 'rgba(247, 246, 242, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(306, 174, 40, Math.PI * 1.12, Math.PI * 1.54);
    ctx.stroke();

    // Ceramic handle & saucer line
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(363, 190);
    ctx.bezierCurveTo(398, 192, 396, 238, 359, 238);
    ctx.moveTo(224, 266);
    ctx.quadraticCurveTo(306, 278, 390, 266);
    ctx.stroke();

    drawSteamRibbons(ctx, 306, 156, 4, clock, 0.45 + smokeDensity * 0.6, 94);
  } else if (coffeeType === 'espresso') {
    // Finished hero demitasse with lush hazelnut-ink velvet crema crown
    ctx.fillStyle = '#f7f6f2';
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(212, 168);
    ctx.lineTo(348, 168);
    ctx.lineTo(334, 252);
    ctx.quadraticCurveTo(280, 268, 226, 252);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Layered crema ellipse
    const cremaGrad = ctx.createRadialGradient(274, 166, 8, 280, 168, 66);
    cremaGrad.addColorStop(
      0,
      `rgb(${Math.round(lerp(rr, 178, 0.48))}, ${Math.round(lerp(rg, 126, 0.48))}, ${Math.round(lerp(rb, 80, 0.48))})`
    );
    cremaGrad.addColorStop(1, `rgb(${rr}, ${rg}, ${rb})`);
    ctx.fillStyle = cremaGrad;
    ctx.beginPath();
    ctx.ellipse(280, 168, 66, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 1.75;
    ctx.stroke();

    // Swirling crema tiger-ring lines
    ctx.strokeStyle = 'rgba(247, 246, 242, 0.45)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(280, 168, 42, 7.5, 0, 0.3, Math.PI * 1.45);
    ctx.stroke();

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(345, 184);
    ctx.bezierCurveTo(386, 186, 384, 236, 338, 236);
    ctx.moveTo(176, 264);
    ctx.quadraticCurveTo(280, 280, 384, 264);
    ctx.stroke();

    drawSteamRibbons(ctx, 280, 148, 3, clock, 0.4 + smokeDensity * 0.55, 86);
  } else if (coffeeType === 'flatwhite') {
    // Hero stoneware tulip cup showcasing completed silky rosetta artwork
    const cx = 280;
    const cy = 186;
    const rx = 86;
    const ry = 54;

    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + rx, cy - 4);
    ctx.bezierCurveTo(cx + rx + 34, cy - 8, cx + rx + 34, cy + 34, cx + rx - 4, cy + 26);
    ctx.stroke();

    ctx.fillStyle = '#f7f6f2';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, rx + 26, ry + 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(17, 18, 20, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#f7f6f2';
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, rx + 5, ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `rgb(${rr}, ${rg}, ${rb})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 4, ry - 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawRosettaArt(ctx, cx, cy, rx - 10, ry - 8, 1);
    drawSteamRibbons(ctx, cx, cy - ry - 4, 3, clock, 0.35 + smokeDensity * 0.45, 72);
  } else {
    // Chilled Kyoto glass with jewel-dark cold brew, floating ice cubes, and gliding condensation beads
    const left = 224;
    const right = 336;
    const topY = 104;
    const bottomY = 266;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(left, topY);
    ctx.lineTo(right, topY);
    ctx.lineTo(right - 6, bottomY);
    ctx.quadraticCurveTo(280, bottomY + 10, left + 6, bottomY);
    ctx.closePath();
    ctx.clip();

    const chilledGrad = ctx.createLinearGradient(0, 128, 0, bottomY);
    chilledGrad.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, 0.78)`);
    chilledGrad.addColorStop(1, `rgba(${rr}, ${rg}, ${rb}, 0.96)`);
    ctx.fillStyle = chilledGrad;
    ctx.fillRect(left - 6, 128, right - left + 12, bottomY - 120);

    // Floating ice cubes resting near meniscus
    drawFacetedIceCube(ctx, 256, 152 + Math.sin(clock * 1.1) * 1.4, 34, -0.14, 0.7);
    drawFacetedIceCube(ctx, 304, 156 + Math.cos(clock * 1.0) * 1.4, 34, 0.2, 0.7);
    drawFacetedIceCube(ctx, 278, 198, 32, 0.06, 0.8);
    ctx.restore();

    // Heavy glass walls & thick crystal base
    ctx.strokeStyle = '#111214';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(left, topY);
    ctx.lineTo(right, topY);
    ctx.lineTo(right - 6, bottomY);
    ctx.quadraticCurveTo(280, bottomY + 10, left + 6, bottomY);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(247, 246, 242, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(left + 12, topY + 14);
    ctx.lineTo(left + 15, bottomY - 16);
    ctx.stroke();

    // Gliding chilled condensation beads along the glass exterior
    for (let i = 0; i < condensation.length; i += 1) {
      const bead = condensation[i];
      ctx.fillStyle = 'rgba(247, 246, 242, 0.82)';
      ctx.strokeStyle = 'rgba(17, 18, 20, 0.56)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(bead.x, bead.y, bead.radius, bead.radius * 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Vermilion capillary ink shockwave under the hanko seal upon impact
  if (stampRippleAge >= 0 && stampRippleAge < 0.85) {
    const sp = stampRippleAge / 0.85;
    ctx.strokeStyle = `rgba(200, 55, 45, ${(1 - sp) * 0.62})`;
    ctx.lineWidth = 2.2 - sp * 1.4;
    ctx.beginPath();
    ctx.arc(SCENE_W - 58, 56, 24 + easeOutCubic(sp) * 52, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function InkBrewCinema({
  selection,
  isPlaying,
  onPlayingChange,
  onComplete,
  onStageChange,
  onBurst,
  replayToken,
}: InkBrewCinemaProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const edgeFillRef = useRef<HTMLDivElement | null>(null);
  const timelineFillRefs = useRef<(HTMLSpanElement | null)[]>([null, null, null, null]);

  const coffee = useMemo(
    () => getCoffeeType(selection.coffeeType),
    [selection.coffeeType]
  );
  const roast = useMemo(() => getRoast(selection.roast), [selection.roast]);
  const bean = useMemo(() => getBean(selection.bean), [selection.bean]);

  const stageStarts = useMemo(() => {
    const starts: number[] = [0];
    let acc = 0;
    for (let i = 0; i < coffee.stages.length; i += 1) {
      acc += coffee.stages[i].durationSec;
      starts.push(acc);
    }
    return starts;
  }, [coffee]);

  const totalDuration = stageStarts[coffee.stages.length];

  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [displaySec, setDisplaySec] = useState<number>(0);
  const [isBoosting, setIsBoosting] = useState<boolean>(false);
  const [isStamped, setIsStamped] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);

  // Refs synced for the 60fps loop without triggering effect re-subscriptions
  const isPlayingRef = useRef<boolean>(isPlaying);
  isPlayingRef.current = isPlaying;

  const isBoostingRef = useRef<boolean>(false);
  const boostPointRef = useRef<{ x: number; y: number }>({ x: SCENE_W * 0.5, y: SCENE_H * 0.5 });

  const callbacksRef = useRef({ onComplete, onStageChange, onBurst });
  callbacksRef.current = { onComplete, onStageChange, onBurst };

  const configRef = useRef({
    coffeeType: selection.coffeeType,
    roastRgb: hexToRgb(roast.beanColor),
    beanRgb: hexToRgb(bean.inkTint),
    smokeDensity: roast.smokeDensity,
    stageStarts,
    totalDuration,
  });
  configRef.current = {
    coffeeType: selection.coffeeType,
    roastRgb: hexToRgb(roast.beanColor),
    beanRgb: hexToRgb(bean.inkTint),
    smokeDensity: roast.smokeDensity,
    stageStarts,
    totalDuration,
  };

  const timelineRef = useRef<{
    elapsedSec: number;
    clock: number;
    stageIdx: number;
    lastDisplaySec: number;
    stamped: boolean;
    stampRippleAge: number;
    completed: boolean;
    burrAngle: number;
    grains: FallingGrain[];
    vapors: VaporPuff[];
    tendrils: InkTendril[];
    lastColdDropCycle: number;
    condensation: CondensationBead[];
    touchRipples: TouchRipple[];
    rippleCooldown: number;
  }>({
    elapsedSec: 0,
    clock: 0,
    stageIdx: 0,
    lastDisplaySec: 0,
    stamped: false,
    stampRippleAge: -1,
    completed: false,
    burrAngle: 0,
    grains: [],
    vapors: [],
    tendrils: [],
    lastColdDropCycle: -1,
    condensation: [
      { x: 232, y: 138, vy: 5.2, radius: 1.8 },
      { x: 326, y: 158, vy: 6.1, radius: 2.1 },
      { x: 244, y: 204, vy: 4.5, radius: 1.6 },
      { x: 318, y: 222, vy: 5.6, radius: 1.9 },
      { x: 292, y: 174, vy: 4.8, radius: 1.5 },
    ],
    touchRipples: [],
    rippleCooldown: 0,
  });

  const syncProgressBars = useCallback((elapsed: number) => {
    const { stageStarts: starts, totalDuration: total } = configRef.current;
    const overall = clamp01(total > 0 ? elapsed / total : 0);
    if (edgeFillRef.current) {
      edgeFillRef.current.style.transform = `scaleX(${overall.toFixed(4)})`;
    }
    for (let i = 0; i < 4; i += 1) {
      const bar = timelineFillRefs.current[i];
      if (!bar) continue;
      const start = starts[i];
      const end = starts[i + 1];
      const frac = clamp01((elapsed - start) / Math.max(0.01, end - start));
      bar.style.transform = `scaleX(${frac.toFixed(4)})`;
    }
  }, []);

  const resetCinema = useCallback(
    (startElapsed = 0) => {
      const tl = timelineRef.current;
      tl.elapsedSec = startElapsed;
      tl.stageIdx = 0;
      tl.lastDisplaySec = Math.round(startElapsed);
      tl.stamped = false;
      tl.stampRippleAge = -1;
      tl.completed = false;
      tl.grains = [];
      tl.vapors = [];
      tl.tendrils = [];
      tl.lastColdDropCycle = -1;

      setActiveStageIdx(0);
      setDisplaySec(Math.round(startElapsed));
      setIsStamped(false);
      setIsCompleted(false);
      syncProgressBars(startElapsed);
      callbacksRef.current.onStageChange?.(0);
    },
    [syncProgressBars]
  );

  // Reset cleanly whenever replayToken or brew selection changes
  useEffect(() => {
    resetCinema(0);
  }, [
    replayToken,
    selection.bean,
    selection.roast,
    selection.coffeeType,
    resetCinema,
  ]);

  // Main 60fps Canvas 2D cinema simulation loop
  useEffect(() => {
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    if (!stageEl || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;
    let rafId: number | null = null;
    let lastNow = 0;
    let width = stageEl.clientWidth || 350;
    let height = stageEl.clientHeight || 290;

    const syncCanvas = () => {
      width = Math.max(1, stageEl.clientWidth);
      height = Math.max(1, stageEl.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const spawnColdDripTendrils = () => {
      const tl = timelineRef.current;
      const branches = 5;
      for (let i = 0; i < branches; i += 1) {
        const spread = (i / (branches - 1) - 0.5) * 34;
        tl.tendrils.push({
          points: [{ x: 280 + spread * 0.25, y: 150 }],
          vx: spread * 0.95 + (Math.random() - 0.5) * 12,
          vy: 26 + Math.random() * 24,
          age: 0,
          maxAge: 2.3 + Math.random() * 1.1,
          seed: Math.random() * Math.PI * 2,
          width: 2.2 + Math.random() * 2.1,
        });
      }
      if (tl.tendrils.length > 34) {
        tl.tendrils = tl.tendrils.slice(-34);
      }
    };

    const triggerStampMoment = () => {
      const tl = timelineRef.current;
      if (tl.stamped) return;
      tl.stamped = true;
      tl.stampRippleAge = 0;
      setIsStamped(true);

      const rect = stageEl.getBoundingClientRect();
      const stampX = rect.right - 44;
      const stampY = rect.top + 44;
      callbacksRef.current.onBurst?.({
        kind: 'stamp',
        x: stampX,
        y: stampY,
        tint: '#C8372D',
        intensity: 1.3,
      });
    };

    const tick = (now: number) => {
      const rawDt =
        lastNow === 0
          ? 0.016
          : Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;

      const cfg = configRef.current;
      const tl = timelineRef.current;
      const boosting = isBoostingRef.current;
      const speedMult = boosting ? 2.2 : 1;
      const shouldAdvance = (isPlayingRef.current || boosting) && !tl.completed;

      if (shouldAdvance) {
        const advanceDt = reducedMotion ? rawDt * 1.15 : rawDt * speedMult;
        tl.elapsedSec = Math.min(cfg.totalDuration, tl.elapsedSec + advanceDt);
      }

      if (!reducedMotion) {
        tl.clock += rawDt * (shouldAdvance ? speedMult : 0.72);
      }

      // Compute active stage index & normalized progress within stage
      let nextStageIdx = 3;
      for (let i = 0; i < 4; i += 1) {
        if (tl.elapsedSec < cfg.stageStarts[i + 1] || i === 3) {
          nextStageIdx = i;
          break;
        }
      }
      const stageStart = cfg.stageStarts[nextStageIdx];
      const stageDur = Math.max(0.1, cfg.stageStarts[nextStageIdx + 1] - stageStart);
      const rawStageProgress = clamp01((tl.elapsedSec - stageStart) / stageDur);
      const visualStageProgress = reducedMotion
        ? nextStageIdx === 3
          ? 1
          : Math.max(0.65, rawStageProgress)
        : rawStageProgress;

      if (nextStageIdx !== tl.stageIdx) {
        tl.stageIdx = nextStageIdx;
        setActiveStageIdx(nextStageIdx);
        callbacksRef.current.onStageChange?.(nextStageIdx);
      }

      const roundedSec = Math.round(tl.elapsedSec);
      if (roundedSec !== tl.lastDisplaySec) {
        tl.lastDisplaySec = roundedSec;
        setDisplaySec(roundedSec);
      }

      syncProgressBars(tl.elapsedSec);

      // Trigger vermilion hanko seal stamp near 30% into Finish stage
      if (nextStageIdx === 3 && rawStageProgress >= 0.3 && !tl.stamped) {
        triggerStampMoment();
      }
      if (tl.stampRippleAge >= 0 && !reducedMotion) {
        tl.stampRippleAge += rawDt;
      }

      // Trigger completion once when reaching totalDuration
      if (tl.elapsedSec >= cfg.totalDuration && !tl.completed) {
        tl.completed = true;
        if (!tl.stamped) {
          triggerStampMoment();
        }
        setIsCompleted(true);
        callbacksRef.current.onComplete();
      }

      // Update stage-specific particle physics when motion is enabled
      if (!reducedMotion) {
        const simDt = rawDt * speedMult;

        if (nextStageIdx === 0) {
          tl.burrAngle += simDt * 3.8;
          const spawnCount = cfg.coffeeType === 'colddrip' ? 1 : 2;
          for (let s = 0; s < spawnCount; s += 1) {
            if (Math.random() < 0.72) {
              const isCoarse = cfg.coffeeType === 'colddrip';
              const isFine =
                cfg.coffeeType === 'espresso' || cfg.coffeeType === 'flatwhite';
              tl.grains.push({
                x: 280 + (Math.random() - 0.5) * 16,
                y: 148,
                vx: (Math.random() - 0.5) * (isFine ? 42 : 26),
                vy: 74 + Math.random() * 68,
                size: isCoarse
                  ? 3.6 + Math.random() * 2.1
                  : isFine
                    ? 1.1 + Math.random() * 0.8
                    : 2.0 + Math.random() * 1.2,
                angle: Math.random() * Math.PI * 2,
                sides: isCoarse ? 4 : 0,
              });
            }
          }
          const nextGrains: FallingGrain[] = [];
          for (let i = 0; i < tl.grains.length; i += 1) {
            const g = tl.grains[i];
            g.vy += 260 * simDt;
            g.x += g.vx * simDt;
            g.y += g.vy * simDt;
            g.angle += 2.2 * simDt;
            if (g.y < 252) nextGrains.push(g);
          }
          tl.grains = nextGrains.slice(-56);
        }

        if (nextStageIdx === 1 && cfg.coffeeType === 'flatwhite') {
          if (Math.random() < 8.5 * simDt) {
            tl.vapors.push({
              x: 374 + (Math.random() - 0.5) * 28,
              y: 162,
              vx: (Math.random() - 0.5) * 16,
              vy: -34 - Math.random() * 26,
              age: 0,
              maxAge: 1.25 + Math.random() * 0.75,
              radius: 12 + Math.random() * 14,
              phase: Math.random() * Math.PI * 2,
            });
          }
          const nextVapors: VaporPuff[] = [];
          for (let i = 0; i < tl.vapors.length; i += 1) {
            const v = tl.vapors[i];
            v.age += simDt;
            if (v.age >= v.maxAge) continue;
            v.x += (v.vx + Math.sin(v.age * 3 + v.phase) * 12) * simDt;
            v.y += v.vy * simDt;
            nextVapors.push(v);
          }
          tl.vapors = nextVapors.slice(-30);
        }

        if (nextStageIdx === 2 && cfg.coffeeType === 'colddrip') {
          const dropCycle = Math.floor(tl.clock * 1.18);
          if (dropCycle !== tl.lastColdDropCycle) {
            tl.lastColdDropCycle = dropCycle;
            spawnColdDripTendrils();
          }
          const nextTendrils: InkTendril[] = [];
          for (let i = 0; i < tl.tendrils.length; i += 1) {
            const td = tl.tendrils[i];
            td.age += simDt;
            if (td.age >= td.maxAge) continue;
            const head = td.points[td.points.length - 1];
            const curlX = Math.sin(td.age * 3.4 + td.seed) * 18;
            const nextX = Math.max(222, Math.min(338, head.x + (td.vx + curlX) * simDt));
            const nextY = Math.min(266, head.y + td.vy * simDt);
            td.vx *= Math.pow(0.42, simDt);
            td.vy *= Math.pow(0.75, simDt);
            td.points.push({ x: nextX, y: nextY });
            if (td.points.length > 26) {
              td.points.shift();
            }
            nextTendrils.push(td);
          }
          tl.tendrils = nextTendrils;
        }

        if (nextStageIdx === 3 && cfg.coffeeType === 'colddrip') {
          for (let i = 0; i < tl.condensation.length; i += 1) {
            const bead = tl.condensation[i];
            bead.y += bead.vy * rawDt;
            if (bead.y > 256) {
              bead.y = 128 + Math.random() * 24;
            }
          }
        }

        // Tactile touch/hold ink ripples
        if (boosting) {
          tl.rippleCooldown -= rawDt;
          if (tl.rippleCooldown <= 0) {
            tl.rippleCooldown = 0.2;
            tl.touchRipples.push({
              x: boostPointRef.current.x,
              y: boostPointRef.current.y,
              age: 0,
              maxAge: 0.72,
            });
          }
        }
        if (tl.touchRipples.length > 0) {
          const nextRipples: TouchRipple[] = [];
          for (let i = 0; i < tl.touchRipples.length; i += 1) {
            const r = tl.touchRipples[i];
            r.age += rawDt;
            if (r.age < r.maxAge) nextRipples.push(r);
          }
          tl.touchRipples = nextRipples.slice(-12);
        }
      }

      // Render current stage frame onto high-DPI Canvas
      ctx.clearRect(0, 0, width, height);
      const scale = Math.min(width / SCENE_W, height / SCENE_H);
      const offsetX = (width - SCENE_W * scale) * 0.5;
      const offsetY = (height - SCENE_H * scale) * 0.5;

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      drawBackgroundWash(ctx, cfg.beanRgb, tl.clock, nextStageIdx);

      if (nextStageIdx === 0) {
        drawStageGrind(
          ctx,
          cfg.coffeeType,
          visualStageProgress,
          tl.clock,
          cfg.roastRgb,
          cfg.smokeDensity,
          tl.grains,
          tl.burrAngle
        );
      } else if (nextStageIdx === 1) {
        drawStagePreinfuse(
          ctx,
          cfg.coffeeType,
          visualStageProgress,
          tl.clock,
          cfg.roastRgb,
          cfg.smokeDensity,
          tl.vapors
        );
      } else if (nextStageIdx === 2) {
        drawStageExtract(
          ctx,
          cfg.coffeeType,
          visualStageProgress,
          tl.clock,
          cfg.roastRgb,
          cfg.beanRgb,
          cfg.smokeDensity,
          tl.tendrils
        );
      } else {
        drawStageFinish(
          ctx,
          cfg.coffeeType,
          visualStageProgress,
          tl.clock,
          cfg.roastRgb,
          cfg.smokeDensity,
          tl.condensation,
          tl.stampRippleAge
        );
      }

      // Draw tactile hold-to-pour ink ripples over scene
      for (let i = 0; i < tl.touchRipples.length; i += 1) {
        const rp = tl.touchRipples[i];
        const p = rp.age / rp.maxAge;
        const rad = 10 + easeOutCubic(p) * 58;
        const alpha = (1 - p) * 0.42;
        ctx.strokeStyle = `rgba(200, 55, 45, ${alpha.toFixed(4)})`;
        ctx.lineWidth = 1.8 - p * 1.1;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    syncCanvas();

    const resizeObserver = new ResizeObserver(() => {
      syncCanvas();
    });
    resizeObserver.observe(stageEl);

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
    };
    mediaQuery.addEventListener('change', handleMotionChange);

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();
      mediaQuery.removeEventListener('change', handleMotionChange);
    };
  }, [syncProgressBars]);

  // Pointer hold-to-pour-faster handlers
  const updateBoostCoords = (clientX: number, clientY: number) => {
    const stageEl = stageRef.current;
    if (!stageEl) return;
    const rect = stageEl.getBoundingClientRect();
    const scale = Math.min(rect.width / SCENE_W, rect.height / SCENE_H);
    const offsetX = (rect.width - SCENE_W * scale) * 0.5;
    const offsetY = (rect.height - SCENE_H * scale) * 0.5;
    boostPointRef.current = {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (timelineRef.current.completed) return;
    updateBoostCoords(e.clientX, e.clientY);
    isBoostingRef.current = true;
    setIsBoosting(true);
    timelineRef.current.rippleCooldown = 0;
    timelineRef.current.touchRipples.push({
      x: boostPointRef.current.x,
      y: boostPointRef.current.y,
      age: 0,
      maxAge: 0.72,
    });
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isBoostingRef.current) return;
    updateBoostCoords(e.clientX, e.clientY);
  };

  const releaseBoost = () => {
    if (!isBoostingRef.current) return;
    isBoostingRef.current = false;
    setIsBoosting(false);
  };

  const handleJumpStage = (idx: number) => {
    const tl = timelineRef.current;
    const targetSec = stageStarts[idx] ?? 0;
    tl.elapsedSec = targetSec;
    tl.stageIdx = idx;
    tl.lastDisplaySec = Math.round(targetSec);
    tl.completed = false;
    tl.grains = [];
    tl.vapors = [];
    tl.tendrils = [];
    tl.lastColdDropCycle = -1;

    if (idx < 3) {
      tl.stamped = false;
      tl.stampRippleAge = -1;
      setIsStamped(false);
    }
    setIsCompleted(false);
    setActiveStageIdx(idx);
    setDisplaySec(Math.round(targetSec));
    syncProgressBars(targetSec);
    callbacksRef.current.onStageChange?.(idx);
    if (!isPlaying) {
      onPlayingChange(true);
    }
  };

  const handlePlayPause = () => {
    if (isCompleted) {
      resetCinema(0);
      onPlayingChange(true);
      return;
    }
    onPlayingChange(!isPlaying);
  };

  const handleReplay = () => {
    resetCinema(0);
    onPlayingChange(true);
  };

  const currentStage = coffee.stages[activeStageIdx] ?? coffee.stages[0];
  const stageLabels = [
    'Grind',
    STAGE_SHORT_PREINFUSE[selection.coffeeType],
    'Extract',
    'Ready',
  ];

  const cueText = isBoosting
    ? 'Pouring faster at 2.2x'
    : isCompleted
      ? 'Cup ready to serve'
      : 'Hold illustration to pour faster';

  return (
    <div className="ink-brew-cinema" aria-label={`${coffee.name} preparation cinema`}>
      <div
        ref={stageRef}
        className={`ink-cinema-stage ${isBoosting ? 'ink-cinema-stage--boosting' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={releaseBoost}
        onPointerLeave={releaseBoost}
        onPointerCancel={releaseBoost}
        role="img"
        aria-label={`${coffee.name} ${currentStage.title}: ${currentStage.caption}`}
      >
        <canvas
          ref={canvasRef}
          className="ink-cinema-canvas"
          aria-hidden="true"
        />

        {/* Animated Vermilion Hanko Seal Stamp */}
        <svg
          className={`ink-hanko-stamp ${isStamped ? 'ink-hanko-stamp--stamped' : ''}`}
          viewBox="0 0 64 64"
          aria-hidden="true"
        >
          <rect
            x="5"
            y="5"
            width="54"
            height="54"
            rx="4"
            fill="rgba(200, 55, 45, 0.08)"
            stroke="#c8372d"
            strokeWidth="3.2"
          />
          <rect
            x="9.5"
            y="9.5"
            width="45"
            height="45"
            rx="2"
            fill="none"
            stroke="#c8372d"
            strokeWidth="1.2"
            strokeDasharray="18 2 22 1.5"
          />
          <text
            x="32"
            y="43"
            textAnchor="middle"
            fill="#c8372d"
            fontFamily="Shippori Mincho, Georgia, serif"
            fontSize="30"
            fontWeight="700"
          >
            墨
          </text>
        </svg>

        <div className="ink-cinema-edge-progress" aria-hidden="true">
          <div
            ref={edgeFillRef}
            className="ink-cinema-edge-fill"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </div>

      <p className={`ink-cinema-cue ${isBoosting ? 'ink-cinema-cue--active' : ''}`}>
        {cueText}
      </p>

      <div className="ink-cinema-readout" aria-live="polite">
        <div className="ink-cinema-readout-top">
          <h3 className="ink-cinema-stage-title">{currentStage.title}</h3>
          <div className="ink-cinema-metric">
            <span className="ink-cinema-metric-label">{currentStage.metricLabel}</span>
            <span className="ink-cinema-metric-value tabular">
              {currentStage.metricValue}
            </span>
          </div>
        </div>
        <p className="ink-cinema-caption">{currentStage.caption}</p>
      </div>

      <div
        className="ink-cinema-timeline"
        role="group"
        aria-label="Preparation stages"
      >
        {coffee.stages.map((stage, idx) => {
          const isActive = idx === activeStageIdx;
          const isDone = idx < activeStageIdx || isCompleted;
          return (
            <button
              key={stage.key}
              type="button"
              className={`ink-timeline-step ${
                isActive
                  ? 'ink-timeline-step--active'
                  : isDone
                    ? 'ink-timeline-step--done'
                    : ''
              }`}
              aria-current={isActive ? 'step' : undefined}
              onClick={() => handleJumpStage(idx)}
            >
              <span className="ink-timeline-track" aria-hidden="true">
                <span
                  ref={(el) => {
                    timelineFillRefs.current[idx] = el;
                  }}
                  className="ink-timeline-fill"
                  style={{ transform: 'scaleX(0)' }}
                />
              </span>
              <span className="ink-timeline-label">{stageLabels[idx]}</span>
            </button>
          );
        })}
      </div>

      <div className="ink-cinema-controls">
        <div className="ink-cinema-actions">
          <button
            type="button"
            className="ink-control-btn"
            onClick={handlePlayPause}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              {isPlaying && !isCompleted ? (
                <g fill="currentColor">
                  <rect x="2.5" y="2" width="3" height="10" rx="0.6" />
                  <rect x="8.5" y="2" width="3" height="10" rx="0.6" />
                </g>
              ) : (
                <path d="M 3 1.8 L 12 7 L 3 12.2 Z" fill="currentColor" />
              )}
            </svg>
            <span>{isPlaying && !isCompleted ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            className="ink-control-btn ink-control-btn--secondary"
            onClick={handleReplay}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M 11.5 7 A 4.5 4.5 0 1 1 9.6 3.3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M 9.8 1.5 L 10.4 4.1 L 7.8 4.4"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Replay</span>
          </button>
        </div>

        <span className="ink-cinema-clock tabular">
          {formatClock(displaySec)} / {formatClock(totalDuration)}
        </span>
      </div>
    </div>
  );
}

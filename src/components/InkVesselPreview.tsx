import { useEffect, useRef } from 'react';
import { getBean, getCoffeeType, getRoast } from '../data/coffeeData';
import type {
  BeanId,
  CoffeeTypeId,
  InkVesselPreviewProps,
  RoastId,
} from '../types/coffee';
import '../styles/ink-animations.css';

interface TumblingBean {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  size: number;
  targetY: number;
  bounces: number;
  settled: boolean;
  delay: number;
}

interface SmokeWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  radius: number;
  phase: number;
  sway: number;
}

interface EmberSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
}

interface NibDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  radius: number;
}

interface MiniPlume {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  seed: number;
}

const VIEW_W = 420;
const VIEW_H = 240;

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
  return [59, 40, 30];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const inv = 1 - Math.max(0, Math.min(1, t));
  return 1 - inv * inv * inv;
}

function drawCoffeeBean(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle: number,
  rgb: [number, number, number],
  darkness: number,
  outlineAlpha = 0.92
) {
  const [r, g, b] = rgb;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Subtle paper-contact shadow
  ctx.fillStyle = 'rgba(17, 18, 20, 0.14)';
  ctx.beginPath();
  ctx.ellipse(1.5, 2.2, rx * 0.98, ry * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();

  // Organic coffee bean body
  ctx.fillStyle = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm paper-light highlight crescent (stronger oil gloss on dark roast)
  ctx.strokeStyle = `rgba(247, 246, 242, ${(0.22 + darkness * 0.18).toFixed(3)})`;
  ctx.lineWidth = Math.max(1, ry * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.62, -Math.PI * 0.85, -Math.PI * 0.28);
  ctx.stroke();

  // Signature S-curve center cleft
  ctx.strokeStyle = `rgba(247, 246, 242, ${(0.34 - darkness * 0.08).toFixed(3)})`;
  ctx.lineWidth = Math.max(0.95, ry * 0.13);
  ctx.beginPath();
  ctx.moveTo(-rx * 0.72, 0.4);
  ctx.bezierCurveTo(-rx * 0.24, -ry * 0.36, rx * 0.24, ry * 0.36, rx * 0.72, -0.4);
  ctx.stroke();

  // Crisp fountain-pen outer contour
  ctx.strokeStyle = `rgba(17, 18, 20, ${outlineAlpha})`;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawWatercolorWash(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radiusX: number,
  radiusY: number,
  rgb: [number, number, number],
  alpha: number,
  seed: number
) {
  const [r, g, b] = rgb;
  ctx.save();
  ctx.translate(cx, cy);

  const grad = ctx.createRadialGradient(0, 0, radiusX * 0.08, 0, 0, radiusX * 1.12);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.85).toFixed(4)})`);
  grad.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.46).toFixed(4)})`);
  grad.addColorStop(0.9, `rgba(${r}, ${g}, ${b}, ${(alpha * 0.24).toFixed(4)})`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

  const n = 22;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const harmonic =
      1 +
      Math.sin(a * 3 + seed) * 0.1 +
      Math.cos(a * 5 - seed * 1.3) * 0.06;
    pts.push({
      x: Math.cos(a) * radiusX * harmonic,
      y: Math.sin(a) * radiusY * harmonic,
    });
  }

  ctx.beginPath();
  const last = pts[n - 1];
  const first = pts[0];
  ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
  for (let i = 0; i < n; i += 1) {
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
  }
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Faint wet-paper capillary edge
  ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(alpha * 0.4).toFixed(4)})`;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();
}

function createTumblingBeans(seedOffset: number): TumblingBean[] {
  const count = 13;
  const beans: TumblingBean[] = [];
  for (let i = 0; i < count; i += 1) {
    const spread = (i / (count - 1)) - 0.5;
    const jitter = Math.sin(i * 4.7 + seedOffset) * 18;
    const startX = 212 + spread * 124 + jitter * 0.45;
    const rowLayer = Math.floor(i / 5);
    const targetY = 191 - rowLayer * 7.5 + Math.cos(i * 2.3 + seedOffset) * 2.6;
    beans.push({
      x: startX + (Math.sin(i * 2.1 + seedOffset) * 12),
      y: 34 - i * 9 - Math.abs(spread) * 18,
      vx: Math.sin(i * 3.1 + seedOffset) * 28,
      vy: 25 + (i % 4) * 16,
      angle: (i * 0.85 + seedOffset) % (Math.PI * 2),
      vAngle: (i % 2 === 0 ? 1 : -1) * (2.6 + (i % 3) * 1.1),
      size: 8.6 + (i % 3) * 1.15,
      targetY,
      bounces: 0,
      settled: false,
      delay: i * 0.042,
    });
  }
  return beans;
}

function createSettledBeans(seedOffset: number): TumblingBean[] {
  return createTumblingBeans(seedOffset).map((b) => ({
    ...b,
    y: b.targetY,
    vx: 0,
    vy: 0,
    vAngle: 0,
    settled: true,
    delay: 0,
  }));
}

function createVesselNibDroplets(coffeeType: CoffeeTypeId): NibDroplet[] {
  const anchors: Record<CoffeeTypeId, [number, number][]> = {
    pourover: [
      [154, 72],
      [234, 96],
      [234, 140],
      [212, 184],
      [268, 178],
    ],
    espresso: [
      [152, 82],
      [210, 96],
      [196, 128],
      [224, 128],
      [210, 172],
    ],
    flatwhite: [
      [272, 74],
      [252, 108],
      [204, 146],
      [172, 168],
      [230, 174],
    ],
    colddrip: [
      [210, 48],
      [210, 94],
      [210, 134],
      [196, 182],
      [224, 186],
    ],
  };

  const pts = anchors[coffeeType];
  const droplets: NibDroplet[] = [];
  for (let i = 0; i < 16; i += 1) {
    const [ax, ay] = pts[i % pts.length];
    const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 28 + Math.random() * 68;
    droplets.push({
      x: ax + (Math.random() - 0.5) * 16,
      y: ay + (Math.random() - 0.5) * 14,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 8,
      age: 0,
      maxAge: 0.52 + Math.random() * 0.34,
      radius: 1.2 + Math.random() * 2.1,
    });
  }
  return droplets;
}

function BotanicalBeansSvg({ beanId }: { beanId: BeanId }) {
  return (
    <g>
      {/* Expressive hand-inked botanical coffee twig arching from upper left */}
      <path
        pathLength={100}
        className="ink-pen-stroke"
        d="M 48 56 C 102 42, 158 46, 206 66 C 248 82, 290 76, 344 52"
        stroke="#111214"
        strokeWidth="2.1"
      />
      {/* Secondary fine branch shoot */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d1"
        d="M 152 48 C 176 32, 204 24, 238 26"
        stroke="#111214"
        strokeWidth="1.4"
      />

      {/* Calligraphic pointed coffee leaves with central veins */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d1"
        d="M 96 48 C 76 28, 86 16, 114 22 C 122 36, 112 46, 96 48 Z"
        stroke="#111214"
        strokeWidth="1.5"
      />
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d2"
        d="M 96 47 C 101 38, 106 31, 112 24"
        stroke="#4a4d52"
        strokeWidth="0.95"
      />

      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d2"
        d="M 178 56 C 170 80, 146 88, 134 74 C 144 58, 162 52, 178 56 Z"
        stroke="#111214"
        strokeWidth="1.5"
      />
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d3"
        d="M 175 58 C 162 64, 150 69, 138 73"
        stroke="#4a4d52"
        strokeWidth="0.95"
      />

      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d2"
        d="M 262 72 C 266 44, 294 34, 314 48 C 300 66, 282 74, 262 72 Z"
        stroke="#111214"
        strokeWidth="1.5"
      />
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d3"
        d="M 266 69 C 280 61, 294 54, 308 49"
        stroke="#4a4d52"
        strokeWidth="0.95"
      />

      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d3"
        d="M 314 64 C 330 78, 354 80, 366 66 C 350 56, 330 56, 314 64 Z"
        stroke="#111214"
        strokeWidth="1.4"
      />

      {/* Origin-specific subtle ink accent */}
      {beanId === 'ethiopia' && (
        <g className="ink-pen-fill-reveal">
          <path
            d="M 238 26 L 243 18 M 238 26 L 247 26 M 238 26 L 242 34 M 238 26 L 231 32 M 238 26 L 231 20"
            stroke="#c8372d"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <circle cx="238" cy="26" r="2.2" fill="#c8372d" />
        </g>
      )}
      {beanId === 'colombia' && (
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d4"
          d="M 64 134 C 118 112, 162 126, 210 116 C 258 106, 304 126, 358 118"
          stroke="rgba(17, 18, 20, 0.22)"
          strokeWidth="1.1"
        />
      )}
      {beanId === 'sumatra' && (
        <g className="ink-pen-fill-reveal">
          <circle cx="212" cy="70" r="3.4" fill="#111214" />
          <circle cx="220" cy="75" r="3.1" fill="#3b281e" />
          <circle cx="206" cy="76" r="2.8" fill="#c8372d" />
        </g>
      )}
      {beanId === 'kenya' && (
        <g className="ink-pen-fill-reveal">
          <circle cx="236" cy="27" r="3.8" fill="none" stroke="#c8372d" strokeWidth="1.25" />
          <circle cx="236" cy="27" r="1.4" fill="#c8372d" />
          <circle cx="247" cy="34" r="2.6" fill="#331f24" />
        </g>
      )}

      {/* Minimalist stoneware tasting tray */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d2"
        d="M 104 184 C 114 206, 146 212, 210 212 C 274 212, 306 206, 316 184"
        stroke="#111214"
        strokeWidth="2.1"
      />
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d3"
        d="M 104 184 C 122 178, 164 176, 210 176 C 256 176, 298 178, 316 184"
        stroke="#111214"
        strokeWidth="1.35"
      />
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d4"
        d="M 142 212 L 148 218 L 272 218 L 278 212"
        stroke="#111214"
        strokeWidth="1.45"
      />
      {/* Dry-brush grounding horizon */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d5"
        d="M 68 221 C 148 223, 272 222, 356 220"
        stroke="rgba(17, 18, 20, 0.28)"
        strokeWidth="1.2"
      />
    </g>
  );
}

function RoasterDrumSvg({ roastId }: { roastId: RoastId }) {
  const flameScale = roastId === 'dark' ? 1.24 : roastId === 'medium' ? 1.0 : 0.72;
  const flameOpacity = roastId === 'dark' ? 0.94 : roastId === 'medium' ? 0.78 : 0.56;

  return (
    <g>
      {/* Chimney vent & damper */}
      <path
        pathLength={100}
        className="ink-pen-stroke"
        d="M 196 58 L 196 26 M 224 58 L 224 26 M 190 26 L 230 26"
        stroke="#111214"
        strokeWidth="1.8"
      />

      {/* Sculptural enso-style outer cast-iron roaster drum ring */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d1"
        d="M 210 56 C 250 56, 280 86, 280 124 C 280 162, 249 192, 210 192 C 171 192, 140 162, 140 124 C 140 92, 162 66, 194 58"
        stroke="#111214"
        strokeWidth="2.5"
      />

      {/* Inner viewing glass bezel */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d2"
        d="M 210 70 C 240 70, 264 94, 264 124 C 264 154, 240 178, 210 178 C 180 178, 156 154, 156 124 C 156 94, 180 70, 210 70"
        stroke="rgba(17, 18, 20, 0.45)"
        strokeWidth="1.25"
      />

      {/* Side drum mounts and minimalist tasting trier handle */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d3"
        d="M 140 124 L 112 124 M 280 124 L 314 124 M 314 116 L 314 132"
        stroke="#111214"
        strokeWidth="1.8"
      />
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d3"
        d="M 156 176 L 138 214 L 282 214 L 264 176"
        stroke="#111214"
        strokeWidth="1.75"
      />

      {/* Minimalist vermilion burner flame tongues scaled by roast */}
      <g
        className="ink-roast-flame-glow"
        style={{
          transform: `translate(210px, 210px) scale(${flameScale}) translate(-210px, -210px)`,
          opacity: flameOpacity,
        }}
      >
        <path
          d="M 188 210 C 186 200, 192 194, 195 201 C 198 192, 206 186, 210 198 C 214 185, 222 191, 224 201 C 228 195, 234 201, 232 210"
          fill="rgba(200, 55, 45, 0.16)"
          stroke="#c8372d"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Horizon line */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d4"
        d="M 88 216 L 334 216"
        stroke="rgba(17, 18, 20, 0.3)"
        strokeWidth="1.2"
      />
    </g>
  );
}

function VesselSketchSvg({ coffeeType }: { coffeeType: CoffeeTypeId }) {
  if (coffeeType === 'pourover') {
    return (
      <g>
        {/* Angled gooseneck kettle on upper left */}
        <path
          pathLength={100}
          className="ink-pen-stroke"
          d="M 94 70 L 146 62 L 154 114 L 96 122 Z"
          stroke="#111214"
          strokeWidth="1.95"
        />
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d1"
          d="M 96 70 C 106 58, 134 54, 146 62 M 116 56 C 118 50, 124 50, 125 55"
          stroke="#111214"
          strokeWidth="1.6"
        />
        {/* Kettle handle */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d1"
          d="M 94 76 C 72 78, 70 112, 95 114"
          stroke="#111214"
          strokeWidth="1.8"
        />
        {/* Graceful gooseneck S-spout */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d2"
          d="M 152 106 C 176 106, 182 70, 212 66 C 222 65, 228 69, 232 76"
          stroke="#111214"
          strokeWidth="2.1"
        />

        {/* Ribbed glass V60 dripper cone */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d2"
          d="M 192 92 L 280 92 L 246 138 L 226 138 Z"
          stroke="#111214"
          strokeWidth="1.95"
        />
        {/* Interior spiral V60 ribs */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d3"
          d="M 206 94 C 216 112, 224 124, 231 136 M 226 94 C 232 110, 235 124, 236 136 M 248 94 C 246 110, 242 124, 240 136 M 266 94 C 256 112, 248 124, 242 136"
          stroke="rgba(17, 18, 20, 0.45)"
          strokeWidth="1.05"
        />
        {/* Dripper collar ring */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d3"
          d="M 196 140 L 276 140"
          stroke="#111214"
          strokeWidth="2.2"
        />

        {/* Ribbed glass server carafe */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d4"
          d="M 204 140 L 190 202 C 188 210, 198 216, 236 216 C 274 216, 284 210, 282 202 L 268 140"
          stroke="#111214"
          strokeWidth="2.0"
        />
        {/* Server handle */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d4"
          d="M 271 152 C 300 154, 302 194, 281 198"
          stroke="#111214"
          strokeWidth="1.85"
        />
        {/* Grounding line */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d5"
          d="M 122 218 L 320 218"
          stroke="rgba(17, 18, 20, 0.3)"
          strokeWidth="1.2"
        />
      </g>
    );
  }

  if (coffeeType === 'espresso') {
    return (
      <g>
        {/* Group head collar above portafilter */}
        <path
          pathLength={100}
          className="ink-pen-stroke"
          d="M 164 40 L 256 40 L 250 64 L 170 64 Z"
          stroke="#111214"
          strokeWidth="1.95"
        />
        {/* Portafilter basket & turned ink handle */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d1"
          d="M 174 64 L 246 64 L 240 94 C 238 102, 182 102, 180 94 Z"
          stroke="#111214"
          strokeWidth="2.0"
        />
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d1"
          d="M 176 74 L 96 68 C 88 68, 86 80, 95 82 L 176 84"
          stroke="#111214"
          strokeWidth="2.1"
        />
        {/* Twin espresso spouts */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d2"
          d="M 204 100 C 204 110, 198 112, 194 114 M 216 100 C 216 110, 222 112, 226 114"
          stroke="#111214"
          strokeWidth="2.1"
        />

        {/* Thick-walled heated demitasse cup */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d3"
          d="M 168 148 L 252 148 L 242 194 C 238 206, 182 206, 178 194 Z"
          stroke="#111214"
          strokeWidth="2.05"
        />
        {/* Demitasse rim ellipse and swirling crema curve */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d4"
          d="M 168 148 C 180 140, 240 140, 252 148 C 240 156, 180 156, 168 148"
          stroke="#111214"
          strokeWidth="1.45"
        />
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d4"
          d="M 188 148 C 198 143, 218 144, 226 149 C 216 153, 200 152, 196 148"
          stroke="#c8372d"
          strokeWidth="1.25"
        />
        {/* Cup handle */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d4"
          d="M 250 158 C 274 158, 274 186, 245 186"
          stroke="#111214"
          strokeWidth="1.95"
        />
        {/* Saucer & horizon */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d5"
          d="M 142 206 C 166 214, 254 214, 278 206 M 116 216 L 308 216"
          stroke="#111214"
          strokeWidth="1.6"
        />
      </g>
    );
  }

  if (coffeeType === 'flatwhite') {
    return (
      <g>
        {/* Tilted stainless milk pitcher pouring from upper right */}
        <path
          pathLength={100}
          className="ink-pen-stroke"
          d="M 252 96 L 284 48 L 336 80 L 302 126 C 292 134, 266 120, 252 96 Z"
          stroke="#111214"
          strokeWidth="2.0"
        />
        {/* Pitcher spout lip & handle */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d1"
          d="M 252 96 L 244 102 L 260 108 M 322 72 C 348 80, 342 114, 314 114"
          stroke="#111214"
          strokeWidth="1.85"
        />

        {/* Wide stoneware tulip cup */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d2"
          d="M 128 144 C 128 186, 152 206, 192 206 C 232 206, 256 186, 256 144"
          stroke="#111214"
          strokeWidth="2.05"
        />
        {/* Tulip cup rim */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d3"
          d="M 128 144 C 148 134, 236 134, 256 144 C 236 156, 148 156, 128 144"
          stroke="#111214"
          strokeWidth="1.5"
        />
        {/* Emerging rosetta leaf curve on surface */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d4"
          d="M 172 145 C 180 139, 196 139, 206 145 C 196 151, 180 151, 172 145 M 164 145 L 214 145"
          stroke="#111214"
          strokeWidth="1.3"
        />
        {/* Cup handle */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d3"
          d="M 129 156 C 102 158, 104 190, 138 190"
          stroke="#111214"
          strokeWidth="1.95"
        />
        {/* Saucer & horizon */}
        <path
          pathLength={100}
          className="ink-pen-stroke ink-pen-stroke--d5"
          d="M 118 208 C 150 216, 234 216, 268 208 M 96 218 L 312 218"
          stroke="#111214"
          strokeWidth="1.5"
        />
      </g>
    );
  }

  // colddrip: Tall Kyoto glass drip tower with faceted ice cubes
  return (
    <g>
      {/* Architectural vertical support frame */}
      <path
        pathLength={100}
        className="ink-pen-stroke"
        d="M 156 26 L 156 216 M 264 26 L 264 216 M 146 216 L 274 216"
        stroke="#111214"
        strokeWidth="1.75"
      />
      {/* Upper ice-water globe */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d1"
        d="M 186 30 L 234 30 C 242 52, 236 74, 210 82 C 184 74, 178 52, 186 30 Z"
        stroke="#111214"
        strokeWidth="1.8"
      />
      {/* Brass/ink needle drip valve */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d2"
        d="M 210 82 L 210 96 M 202 89 L 218 89"
        stroke="#c8372d"
        strokeWidth="1.55"
      />
      {/* Middle grounds chamber and narrow nozzle */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d2"
        d="M 192 98 L 228 98 L 224 126 L 210 134 L 196 126 Z"
        stroke="#111214"
        strokeWidth="1.75"
      />
      {/* Lower Kyoto glass carafe */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d3"
        d="M 178 156 L 242 156 L 248 206 C 248 212, 172 212, 172 206 Z"
        stroke="#111214"
        strokeWidth="1.95"
      />
      {/* Faceted hand-inked ice cubes inside lower carafe */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d4"
        d="M 184 184 L 200 178 L 206 194 L 190 200 Z M 212 182 L 230 176 L 236 194 L 218 198 Z M 198 168 L 214 164 L 218 178 L 202 182 Z"
        stroke="rgba(17, 18, 20, 0.72)"
        strokeWidth="1.35"
      />
      {/* Horizon line */}
      <path
        pathLength={100}
        className="ink-pen-stroke ink-pen-stroke--d5"
        d="M 112 218 L 308 218"
        stroke="rgba(17, 18, 20, 0.3)"
        strokeWidth="1.2"
      />
    </g>
  );
}

export function InkVesselPreview({
  activeStep,
  selection,
  changeToken,
  lastChanged,
}: InkVesselPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawStaticRef = useRef<() => void>(() => {});

  const propsRef = useRef({ activeStep, selection, changeToken, lastChanged });
  propsRef.current = { activeStep, selection, changeToken, lastChanged };

  // Mutable animation simulation state kept strictly outside React render loop
  const simRef = useRef<{
    washAge: number;
    washSeed: number;
    beans: TumblingBean[];
    roastAngle: number;
    roastColorCurrent: [number, number, number];
    roastColorTarget: [number, number, number];
    heatWaveAge: number;
    smokeWisps: SmokeWisp[];
    embers: EmberSpark[];
    dissolveAge: number;
    nibDroplets: NibDroplet[];
    dropPhase: number;
    plumes: MiniPlume[];
    clock: number;
  }>({
    washAge: 0,
    washSeed: 1.2,
    beans: createTumblingBeans(1),
    roastAngle: 0,
    roastColorCurrent: hexToRgb(getRoast(selection.roast).beanColor),
    roastColorTarget: hexToRgb(getRoast(selection.roast).beanColor),
    heatWaveAge: 2,
    smokeWisps: [],
    embers: [],
    dissolveAge: 2,
    nibDroplets: [],
    dropPhase: 0,
    plumes: [],
    clock: 0,
  });

  // Trigger fresh kinetic responses whenever changeToken, step, or selection updates
  useEffect(() => {
    const sim = simRef.current;
    const roast = getRoast(selection.roast);
    sim.roastColorTarget = hexToRgb(roast.beanColor);
    sim.washAge = 0;
    sim.washSeed = changeToken * 1.37 + 0.7;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (activeStep === 'beans') {
      sim.beans = reducedMotion
        ? createSettledBeans(changeToken + 1)
        : createTumblingBeans(changeToken + 1);
    }

    if (activeStep === 'roast') {
      sim.heatWaveAge = 0;
      if (!reducedMotion) {
        const sparkBurstCount =
          selection.roast === 'dark' ? 18 : selection.roast === 'medium' ? 13 : 8;
        for (let i = 0; i < sparkBurstCount; i += 1) {
          const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
          const speed = 42 + Math.random() * 84;
          sim.embers.push({
            x: 210 + (Math.random() - 0.5) * 76,
            y: 196 + (Math.random() - 0.5) * 14,
            vx: Math.cos(angle) * speed * 0.65,
            vy: Math.sin(angle) * speed,
            age: 0,
            maxAge: 0.55 + Math.random() * 0.55,
            size: 1.4 + Math.random() * 2.1,
          });
        }
      }
    }

    if (activeStep === 'coffee' || activeStep === 'brew') {
      sim.dissolveAge = 0;
      sim.dropPhase = 0;
      sim.plumes = [];
      sim.nibDroplets = reducedMotion
        ? []
        : createVesselNibDroplets(selection.coffeeType);
    }
  }, [activeStep, selection.bean, selection.roast, selection.coffeeType, changeToken, lastChanged]);

  // Primary 60fps Canvas 2D fluid & particle simulation loop
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches;
    let rafId: number | null = null;
    let lastNow = 0;
    let width = container.clientWidth || 390;
    let height = container.clientHeight || 230;

    const syncCanvasSize = () => {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (dt: number, staticOnly: boolean) => {
      const sim = simRef.current;
      const { activeStep: step, selection: sel } = propsRef.current;
      const bean = getBean(sel.bean);
      const roast = getRoast(sel.roast);
      const beanTintRgb = hexToRgb(bean.inkTint);
      const darkness = sel.roast === 'dark' ? 1 : sel.roast === 'medium' ? 0.55 : 0.15;

      // Smoothly interpolate roast bean color
      const colorStep = staticOnly ? 1 : Math.min(1, dt * 6.5);
      sim.roastColorCurrent = [
        lerp(sim.roastColorCurrent[0], sim.roastColorTarget[0], colorStep),
        lerp(sim.roastColorCurrent[1], sim.roastColorTarget[1], colorStep),
        lerp(sim.roastColorCurrent[2], sim.roastColorTarget[2], colorStep),
      ];

      if (!staticOnly) {
        sim.clock += dt;
        sim.washAge += dt;
        sim.heatWaveAge += dt;
        sim.dissolveAge += dt;
      }

      ctx.clearRect(0, 0, width, height);

      // Compute exact SVG viewBox (420 x 240) meet alignment
      const svgBoxW = Math.min(width, 520);
      const scale = Math.min(svgBoxW / VIEW_W, height / VIEW_H);
      const offsetX = (width - VIEW_W * scale) * 0.5;
      const offsetY = (height - VIEW_H * scale) * 0.5;

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      if (step === 'beans') {
        // 1. Softly blooming watercolor wash tinted by bean.inkTint
        const washProgress = staticOnly ? 1 : easeOutCubic(Math.min(1, sim.washAge / 0.85));
        drawWatercolorWash(
          ctx,
          210,
          132,
          126 * (0.45 + 0.55 * washProgress),
          78 * (0.45 + 0.55 * washProgress),
          beanTintRgb,
          0.16 * washProgress,
          sim.washSeed
        );

        // 2. Calligraphic aroma lines rising gently from the tray
        const [tr, tg, tb] = beanTintRgb;
        ctx.save();
        for (let i = 0; i < 3; i += 1) {
          const baseX = 166 + i * 44;
          const phase = sim.clock * 1.35 + i * 1.7;
          ctx.beginPath();
          ctx.moveTo(baseX, 168);
          for (let s = 1; s <= 12; s += 1) {
            const frac = s / 12;
            const sway = Math.sin(phase - frac * 3.1) * (5 + frac * 7);
            ctx.lineTo(baseX + sway, 168 - frac * 68);
          }
          ctx.strokeStyle = `rgba(${tr}, ${tg}, ${tb}, ${(0.18 - i * 0.02).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();

        // 3. Tumbling roasted coffee beans settling into the stoneware tray
        for (let i = 0; i < sim.beans.length; i += 1) {
          const b = sim.beans[i];
          if (!staticOnly) {
            if (b.delay > 0) {
              b.delay = Math.max(0, b.delay - dt);
              continue;
            }
            if (!b.settled) {
              b.vy += 560 * dt;
              b.x += b.vx * dt;
              b.y += b.vy * dt;
              b.angle += b.vAngle * dt;

              // Gently keep inside tray rim walls
              if (b.x < 130) {
                b.x = 130;
                b.vx = Math.abs(b.vx) * 0.5;
              } else if (b.x > 290) {
                b.x = 290;
                b.vx = -Math.abs(b.vx) * 0.5;
              }

              if (b.y >= b.targetY) {
                b.y = b.targetY;
                b.vy = -b.vy * 0.32;
                b.vx *= 0.62;
                b.vAngle *= 0.55;
                b.bounces += 1;
                if (b.bounces >= 3 || Math.abs(b.vy) < 26) {
                  b.settled = true;
                  b.vy = 0;
                  b.vx = 0;
                  b.vAngle = 0;
                }
              }
            }
          }

          drawCoffeeBean(
            ctx,
            b.x,
            b.y,
            b.size,
            b.size * 0.66,
            b.angle,
            sim.roastColorCurrent,
            darkness
          );
        }
      } else if (step === 'roast') {
        // 1. Ambient roast ink wash behind drum
        const [rr, rg, rb] = sim.roastColorCurrent;
        drawWatercolorWash(
          ctx,
          210,
          126,
          104,
          86,
          [Math.round(rr), Math.round(rg), Math.round(rb)],
          0.11 + roast.smokeDensity * 0.08,
          sim.washSeed
        );

        // 2. Sweeping heat-wave across the stage on roast changes
        if (!staticOnly && sim.heatWaveAge < 0.72) {
          const wp = sim.heatWaveAge / 0.72;
          const waveX = lerp(40, 390, easeOutCubic(wp));
          const waveAlpha = Math.sin(wp * Math.PI) * 0.32;
          const heatGrad = ctx.createLinearGradient(waveX - 64, 0, waveX + 42, 0);
          heatGrad.addColorStop(0, 'rgba(200, 55, 45, 0)');
          heatGrad.addColorStop(0.55, `rgba(200, 55, 45, ${waveAlpha.toFixed(4)})`);
          heatGrad.addColorStop(1, 'rgba(200, 55, 45, 0)');
          ctx.fillStyle = heatGrad;
          ctx.fillRect(waveX - 64, 34, 106, 178);

          // Concentric thermal ripple ring from drum center
          ctx.save();
          ctx.strokeStyle = `rgba(200, 55, 45, ${(waveAlpha * 0.95).toFixed(4)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(210, 124, 52 + easeOutCubic(wp) * 74, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 3. Continuous 2D Canvas ink-smoke wisps scaled by roast.smokeDensity
        if (!staticOnly) {
          const spawnRate = 3.2 + roast.smokeDensity * 10.5;
          if (Math.random() < spawnRate * dt) {
            sim.smokeWisps.push({
              x: 210 + (Math.random() - 0.5) * 20,
              y: 44,
              vx: (Math.random() - 0.5) * 14,
              vy: -24 - Math.random() * 24,
              age: 0,
              maxAge: 1.4 + Math.random() * 1.1,
              radius: 7 + Math.random() * (8 + roast.smokeDensity * 10),
              phase: Math.random() * Math.PI * 2,
              sway: 10 + Math.random() * 14,
            });
          }

          const nextSmoke: SmokeWisp[] = [];
          for (let i = 0; i < sim.smokeWisps.length; i += 1) {
            const w = sim.smokeWisps[i];
            w.age += dt;
            if (w.age >= w.maxAge) continue;
            nextSmoke.push(w);

            const p = w.age / w.maxAge;
            w.x += (w.vx + Math.sin(w.age * 3 + w.phase) * w.sway) * dt;
            w.y += w.vy * dt;

            const rad = w.radius * (0.7 + p * 1.65);
            const alpha =
              Math.sin(p * Math.PI) * (0.07 + roast.smokeDensity * 0.16);
            const g = ctx.createRadialGradient(w.x, w.y, 1, w.x, w.y, rad);
            g.addColorStop(0, `rgba(17, 18, 20, ${alpha.toFixed(4)})`);
            g.addColorStop(1, 'rgba(17, 18, 20, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(w.x, w.y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          sim.smokeWisps = nextSmoke.slice(-42);
        }

        // 4. Rotating trio of detailed hand-inked coffee beans inside drum
        if (!staticOnly) {
          const heatBoost = sim.heatWaveAge < 0.7 ? 2.4 * (1 - sim.heatWaveAge / 0.7) : 0;
          sim.roastAngle += (0.82 + roast.smokeDensity * 0.45 + heatBoost) * dt;
        }

        // Subtle curved tumbling vane arcs inside drum
        ctx.save();
        ctx.translate(210, 124);
        ctx.rotate(sim.roastAngle * 0.6);
        ctx.strokeStyle = 'rgba(17, 18, 20, 0.16)';
        ctx.lineWidth = 1.25;
        for (let v = 0; v < 3; v += 1) {
          const a = (v / 3) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(0, 0, 44, a, a + 0.72);
          ctx.stroke();
        }
        ctx.restore();

        for (let i = 0; i < 3; i += 1) {
          const orbitAngle = sim.roastAngle + (i / 3) * Math.PI * 2;
          const bx = 210 + Math.cos(orbitAngle) * 26;
          const by = 124 + Math.sin(orbitAngle) * 24;
          drawCoffeeBean(
            ctx,
            bx,
            by,
            15.5,
            10.6,
            orbitAngle + Math.PI * 0.35,
            sim.roastColorCurrent,
            darkness
          );
        }

        // 5. Crackling vermilion ember sparks
        if (!staticOnly) {
          if (Math.random() < (1.2 + roast.smokeDensity * 3.8) * dt) {
            sim.embers.push({
              x: 210 + (Math.random() - 0.5) * 44,
              y: 204,
              vx: (Math.random() - 0.5) * 32,
              vy: -36 - Math.random() * 44,
              age: 0,
              maxAge: 0.48 + Math.random() * 0.42,
              size: 1.2 + Math.random() * 1.6,
            });
          }

          const nextEmbers: EmberSpark[] = [];
          for (let i = 0; i < sim.embers.length; i += 1) {
            const e = sim.embers[i];
            e.age += dt;
            if (e.age >= e.maxAge) continue;
            nextEmbers.push(e);

            e.x += e.vx * dt;
            e.y += e.vy * dt;
            e.vx *= Math.pow(0.28, dt);
            const p = e.age / e.maxAge;
            const alpha = (1 - p) * 0.92;

            ctx.fillStyle = `rgba(200, 55, 45, ${alpha.toFixed(4)})`;
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.size * (1 - p * 0.45), 0, Math.PI * 2);
            ctx.fill();
          }
          sim.embers = nextEmbers.slice(-36);
        }
      } else {
        // 'coffee' step: wash dissolve, trailing ink droplets, and live vessel physics
        const washProgress = staticOnly ? 1 : easeOutCubic(Math.min(1, sim.washAge / 0.7));
        drawWatercolorWash(
          ctx,
          210,
          132,
          118 * (0.52 + 0.48 * washProgress),
          78 * (0.52 + 0.48 * washProgress),
          beanTintRgb,
          0.12 * washProgress,
          sim.washSeed
        );

        // Quick wash dissolve ghost from previous vessel change
        if (!staticOnly && sim.dissolveAge < 0.38) {
          const dp = sim.dissolveAge / 0.38;
          drawWatercolorWash(
            ctx,
            210,
            128,
            88 + dp * 64,
            64 + dp * 44,
            [17, 18, 20],
            (1 - dp) * 0.16,
            sim.washSeed + 2.4
          );
        }

        // Trailing fountain-pen droplets from vessel sketch morph
        if (!staticOnly && sim.nibDroplets.length > 0) {
          const nextDrops: NibDroplet[] = [];
          for (let i = 0; i < sim.nibDroplets.length; i += 1) {
            const d = sim.nibDroplets[i];
            d.age += dt;
            if (d.age >= d.maxAge) continue;
            nextDrops.push(d);

            d.vx *= Math.pow(0.08, dt);
            d.vy *= Math.pow(0.08, dt);
            d.x += d.vx * dt;
            d.y += d.vy * dt;

            const fade = 1 - d.age / d.maxAge;
            ctx.fillStyle = `rgba(17, 18, 20, ${(fade * 0.46).toFixed(4)})`;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
            ctx.fill();
          }
          sim.nibDroplets = nextDrops;
        }

        // Method-specific live liquid & ink bead accents
        const [rr, rg, rb] = sim.roastColorCurrent;
        if (sel.coffeeType === 'pourover') {
          // Ribbed server coffee level + meniscus wave
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(195, 184);
          for (let x = 195; x <= 277; x += 4) {
            const wave = Math.sin((x - 195) * 0.12 + sim.clock * 3.4) * 1.6;
            ctx.lineTo(x, 184 + wave);
          }
          ctx.lineTo(281, 203);
          ctx.quadraticCurveTo(280, 214, 236, 214);
          ctx.quadraticCurveTo(192, 214, 191, 203);
          ctx.closePath();
          ctx.fillStyle = `rgba(${Math.round(rr)}, ${Math.round(rg)}, ${Math.round(rb)}, 0.86)`;
          ctx.fill();
          ctx.restore();

          // Thin pouring arc from kettle spout to dripper bed
          ctx.save();
          ctx.strokeStyle = 'rgba(17, 18, 20, 0.48)';
          ctx.lineWidth = 1.65;
          ctx.beginPath();
          ctx.moveTo(232, 76);
          ctx.quadraticCurveTo(239, 86, 236 + Math.sin(sim.clock * 2.6) * 4, 108);
          ctx.stroke();
          ctx.restore();

          // Hanging glossy ink bead detaching from V60 cone tip
          if (!staticOnly) {
            sim.dropPhase = (sim.dropPhase + dt * 0.72) % 1;
          }
          const dp = staticOnly ? 0.45 : sim.dropPhase;
          if (dp < 0.56) {
            const swell = dp / 0.56;
            ctx.fillStyle = '#111214';
            ctx.beginPath();
            ctx.ellipse(236, 141 + swell * 4.5, 2.2 + swell * 1.3, 3.2 + swell * 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const fall = (dp - 0.56) / 0.44;
            const dy = lerp(146, 184, fall * fall);
            ctx.fillStyle = '#111214';
            ctx.beginPath();
            ctx.ellipse(236, dy, 2.6, 4.4, 0, 0, Math.PI * 2);
            ctx.fill();
            if (fall > 0.82) {
              const rp = (fall - 0.82) / 0.18;
              ctx.strokeStyle = `rgba(247, 246, 242, ${(1 - rp) * 0.65})`;
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.ellipse(236, 184, 4 + rp * 18, 1.8 + rp * 4, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        } else if (sel.coffeeType === 'espresso') {
          // Twin viscous espresso streams into demitasse
          const wobble = Math.sin(sim.clock * 8) * 0.6;
          ctx.save();
          ctx.strokeStyle = `rgb(${Math.round(rr)}, ${Math.round(rg)}, ${Math.round(rb)})`;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(195, 114);
          ctx.quadraticCurveTo(197 + wobble, 132, 199, 147);
          ctx.moveTo(225, 114);
          ctx.quadraticCurveTo(223 - wobble, 132, 221, 147);
          ctx.stroke();

          // Crema wash in demitasse rim
          ctx.fillStyle = `rgba(${Math.round(lerp(rr, 148, 0.32))}, ${Math.round(lerp(rg, 96, 0.32))}, ${Math.round(lerp(rb, 56, 0.32))}, 0.72)`;
          ctx.beginPath();
          ctx.ellipse(210, 148, 36, 5.2, 0, 0, Math.PI * 2);
          ctx.fill();

          // Gentle rising espresso vapor threads
          for (let i = 0; i < 2; i += 1) {
            const sx = 198 + i * 24;
            ctx.beginPath();
            ctx.moveTo(sx, 140);
            ctx.bezierCurveTo(
              sx - 6,
              128,
              sx + Math.sin(sim.clock * 2 + i) * 7,
              116,
              sx,
              104
            );
            ctx.strokeStyle = 'rgba(17, 18, 20, 0.16)';
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
          ctx.restore();
        } else if (sel.coffeeType === 'flatwhite') {
          // Dark espresso canvas inside tulip cup rim
          ctx.save();
          ctx.fillStyle = `rgba(${Math.round(rr)}, ${Math.round(rg)}, ${Math.round(rb)}, 0.88)`;
          ctx.beginPath();
          ctx.ellipse(192, 145, 58, 8.6, 0, 0, Math.PI * 2);
          ctx.fill();

          // Paper-white milk pour stream from pitcher into tulip cup
          const sway = Math.sin(sim.clock * 3.1) * 5;
          ctx.strokeStyle = '#f7f6f2';
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(246, 102);
          ctx.quadraticCurveTo(234, 126, 204 + sway * 0.4, 145);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(17, 18, 20, 0.42)';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // Paper-white emerging rosetta leaf petals
          const pulse = 0.92 + Math.sin(sim.clock * 2.2) * 0.08;
          ctx.fillStyle = '#f7f6f2';
          ctx.beginPath();
          ctx.ellipse(186, 145, 16 * pulse, 3.6 * pulse, -0.06, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(196, 145, 10 * pulse, 2.8 * pulse, 0.06, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          // Kyoto Cold Drip: slow suspended drop + miniature ink bloom around ice
          ctx.save();
          ctx.fillStyle = `rgba(${Math.round(rr)}, ${Math.round(rg)}, ${Math.round(rb)}, 0.24)`;
          ctx.beginPath();
          ctx.moveTo(176, 174);
          ctx.lineTo(244, 174);
          ctx.lineTo(247, 206);
          ctx.quadraticCurveTo(246, 211, 210, 211);
          ctx.quadraticCurveTo(174, 211, 173, 206);
          ctx.closePath();
          ctx.fill();

          if (!staticOnly) {
            const prevPhase = sim.dropPhase;
            sim.dropPhase = (sim.dropPhase + dt * 0.56) % 1;
            if (prevPhase > sim.dropPhase) {
              sim.plumes.push({
                x: 210,
                y: 175,
                age: 0,
                maxAge: 1.85,
                seed: Math.random() * 6.28,
              });
            }
          }

          const dp = staticOnly ? 0.48 : sim.dropPhase;
          if (dp < 0.62) {
            const s = dp / 0.62;
            ctx.fillStyle = '#111214';
            ctx.beginPath();
            ctx.ellipse(210, 136 + s * 4, 2 + s * 1.4, 3 + s * 2.4, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const fall = (dp - 0.62) / 0.38;
            const dy = lerp(141, 175, fall * fall);
            ctx.fillStyle = '#111214';
            ctx.beginPath();
            ctx.ellipse(210, dy, 2.5, 4.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Miniature ink diffusion plumes blooming downward around the ice
          const nextPlumes: MiniPlume[] = [];
          for (let i = 0; i < sim.plumes.length; i += 1) {
            const pl = sim.plumes[i];
            if (!staticOnly) pl.age += dt;
            if (pl.age >= pl.maxAge) continue;
            nextPlumes.push(pl);
            const p = pl.age / pl.maxAge;
            const alpha = (1 - p) * 0.55;
            for (let b = -1; b <= 1; b += 1) {
              ctx.beginPath();
              ctx.moveTo(pl.x, pl.y);
              ctx.bezierCurveTo(
                pl.x + b * (8 + p * 14),
                pl.y + p * 12,
                pl.x + Math.sin(pl.seed + b) * (10 + p * 16),
                pl.y + p * 22,
                pl.x + b * (14 + p * 18),
                pl.y + p * 31
              );
              ctx.strokeStyle = `rgba(17, 18, 20, ${alpha.toFixed(4)})`;
              ctx.lineWidth = 2.6 - p * 1.6;
              ctx.lineCap = 'round';
              ctx.stroke();
            }
          }
          sim.plumes = nextPlumes.slice(-6);
          ctx.restore();
        }
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (reducedMotion) {
        drawFrame(0, true);
        rafId = null;
        return;
      }
      const dt =
        lastNow === 0
          ? 0.016
          : Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      drawFrame(dt, false);
      rafId = requestAnimationFrame(tick);
    };

    syncCanvasSize();

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
      if (reducedMotion) {
        drawFrame(0, true);
      }
    });
    resizeObserver.observe(container);

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        drawFrame(0, true);
      } else if (rafId === null) {
        lastNow = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    mediaQuery.addEventListener('change', handleMotionChange);

    drawStaticRef.current = () => {
      drawFrame(0, true);
    };

    if (reducedMotion) {
      drawFrame(0, true);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      resizeObserver.disconnect();
      mediaQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  // Re-draw static frame in reduced-motion mode whenever selection or step changes
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    drawStaticRef.current();
  }, [activeStep, selection.bean, selection.roast, selection.coffeeType, changeToken]);

  const bean = getBean(selection.bean);
  const roast = getRoast(selection.roast);
  const coffee = getCoffeeType(selection.coffeeType);

  const svgKey =
    activeStep === 'beans'
      ? `beans-${selection.bean}-${changeToken}`
      : activeStep === 'roast'
        ? `roast-${activeStep}`
        : `coffee-${selection.coffeeType}-${changeToken}`;

  const stageDescription =
    activeStep === 'beans'
      ? `${bean.name} botanical harvest and ${roast.name.toLowerCase()} roast beans settling into stoneware tray`
      : activeStep === 'roast'
        ? `${roast.name} roast drum at ${roast.tempRange} with tumbling beans and sumi smoke`
        : `${coffee.name} calligraphic ink vessel illustration`;

  return (
    <div
      ref={containerRef}
      className="ink-vessel-preview"
      role="img"
      aria-label={stageDescription}
    >
      <canvas
        ref={canvasRef}
        className="ink-vessel-canvas"
        aria-hidden="true"
      />
      <div className="ink-vessel-svg-layer" aria-hidden="true">
        <svg
          key={svgKey}
          className="ink-vessel-svg"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="xMidYMid meet"
        >
          {activeStep === 'beans' ? (
            <BotanicalBeansSvg beanId={selection.bean} />
          ) : activeStep === 'roast' ? (
            <RoasterDrumSvg roastId={selection.roast} />
          ) : (
            <VesselSketchSvg coffeeType={selection.coffeeType} />
          )}
        </svg>
      </div>
    </div>
  );
}

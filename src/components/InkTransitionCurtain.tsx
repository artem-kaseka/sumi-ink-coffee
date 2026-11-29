import { useEffect, useRef, useState } from 'react';
import type { InkTransitionCurtainProps } from '../types/coffee';
import '../styles/ink-animations.css';

interface ActiveSweep {
  id: number;
  direction: 'forward' | 'backward';
  tint: string;
}

export function InkTransitionCurtain({
  transitionKey,
  direction,
  tint,
}: InkTransitionCurtainProps) {
  const prevKeyRef = useRef<string>(transitionKey);
  const sweepIdRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const [activeSweep, setActiveSweep] = useState<ActiveSweep | null>(null);

  useEffect(() => {
    if (transitionKey === prevKeyRef.current) {
      return;
    }
    prevKeyRef.current = transitionKey;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setActiveSweep(null);
      return;
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    sweepIdRef.current += 1;
    const nextSweep: ActiveSweep = {
      id: sweepIdRef.current,
      direction,
      tint: tint || '#111214',
    };
    setActiveSweep(nextSweep);

    timerRef.current = window.setTimeout(() => {
      setActiveSweep((current) =>
        current && current.id === nextSweep.id ? null : current
      );
      timerRef.current = null;
    }, 410);
  }, [transitionKey, direction, tint]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!activeSweep) {
    return null;
  }

  const sweepTint = activeSweep.tint;
  const isBackward = activeSweep.direction === 'backward';

  return (
    <div className="ink-transition-curtain" aria-hidden="true">
      <svg
        key={activeSweep.id}
        className={`ink-curtain-svg ${
          isBackward ? 'ink-curtain-svg--backward' : 'ink-curtain-svg--forward'
        }`}
        viewBox="0 0 800 320"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`ink-wash-${activeSweep.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={sweepTint} stopOpacity="0" />
            <stop offset="22%" stopColor={sweepTint} stopOpacity="0.16" />
            <stop offset="68%" stopColor="#111214" stopOpacity="0.34" />
            <stop offset="90%" stopColor={sweepTint} stopOpacity="0.22" />
            <stop offset="100%" stopColor={sweepTint} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`ink-core-${activeSweep.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={sweepTint} stopOpacity="0" />
            <stop offset="18%" stopColor={sweepTint} stopOpacity="0.32" />
            <stop offset="56%" stopColor="#111214" stopOpacity="0.54" />
            <stop offset="86%" stopColor="#111214" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#111214" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g transform={isBackward ? 'translate(800 0) scale(-1 1)' : undefined}>
          {/* Broad translucent watercolor under-wash */}
          <path
            d="M 12 42 C 148 22, 310 14, 512 24 C 632 30, 728 36, 788 54 C 770 102, 792 162, 774 226 C 760 272, 718 294, 622 298 C 446 306, 224 292, 42 276 C 18 232, 8 136, 12 42 Z"
            fill={`url(#ink-wash-${activeSweep.id})`}
          />

          {/* Primary bold dry-brush sumi stroke with split bristle ends */}
          <path
            d="M 38 112 C 186 86, 366 78, 560 92 C 662 100, 738 114, 786 130 C 756 144, 776 164, 742 178 C 770 192, 738 214, 694 224 C 520 248, 304 240, 96 226 C 58 218, 22 204, 48 186 C 18 172, 46 154, 24 138 C 44 128, 28 118, 38 112 Z"
            fill={`url(#ink-core-${activeSweep.id})`}
          />

          {/* Upper calligraphic flying-white bristle streak */}
          <path
            d="M 94 64 C 244 48, 434 46, 616 62 C 686 68, 740 78, 770 88 C 710 88, 618 76, 488 74 C 330 72, 198 78, 84 82 C 74 74, 82 68, 94 64 Z"
            fill={sweepTint}
            fillOpacity="0.28"
          />

          {/* Lower crisp dry-brush accent stroke */}
          <path
            d="M 118 256 C 280 264, 468 268, 648 252 C 700 248, 734 242, 756 236 C 696 258, 566 276, 396 278 C 254 280, 152 270, 98 262 C 102 258, 110 256, 118 256 Z"
            fill="#111214"
            fillOpacity="0.24"
          />

          {/* Fine trailing ink nib-flick splatters */}
          <circle cx="96" cy="96" r="3.2" fill={sweepTint} fillOpacity="0.34" />
          <circle cx="138" cy="242" r="2.4" fill="#111214" fillOpacity="0.32" />
          <circle cx="64" cy="166" r="2.8" fill="#111214" fillOpacity="0.28" />
          <circle cx="182" cy="54" r="1.9" fill={sweepTint} fillOpacity="0.3" />
          <circle cx="718" cy="102" r="2.2" fill="#111214" fillOpacity="0.26" />
          <circle cx="684" cy="264" r="2.6" fill={sweepTint} fillOpacity="0.26" />
        </g>
      </svg>
    </div>
  );
}

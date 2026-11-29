import { useState, type MouseEvent } from 'react';

export interface HeroSectionProps {
  onBeginBrew: (x: number, y: number) => void;
}

export function HeroSection({ onBeginBrew }: HeroSectionProps) {
  const [branchImgFailed, setBranchImgFailed] = useState(false);

  const handleCtaClick = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const hasPointer = event.clientX !== 0 || event.clientY !== 0;
    const x = hasPointer ? event.clientX : rect.left + rect.width / 2;
    const y = hasPointer ? event.clientY : rect.top + rect.height / 2;
    onBeginBrew(x, y);
  };

  return (
    <section id="top" className="hero-section" aria-labelledby="hero-heading">
      <div className="hero-atmosphere" aria-hidden="true">
        {!branchImgFailed && (
          <div className="hero-branch-wrap">
            <img
              src={`${import.meta.env.BASE_URL}images/hero-branch.png`}
              alt=""
              className="hero-branch-img"
              decoding="async"
              onError={() => setBranchImgFailed(true)}
            />
          </div>
        )}

        <svg
          className="hero-ink-strokes"
          viewBox="0 0 1200 580"
          preserveAspectRatio="xMaxYMin slice"
          focusable="false"
        >
          <path
            className="hero-stroke-wash"
            d="M 730 -24 C 815 92, 920 148, 1086 186 C 1152 201, 1184 226, 1228 262"
            fill="none"
            stroke="currentColor"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            className="hero-stroke-fine"
            d="M 672 418 C 804 388, 956 392, 1138 350"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {branchImgFailed && (
            <g className="hero-fallback-branch">
              <path
                d="M 1210 18 C 1072 64, 962 128, 842 224 C 804 254, 766 276, 718 294"
                fill="none"
                stroke="currentColor"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <path
                d="M 974 122 C 942 84, 892 78, 862 104 C 906 122, 944 134, 974 122 Z"
                fill="currentColor"
                opacity="0.22"
              />
              <path
                d="M 886 188 C 858 228, 864 268, 902 284 C 918 242, 912 210, 886 188 Z"
                fill="currentColor"
                opacity="0.18"
              />
              <circle cx="816" cy="244" r="6" fill="currentColor" opacity="0.28" />
              <circle cx="802" cy="252" r="4.5" fill="currentColor" opacity="0.2" />
            </g>
          )}
          <circle cx="1096" cy="316" r="2.5" fill="currentColor" opacity="0.24" />
          <circle cx="1114" cy="326" r="1.5" fill="currentColor" opacity="0.18" />
        </svg>
      </div>

      <div className="editorial-container hero-inner">
        <div className="hero-content">
          <h1 id="hero-heading" className="hero-title">
            Craft your cup in black ink
          </h1>
          <p className="hero-copy">
            Pick single-origin beans, dial the roast, choose your brew method,
            and watch every drop unfold.
          </p>
          <button
            type="button"
            className="hero-cta"
            onClick={handleCtaClick}
          >
            <span>Begin brewing</span>
            <svg
              className="hero-cta-arrow"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M8 3.25V12.25M8 12.25L4.25 8.5M8 12.25L11.75 8.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="editorial-container" aria-hidden="true">
        <div className="hero-bottom-rule" />
      </div>
    </section>
  );
}

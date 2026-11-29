import { useRef } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { ROASTS, getRoast } from '../data/coffeeData';
import type { InkBurstEvent, RoastId, RoastOption } from '../types/coffee';

export interface RoastSelectorProps {
  selectedRoast: RoastId;
  onSelect: (roastId: RoastId) => void;
  onBurst: (burst: Omit<InkBurstEvent, 'id'>) => void;
}

function InkBeanSwatch({ color, isActive }: { color: string; isActive: boolean }) {
  return (
    <svg
      className={`roast-bean-swatch${isActive ? ' is-active' : ''}`}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M 10.6 2.6 C 14.9 2.9 17.4 6.5 16.8 11.1 C 16.2 15.3 13 17.7 9.1 17.4 C 5 17 2.6 13.4 3.3 8.9 C 3.9 4.7 6.9 2.3 10.6 2.6 Z"
        fill={color}
      />
      <path
        d="M 10.8 3.6 C 9.2 6.8 11.5 11.8 9.2 16.4"
        stroke="var(--paper)"
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

export function RoastSelector({ selectedRoast, onSelect, onBurst }: RoastSelectorProps) {
  const segmentRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(
    0,
    ROASTS.findIndex((roast) => roast.id === selectedRoast)
  );
  const activeRoast = getRoast(selectedRoast);

  const triggerSelect = (
    roast: RoastOption,
    element: HTMLButtonElement | null,
    clientX?: number,
    clientY?: number
  ) => {
    const rect = element?.getBoundingClientRect();
    const hasPointerCoords =
      typeof clientX === 'number' &&
      typeof clientY === 'number' &&
      (clientX !== 0 || clientY !== 0);

    const burstX = hasPointerCoords
      ? clientX
      : rect
        ? rect.left + rect.width * 0.5
        : window.innerWidth * 0.5;
    const burstY = hasPointerCoords
      ? clientY
      : rect
        ? rect.top + rect.height * 0.5
        : window.innerHeight * 0.5;

    onBurst({
      kind: 'roast',
      x: burstX,
      y: burstY,
      tint: roast.beanColor,
    });

    if (roast.id !== selectedRoast) {
      onSelect(roast.id);
    }
  };

  const handleClick = (roast: RoastOption, event: MouseEvent<HTMLButtonElement>) => {
    triggerSelect(roast, event.currentTarget, event.clientX, event.clientY);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % ROASTS.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + ROASTS.length) % ROASTS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = ROASTS.length - 1;
    }

    if (nextIndex !== -1) {
      event.preventDefault();
      const nextRoast = ROASTS[nextIndex];
      const targetEl = segmentRefs.current[nextIndex];
      targetEl?.focus();
      triggerSelect(nextRoast, targetEl);
    }
  };

  const indicatorStyle: CSSProperties = {
    transform: `translateX(${activeIndex * 100}%)`,
    backgroundColor: activeRoast.washColor,
  };

  return (
    <div className="roast-selector">
      <div className="roast-rail" role="radiogroup" aria-label="Roast level">
        <span className="roast-rail-wash" style={indicatorStyle} aria-hidden="true">
          <span
            className="roast-rail-rule"
            style={{ backgroundColor: activeRoast.beanColor }}
          />
        </span>

        {ROASTS.map((roast, index) => {
          const isSelected = roast.id === selectedRoast;

          return (
            <button
              key={roast.id}
              ref={(el) => {
                segmentRefs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              tabIndex={isSelected ? 0 : -1}
              className={`roast-segment${isSelected ? ' is-selected' : ''}`}
              onClick={(event) => handleClick(roast, event)}
              onKeyDown={(event) => handleKeyDown(index, event)}
            >
              <InkBeanSwatch color={roast.beanColor} isActive={isSelected} />
              <span className="roast-segment-label">{roast.name}</span>
            </button>
          );
        })}
      </div>

      <div key={activeRoast.id} className="roast-detail" aria-live="polite">
        <div className="roast-detail-head">
          <p className="roast-detail-finish">{activeRoast.finish}</p>
          <p className="roast-detail-temp tabular">{activeRoast.tempRange}</p>
        </div>

        <p className="roast-detail-desc">{activeRoast.description}</p>

        <div className="roast-swatches" aria-hidden="true">
          {ROASTS.map((roast) => {
            const isActive = roast.id === activeRoast.id;
            return (
              <span
                key={roast.id}
                className={`roast-swatch-mark${isActive ? ' is-active' : ''}`}
              >
                <span
                  className="roast-swatch-drop"
                  style={{ backgroundColor: roast.beanColor }}
                />
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

import { useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { COFFEE_TYPES } from '../data/coffeeData';
import type { CoffeeTypeId, CoffeeTypeOption, InkBurstEvent } from '../types/coffee';

export interface CoffeeTypeSelectorProps {
  selectedCoffee: CoffeeTypeId;
  beanPriceDelta: number;
  onSelect: (coffeeId: CoffeeTypeId) => void;
  onBurst: (burst: Omit<InkBurstEvent, 'id'>) => void;
}

interface LocalRipple {
  coffeeId: CoffeeTypeId;
  x: number;
  y: number;
  key: number;
}

function VesselIcon({ id, isSelected }: { id: CoffeeTypeId; isSelected: boolean }) {
  const svgClass = `coffee-vessel-svg${isSelected ? ' is-selected' : ''}`;

  if (id === 'pourover') {
    return (
      <svg className={svgClass} viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <path
          className="vessel-stroke"
          d="M 10 9 L 34 9 L 24.5 22.5 L 19.5 22.5 Z"
          pathLength={100}
        />
        <path
          className="vessel-stroke vessel-stroke-detail"
          d="M 16 11.5 L 20.5 19.5 M 23 11.5 L 25.5 17.5"
          pathLength={100}
        />
        <path
          className="vessel-stroke"
          d="M 16.5 23.5 L 27.5 23.5 L 31.5 36.5 C 31.8 37.8 30.8 39 29.2 39 L 14.8 39 C 13.2 39 12.2 37.8 12.5 36.5 Z"
          pathLength={100}
        />
        <path
          className="vessel-stroke vessel-stroke-detail"
          d="M 14.5 33.5 C 18.5 32.3 25.5 34.7 29.5 33.4"
          pathLength={100}
        />
        <circle className="vessel-accent-dot" cx="22" cy="27.2" r="1.8" />
      </svg>
    );
  }

  if (id === 'espresso') {
    return (
      <svg className={svgClass} viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <path
          className="vessel-stroke"
          d="M 6.5 12 L 19 12 M 19 9.5 L 32.5 9.5 L 30.8 15.5 L 20.7 15.5 Z"
          pathLength={100}
        />
        <path
          className="vessel-stroke vessel-stroke-detail"
          d="M 23.2 15.5 L 23.2 19.8 M 28.3 15.5 L 28.3 19.8"
          pathLength={100}
        />
        <path
          className="vessel-stroke"
          d="M 16 23 L 35.5 23 L 33.6 33.5 C 32.8 36.2 29.8 37.5 25.8 37.5 C 21.8 37.5 18.7 36.2 17.9 33.5 Z"
          pathLength={100}
        />
        <path
          className="vessel-stroke vessel-stroke-detail"
          d="M 35 25.5 C 39.2 25.5 39.2 31.5 34 31.5 M 13.5 39.2 L 37.5 39.2"
          pathLength={100}
        />
        <path
          className="vessel-accent-stroke"
          d="M 20.5 26.2 C 23.2 25.2 28.2 27.1 31 26"
          pathLength={100}
        />
      </svg>
    );
  }

  if (id === 'flatwhite') {
    return (
      <svg className={svgClass} viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <path
          className="vessel-stroke"
          d="M 9.5 15.5 L 31.5 15.5 L 30 29.2 C 29.2 34.4 25.4 37.2 20.5 37.2 C 15.6 37.2 11.8 34.4 11 29.2 Z"
          pathLength={100}
        />
        <path
          className="vessel-stroke vessel-stroke-detail"
          d="M 31.2 18.8 C 36.8 18.8 36.8 27.5 30.2 27.5 M 10 39.2 L 32 39.2"
          pathLength={100}
        />
        <path
          className="vessel-accent-stroke"
          d="M 20.5 12.2 C 20.5 12.2 16.2 11.2 15.8 8.4 C 18.6 8.3 20.5 10.2 20.5 12.2 Z M 20.5 12.2 C 20.5 12.2 24.8 11.2 25.2 8.4 C 22.4 8.3 20.5 10.2 20.5 12.2 Z"
          pathLength={100}
        />
      </svg>
    );
  }

  return (
    <svg className={svgClass} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <path
        className="vessel-stroke"
        d="M 11 7 L 33 7 M 13.5 7 L 13.5 38.8 M 30.5 7 L 30.5 38.8 M 10 38.8 L 34 38.8"
        pathLength={100}
      />
      <path
        className="vessel-stroke vessel-stroke-detail"
        d="M 18 10.2 L 26 10.2 L 24 18.2 L 20 18.2 Z"
        pathLength={100}
      />
      <path
        className="vessel-stroke"
        d="M 17.5 27 L 26.5 27 L 28.2 36.5 L 15.8 36.5 Z"
        pathLength={100}
      />
      <circle className="vessel-accent-dot" cx="22" cy="22.6" r="1.8" />
    </svg>
  );
}

export function CoffeeTypeSelector({
  selectedCoffee,
  beanPriceDelta,
  onSelect,
  onBurst,
}: CoffeeTypeSelectorProps) {
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [ripple, setRipple] = useState<LocalRipple | null>(null);

  const triggerSelect = (
    coffee: CoffeeTypeOption,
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
        ? rect.left + rect.width * 0.25
        : window.innerWidth * 0.5;
    const burstY = hasPointerCoords
      ? clientY
      : rect
        ? rect.top + rect.height * 0.5
        : window.innerHeight * 0.5;

    if (rect) {
      setRipple({
        coffeeId: coffee.id,
        x: Math.max(0, Math.min(rect.width, burstX - rect.left)),
        y: Math.max(0, Math.min(rect.height, burstY - rect.top)),
        key: Date.now() + Math.random(),
      });
    }

    onBurst({
      kind: 'coffee',
      x: burstX,
      y: burstY,
    });

    if (coffee.id !== selectedCoffee) {
      onSelect(coffee.id);
    }
  };

  const handleClick = (coffee: CoffeeTypeOption, event: MouseEvent<HTMLButtonElement>) => {
    triggerSelect(coffee, event.currentTarget, event.clientX, event.clientY);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let nextIndex = -1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (index + 1) % COFFEE_TYPES.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + COFFEE_TYPES.length) % COFFEE_TYPES.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = COFFEE_TYPES.length - 1;
    }

    if (nextIndex !== -1) {
      event.preventDefault();
      const nextCoffee = COFFEE_TYPES[nextIndex];
      const targetEl = rowRefs.current[nextIndex];
      targetEl?.focus();
      triggerSelect(nextCoffee, targetEl);
    }
  };

  return (
    <div className="coffee-selector" role="radiogroup" aria-label="Brewing method">
      {COFFEE_TYPES.map((coffee, index) => {
        const isSelected = coffee.id === selectedCoffee;
        const totalPrice = (coffee.basePrice + beanPriceDelta).toFixed(2);
        const activeRipple = ripple && ripple.coffeeId === coffee.id ? ripple : null;

        return (
          <button
            key={coffee.id}
            ref={(el) => {
              rowRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            className={`coffee-option${isSelected ? ' is-selected' : ''}`}
            onClick={(event) => handleClick(coffee, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
          >
            {activeRipple ? (
              <span
                key={activeRipple.key}
                className="bean-ink-ripple"
                style={{
                  left: `${activeRipple.x}px`,
                  top: `${activeRipple.y}px`,
                  backgroundColor: 'var(--ink)',
                }}
                aria-hidden="true"
              />
            ) : null}

            <span className="coffee-vessel-wrap">
              <VesselIcon
                key={isSelected ? `${coffee.id}-selected` : coffee.id}
                id={coffee.id}
                isSelected={isSelected}
              />
            </span>

            <span className="coffee-option-body">
              <span className="coffee-option-head">
                <span className="coffee-option-name">{coffee.name}</span>
                <span className="coffee-option-price tabular">${totalPrice}</span>
              </span>
              <span className="coffee-option-tagline">{coffee.tagline}</span>
              <span className="coffee-option-meta">
                <span className="tabular">{coffee.totalBrewLabel}</span>
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                <span className="tabular">{coffee.yieldMl} ml</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

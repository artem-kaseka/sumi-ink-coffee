import { useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { BEANS } from '../data/coffeeData';
import type { BeanId, BeanOption, InkBurstEvent } from '../types/coffee';

export interface BeanSelectorProps {
  selectedBean: BeanId;
  onSelect: (beanId: BeanId) => void;
  onBurst: (burst: Omit<InkBurstEvent, 'id'>) => void;
}

interface LocalRipple {
  beanId: BeanId;
  x: number;
  y: number;
  tint: string;
  key: number;
}

export function BeanSelector({ selectedBean, onSelect, onBurst }: BeanSelectorProps) {
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [ripple, setRipple] = useState<LocalRipple | null>(null);

  const triggerSelect = (
    bean: BeanOption,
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
        beanId: bean.id,
        x: Math.max(0, Math.min(rect.width, burstX - rect.left)),
        y: Math.max(0, Math.min(rect.height, burstY - rect.top)),
        tint: bean.inkTint,
        key: Date.now() + Math.random(),
      });
    }

    onBurst({
      kind: 'bean',
      x: burstX,
      y: burstY,
      tint: bean.inkTint,
    });

    if (bean.id !== selectedBean) {
      onSelect(bean.id);
    }
  };

  const handleClick = (bean: BeanOption, event: MouseEvent<HTMLButtonElement>) => {
    triggerSelect(bean, event.currentTarget, event.clientX, event.clientY);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let nextIndex = -1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      nextIndex = (index + 1) % BEANS.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + BEANS.length) % BEANS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = BEANS.length - 1;
    }

    if (nextIndex !== -1) {
      event.preventDefault();
      const nextBean = BEANS[nextIndex];
      const targetEl = rowRefs.current[nextIndex];
      targetEl?.focus();
      triggerSelect(nextBean, targetEl);
    }
  };

  return (
    <div className="bean-selector" role="radiogroup" aria-label="Single-origin beans">
      {BEANS.map((bean, index) => {
        const isSelected = bean.id === selectedBean;
        const activeRipple = ripple && ripple.beanId === bean.id ? ripple : null;

        return (
          <button
            key={bean.id}
            ref={(el) => {
              rowRefs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            tabIndex={isSelected ? 0 : -1}
            className={`bean-option${isSelected ? ' is-selected' : ''}`}
            onClick={(event) => handleClick(bean, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
          >
            {activeRipple ? (
              <span
                key={activeRipple.key}
                className="bean-ink-ripple"
                style={{
                  left: `${activeRipple.x}px`,
                  top: `${activeRipple.y}px`,
                  backgroundColor: activeRipple.tint,
                }}
                aria-hidden="true"
              />
            ) : null}

            <span className="bean-enso-wrap" aria-hidden="true">
              <svg className="bean-enso-svg" viewBox="0 0 36 36" fill="none">
                <path
                  className="bean-enso-guide"
                  d="M 18 4.2 C 25.9 4.2 31.8 10.3 31.6 18.1 C 31.4 25.8 25.3 31.9 17.7 31.7 C 10.1 31.5 4.2 25.2 4.4 17.6 C 4.6 11.4 8.7 6.3 14.3 4.8"
                  pathLength={100}
                />
                <path
                  className="bean-enso-stroke"
                  d="M 18.4 4.1 C 26.2 4.4 32 10.5 31.7 18.2 C 31.4 26 25.2 32 17.5 31.7 C 9.9 31.4 4.1 25.1 4.4 17.4 C 4.7 11.1 9.1 5.9 15.2 4.5"
                  pathLength={100}
                />
                <path
                  className="bean-enso-bristle"
                  d="M 27.6 8.3 C 31.1 11.8 32.4 17.2 30.8 22.3"
                  pathLength={100}
                />
                <circle className="bean-enso-dot" cx="18" cy="18" r="3.6" />
              </svg>
            </span>

            <span className="bean-option-body">
              <span className="bean-option-head">
                <span className="bean-option-name">{bean.name}</span>
                {bean.priceDelta > 0 ? (
                  <span className="bean-option-delta tabular">
                    +${bean.priceDelta.toFixed(2)}
                  </span>
                ) : null}
              </span>
              <span className="bean-option-meta">
                {bean.region}
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                <span className="tabular">{bean.elevation}</span>
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                {bean.process}
              </span>
              <span className="bean-option-notes">{bean.notes}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

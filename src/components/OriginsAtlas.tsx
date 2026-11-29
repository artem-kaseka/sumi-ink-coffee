import { useState, type MouseEvent } from 'react';
import { BEANS } from '../data/coffeeData';
import type { BeanId } from '../types/coffee';

export interface OriginsAtlasProps {
  selectedBean: BeanId;
  onSelectBean: (beanId: BeanId, x: number, y: number) => void;
}

export function OriginsAtlas({ selectedBean, onSelectBean }: OriginsAtlasProps) {
  const [failedImages, setFailedImages] = useState<Partial<Record<BeanId, boolean>>>({});

  const handleSelect = (
    beanId: BeanId,
    event: MouseEvent<HTMLButtonElement>
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const hasPointer = event.clientX !== 0 || event.clientY !== 0;
    const x = hasPointer ? event.clientX : rect.left + rect.width / 2;
    const y = hasPointer ? event.clientY : rect.top + rect.height / 2;
    onSelectBean(beanId, x, y);
  };

  return (
    <section
      id="origins"
      className="origins-section"
      aria-labelledby="origins-heading"
    >
      <div className="editorial-container">
        <div className="section-header">
          <h2 id="origins-heading">Single-origin harvests</h2>
          <p className="section-intro">
            Four seasonal micro-lots sourced from high-altitude washing stations
            and roasted in small batches each week.
          </p>
        </div>

        <ul className="origins-list">
          {BEANS.map((bean, index) => {
            const isSelected = bean.id === selectedBean;
            const isReversed = index % 2 === 1;
            const hasImageError = Boolean(failedImages[bean.id]);

            return (
              <li
                key={bean.id}
                className={`origin-entry${isReversed ? ' origin-entry--reversed' : ''}${
                  isSelected ? ' is-selected' : ''
                }`}
              >
                <figure
                  className={`origin-plate${hasImageError ? ' is-fallback' : ''}`}
                >
                  {!hasImageError ? (
                    <img
                      src={bean.image}
                      alt={`Sumi-e ink botanical study for ${bean.name}`}
                      className="origin-plate-img"
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [bean.id]: true }))
                      }
                    />
                  ) : (
                    <div
                      className="origin-plate-fallback"
                      style={{ color: bean.inkTint }}
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 400 300"
                        className="origin-fallback-svg"
                        focusable="false"
                      >
                        <circle
                          cx="200"
                          cy="150"
                          r="74"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="12"
                          strokeLinecap="round"
                          strokeDasharray="390 75"
                          opacity="0.16"
                        />
                        <path
                          d="M 106 196 C 166 168, 224 134, 294 104"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          opacity="0.34"
                        />
                        <circle
                          cx="232"
                          cy="134"
                          r="5"
                          fill="currentColor"
                          opacity="0.28"
                        />
                        <circle
                          cx="176"
                          cy="166"
                          r="4"
                          fill="currentColor"
                          opacity="0.24"
                        />
                      </svg>
                    </div>
                  )}
                </figure>

                <div className="origin-body">
                  <h3 className="origin-name">{bean.name}</h3>
                  <p className="origin-meta tabular">
                    {bean.region} · {bean.elevation} · {bean.process}
                  </p>
                  <p className="origin-notes">{bean.notes}</p>
                  <p className="origin-story">{bean.story}</p>
                  <button
                    type="button"
                    className="origin-action"
                    aria-pressed={isSelected}
                    onClick={(event) => handleSelect(bean.id, event)}
                  >
                    <span>Brew with this origin</span>
                    <svg
                      className="origin-action-arrow"
                      width="15"
                      height="15"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path
                        d="M3.25 8H12.25M12.25 8L8.5 4.25M12.25 8L8.5 11.75"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

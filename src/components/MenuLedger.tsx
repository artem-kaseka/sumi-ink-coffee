import type { MouseEvent } from 'react';
import { COFFEE_TYPES } from '../data/coffeeData';
import type { CoffeeTypeId } from '../types/coffee';

export interface MenuLedgerProps {
  selectedCoffeeType: CoffeeTypeId;
  onSelectCoffeeType: (coffeeTypeId: CoffeeTypeId, x: number, y: number) => void;
}

export function MenuLedger({
  selectedCoffeeType,
  onSelectCoffeeType,
}: MenuLedgerProps) {
  const handleSelect = (
    coffeeTypeId: CoffeeTypeId,
    event: MouseEvent<HTMLAnchorElement>
  ) => {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const hasPointer = event.clientX !== 0 || event.clientY !== 0;
    const x = hasPointer ? event.clientX : rect.left + rect.width / 2;
    const y = hasPointer ? event.clientY : rect.top + rect.height / 2;
    onSelectCoffeeType(coffeeTypeId, x, y);
  };

  return (
    <section id="menu" className="menu-section" aria-labelledby="menu-heading">
      <div className="editorial-container">
        <div className="section-header">
          <h2 id="menu-heading">Prepared at the bar</h2>
          <p className="section-intro">
            Choose a preparation to load its vessel, grind profile, and brew
            sequence directly into the studio.
          </p>
        </div>

        <ul className="menu-ledger-list">
          {COFFEE_TYPES.map((coffee) => {
            const isSelected = coffee.id === selectedCoffeeType;

            return (
              <li
                key={coffee.id}
                className={`menu-ledger-item${isSelected ? ' is-selected' : ''}`}
              >
                <div className="menu-ledger-row">
                  <h3 className="menu-row-heading">
                    <a
                      href="#studio"
                      className="menu-row-link"
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={(event) => handleSelect(coffee.id, event)}
                    >
                      {coffee.name}
                    </a>
                  </h3>

                  <p className="menu-row-meta tabular">
                    {coffee.vesselName} · {coffee.totalBrewLabel}
                  </p>

                  <p className="menu-row-tagline">{coffee.tagline}</p>

                  <div className="menu-row-price-wrap">
                    <span className="menu-row-price tabular">
                      ${coffee.basePrice.toFixed(2)}
                    </span>
                    <svg
                      className="menu-row-arrow"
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
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

import { useState } from 'react';
import type { MouseEvent } from 'react';
import { computeCupProfile, getBean, getCoffeeType, getRoast } from '../data/coffeeData';
import type { BrewSelection, InkBurstEvent } from '../types/coffee';

export interface OrderTicketProps {
  selection: BrewSelection;
  onBurst: (burst: Omit<InkBurstEvent, 'id'>) => void;
  onBrewAnother: () => void;
}

export function OrderTicket({ selection, onBurst, onBrewAnother }: OrderTicketProps) {
  const selectionKey = `${selection.bean}-${selection.roast}-${selection.coffeeType}`;
  const [prevKey, setPrevKey] = useState(selectionKey);
  const [orderPlaced, setOrderPlaced] = useState(false);

  if (prevKey !== selectionKey) {
    setPrevKey(selectionKey);
    setOrderPlaced(false);
  }

  const bean = getBean(selection.bean);
  const roast = getRoast(selection.roast);
  const coffee = getCoffeeType(selection.coffeeType);
  const profile = computeCupProfile(selection);

  const handlePlaceOrder = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const hasCoords = event.clientX !== 0 || event.clientY !== 0;
    const x = hasCoords ? event.clientX : rect.left + rect.width * 0.5;
    const y = hasCoords ? event.clientY : rect.top + rect.height * 0.5;

    setOrderPlaced(true);
    onBurst({
      kind: 'stamp',
      x,
      y,
      tint: '#C8372D',
      intensity: 1.25,
    });
  };

  const handleBrewAnother = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const hasCoords = event.clientX !== 0 || event.clientY !== 0;
    const x = hasCoords ? event.clientX : rect.left + rect.width * 0.5;
    const y = hasCoords ? event.clientY : rect.top + rect.height * 0.5;

    onBurst({
      kind: 'step',
      x,
      y,
      tint: bean.inkTint,
    });
    onBrewAnother();
  };

  return (
    <aside className="order-ticket" aria-label="Bar order slip">
      <div className="order-ticket-head">
        <div>
          <h3 className="order-ticket-title">Bar preparation slip</h3>
          <p className="order-ticket-subtitle">Tailored to your exact brew parameters</p>
        </div>

        <span
          key={orderPlaced ? 'hanko-confirmed' : 'hanko-ready'}
          className={`order-hanko${orderPlaced ? ' is-confirmed' : ''}`}
          aria-label="Sumi bar seal"
        >
          墨
        </span>
      </div>

      <dl className="order-ledger">
        <div className="order-ledger-row">
          <dt>Origin</dt>
          <dd>{bean.name}</dd>
        </div>
        <div className="order-ledger-row">
          <dt>Roast</dt>
          <dd>
            {roast.name}
            <span className="studio-middot" aria-hidden="true">
              {' '}
              ·{' '}
            </span>
            <span className="tabular">{roast.tempRange}</span>
          </dd>
        </div>
        <div className="order-ledger-row">
          <dt>Method</dt>
          <dd>{coffee.name}</dd>
        </div>
        <div className="order-ledger-row">
          <dt>Grind</dt>
          <dd>{coffee.grindLabel}</dd>
        </div>
        <div className="order-ledger-row">
          <dt>Dose</dt>
          <dd className="tabular">{coffee.doseGrams} g</dd>
        </div>
        <div className="order-ledger-row">
          <dt>Yield</dt>
          <dd className="tabular">{coffee.yieldMl} ml</dd>
        </div>
        <div className="order-ledger-row">
          <dt>Water temp</dt>
          <dd className="tabular">{coffee.tempCelsius} C</dd>
        </div>
        <div className="order-ledger-row">
          <dt>Brew time</dt>
          <dd className="tabular">{coffee.totalBrewLabel}</dd>
        </div>
        <div className="order-ledger-row order-ledger-total">
          <dt>Total price</dt>
          <dd className="tabular">${profile.price}</dd>
        </div>
      </dl>

      <div className="order-ticket-actions">
        {!orderPlaced ? (
          <button
            type="button"
            className="studio-primary-cta"
            onClick={handlePlaceOrder}
          >
            <span className="studio-cta-label">Place bar order</span>
          </button>
        ) : (
          <div className="order-confirmation" role="status" aria-live="polite">
            <p className="order-confirmation-heading">
              <span className="order-confirmation-mark" aria-hidden="true" />
              <span>
                Sent to the bar
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                <span className="tabular">Cup #14</span>
              </span>
            </p>
            <p className="order-confirmation-note">Ready at the counter in a few minutes</p>
          </div>
        )}

        <button
          type="button"
          className="studio-text-action"
          onClick={handleBrewAnother}
        >
          Brew another cup
        </button>
      </div>
    </aside>
  );
}

import { useCallback, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import {
  STUDIO_STEPS,
  computeCupProfile,
  getBean,
  getCoffeeType,
  getRoast,
} from '../data/coffeeData';
import type {
  BeanId,
  BrewSelection,
  BrewStudioProps,
  CoffeeTypeId,
  RoastId,
  StudioStep,
} from '../types/coffee';
import { BeanSelector } from './BeanSelector';
import { CoffeeTypeSelector } from './CoffeeTypeSelector';
import { InkBrewCinema } from './InkBrewCinema';
import { InkTransitionCurtain } from './InkTransitionCurtain';
import { InkVesselPreview } from './InkVesselPreview';
import { OrderTicket } from './OrderTicket';
import { RoastSelector } from './RoastSelector';
import '../styles/studio.css';

const STEP_ORDER: StudioStep[] = ['beans', 'roast', 'coffee', 'brew'];

interface FlavorStrokeProps {
  label: string;
  value: number;
  variant: 'acidity' | 'body' | 'sweetness';
}

function FlavorBrushRow({ label, value, variant }: FlavorStrokeProps) {
  const scale = Math.max(0.08, Math.min(1, value / 100));

  return (
    <div className="flavor-row">
      <span className="flavor-label">{label}</span>
      <span
        className="flavor-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <span className="flavor-guide" aria-hidden="true" />
        <span
          className={`flavor-brush flavor-brush-${variant}`}
          style={{ transform: `scaleX(${scale})` }}
          aria-hidden="true"
        >
          <svg
            className="flavor-brush-svg"
            viewBox="0 0 220 14"
            preserveAspectRatio="none"
          >
            <path d="M 1 6.8 C 12 3.2 44 2.8 92 4.1 C 138 5.2 178 3.6 206 5.4 C 213 5.9 218 6.4 219 7.1 C 214 8.2 204 8.9 190 9.4 C 154 10.6 106 9.5 58 10.4 C 26 11 8 10.2 1 8.4 Z" />
            <path
              className="flavor-brush-bristle"
              d="M 164 4.2 C 184 3.5 202 4.1 216 5.2"
              fill="none"
              strokeWidth="0.9"
            />
          </svg>
        </span>
      </span>
      <span className="flavor-value tabular">{value}</span>
    </div>
  );
}

export function BrewStudio({
  selection,
  onSelectionChange,
  activeStep,
  onStepChange,
  onBurst,
}: BrewStudioProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [prevStep, setPrevStep] = useState<StudioStep>(activeStep);
  const [prevSelection, setPrevSelection] = useState<BrewSelection>(selection);
  const [changeToken, setChangeToken] = useState(0);
  const [lastChanged, setLastChanged] = useState<'bean' | 'roast' | 'coffee' | 'step'>(
    'step'
  );
  const [stepDirection, setStepDirection] = useState<'forward' | 'backward'>('forward');
  const [isPlaying, setIsPlaying] = useState(activeStep === 'brew');
  const [brewCompleted, setBrewCompleted] = useState(false);
  const [replayToken, setReplayToken] = useState(0);

  if (
    prevStep !== activeStep ||
    prevSelection.bean !== selection.bean ||
    prevSelection.roast !== selection.roast ||
    prevSelection.coffeeType !== selection.coffeeType
  ) {
    const stepChanged = prevStep !== activeStep;
    const beanChanged = prevSelection.bean !== selection.bean;
    const roastChanged = prevSelection.roast !== selection.roast;
    const coffeeChanged = prevSelection.coffeeType !== selection.coffeeType;

    if (stepChanged) {
      const prevIdx = STEP_ORDER.indexOf(prevStep);
      const nextIdx = STEP_ORDER.indexOf(activeStep);
      setStepDirection(nextIdx >= prevIdx ? 'forward' : 'backward');
      if (activeStep === 'brew') {
        setIsPlaying(true);
        setBrewCompleted(false);
        setReplayToken((token) => token + 1);
      } else {
        setIsPlaying(false);
        setBrewCompleted(false);
      }
    } else if (activeStep === 'brew' && (beanChanged || roastChanged || coffeeChanged)) {
      setIsPlaying(true);
      setBrewCompleted(false);
      setReplayToken((token) => token + 1);
    }

    const nextChanged: 'bean' | 'roast' | 'coffee' | 'step' = beanChanged
      ? 'bean'
      : roastChanged
        ? 'roast'
        : coffeeChanged
          ? 'coffee'
          : 'step';

    setLastChanged(nextChanged);
    setChangeToken((token) => token + 1);
    setPrevStep(activeStep);
    setPrevSelection(selection);
  }

  const currentBean = getBean(selection.bean);
  const currentRoast = getRoast(selection.roast);
  const currentCoffee = getCoffeeType(selection.coffeeType);
  const profile = computeCupProfile(selection);

  const activeStepIndex = Math.max(0, STEP_ORDER.indexOf(activeStep));
  const currentStepMeta = STUDIO_STEPS[activeStepIndex] ?? STUDIO_STEPS[0];
  const currentTint =
    activeStep === 'roast' ? currentRoast.beanColor : currentBean.inkTint;

  const scrollStudioIntoView = () => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < 0 || rect.top > window.innerHeight * 0.4) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const getBurstCoords = (
    element: HTMLElement | null,
    clientX?: number,
    clientY?: number
  ) => {
    const hasCoords =
      typeof clientX === 'number' &&
      typeof clientY === 'number' &&
      (clientX !== 0 || clientY !== 0);
    if (hasCoords) {
      return { x: clientX, y: clientY };
    }
    const rect = element?.getBoundingClientRect();
    if (rect) {
      return {
        x: rect.left + rect.width * 0.5,
        y: rect.top + rect.height * 0.5,
      };
    }
    return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.4 };
  };

  const navigateStep = (
    nextStep: StudioStep,
    element: HTMLElement | null,
    clientX?: number,
    clientY?: number
  ) => {
    const { x, y } = getBurstCoords(element, clientX, clientY);
    onBurst({
      kind: 'step',
      x,
      y,
      tint: currentTint,
    });

    if (nextStep === activeStep) {
      if (nextStep === 'brew') {
        setBrewCompleted(false);
        setIsPlaying(true);
        setReplayToken((token) => token + 1);
      }
      return;
    }

    onStepChange(nextStep);
    if (nextStep === 'brew' || window.innerWidth < 860) {
      scrollStudioIntoView();
    }
  };

  const handleTabClick = (stepId: StudioStep, event: MouseEvent<HTMLButtonElement>) => {
    navigateStep(stepId, event.currentTarget, event.clientX, event.clientY);
  };

  const handleTabKeyDown = (index: number, event: KeyboardEvent<HTMLButtonElement>) => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % STUDIO_STEPS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + STUDIO_STEPS.length) % STUDIO_STEPS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = STUDIO_STEPS.length - 1;
    }

    if (nextIndex !== -1) {
      event.preventDefault();
      const targetStep = STUDIO_STEPS[nextIndex].id;
      const targetEl = tabRefs.current[nextIndex];
      targetEl?.focus();
      navigateStep(targetStep, targetEl);
    }
  };

  const handleBeanSelect = (beanId: BeanId) => {
    onSelectionChange({ ...selection, bean: beanId }, 'bean');
  };

  const handleRoastSelect = (roastId: RoastId) => {
    onSelectionChange({ ...selection, roast: roastId }, 'roast');
  };

  const handleCoffeeSelect = (coffeeId: CoffeeTypeId) => {
    onSelectionChange({ ...selection, coffeeType: coffeeId }, 'coffee');
  };

  const handleBrewComplete = useCallback(() => {
    setBrewCompleted(true);
  }, []);

  const handleBrewAnother = useCallback(() => {
    setBrewCompleted(false);
    setIsPlaying(false);
    onStepChange('beans');
    const el = sectionRef.current;
    if (el) {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, [onStepChange]);

  const primaryAction: { label: string; nextStep: StudioStep } | null =
    activeStep === 'beans'
      ? { label: 'Continue to roast', nextStep: 'roast' }
      : activeStep === 'roast'
        ? { label: 'Continue to method', nextStep: 'coffee' }
        : activeStep === 'coffee'
          ? { label: 'Prepare this cup', nextStep: 'brew' }
          : null;

  const backAction: { label: string; prevStep: StudioStep } | null =
    activeStep === 'roast'
      ? { label: 'Back to beans', prevStep: 'beans' }
      : activeStep === 'coffee'
        ? { label: 'Back to roast', prevStep: 'roast' }
        : null;

  const indicatorStyle: CSSProperties = {
    transform: `translateX(${activeStepIndex * 100}%)`,
  };

  const panelEnterClass =
    stepDirection === 'forward' ? 'ink-panel-enter-forward' : 'ink-panel-enter-backward';

  return (
    <section
      id="studio"
      ref={sectionRef}
      className="brew-studio"
      aria-labelledby="studio-heading"
    >
      <div className="studio-container">
        <h2 id="studio-heading" className="studio-heading">
          Compose your brew
        </h2>

        <div className="studio-nav-wrap">
          <div className="studio-tablist" role="tablist" aria-label="Brew studio steps">
            {STUDIO_STEPS.map((step, index) => {
              const isActive = step.id === activeStep;
              const isPassed = index < activeStepIndex;

              return (
                <button
                  key={step.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`studio-tab-${step.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`studio-panel-${step.id}`}
                  tabIndex={isActive ? 0 : -1}
                  className={`studio-tab${isActive ? ' is-active' : ''}${
                    isPassed ? ' is-passed' : ''
                  }`}
                  onClick={(event) => handleTabClick(step.id, event)}
                  onKeyDown={(event) => handleTabKeyDown(index, event)}
                >
                  <span className="studio-tab-label">{step.label}</span>
                </button>
              );
            })}

            <span
              className="studio-tab-indicator"
              style={indicatorStyle}
              aria-hidden="true"
            >
              <svg
                className="studio-tab-brush"
                viewBox="0 0 120 8"
                preserveAspectRatio="none"
              >
                <path d="M 2 4.6 C 18 2.4 52 2.2 88 3.2 C 102 3.6 114 3.4 119 4.5 C 112 6.1 94 6.2 66 6 C 36 5.8 14 6.6 2 5.4 Z" />
              </svg>
            </span>
          </div>
        </div>

        {activeStep !== 'brew' ? (
          <div className="studio-workspace">
            <div className="studio-stage-column">
              <div className="studio-stage-frame">
                <InkVesselPreview
                  activeStep={activeStep}
                  selection={selection}
                  changeToken={changeToken}
                  lastChanged={lastChanged}
                />
                <InkTransitionCurtain
                  transitionKey={`${activeStep}-${changeToken}`}
                  direction={stepDirection}
                  tint={currentTint}
                />
              </div>

              <p className="studio-composition" aria-live="polite">
                <span>{currentBean.name}</span>
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                <span>{currentRoast.name}</span>
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                <span>{currentCoffee.name}</span>
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                <span className="studio-composition-price tabular">
                  ${profile.price}
                </span>
              </p>
            </div>

            <div className="studio-controls-column">
              <div
                key={activeStep}
                id={`studio-panel-${activeStep}`}
                role="tabpanel"
                aria-labelledby={`studio-tab-${activeStep}`}
                className={`studio-panel ${panelEnterClass}`}
              >
                <p className="studio-step-prompt">{currentStepMeta.prompt}</p>

                {activeStep === 'beans' ? (
                  <BeanSelector
                    selectedBean={selection.bean}
                    onSelect={handleBeanSelect}
                    onBurst={onBurst}
                  />
                ) : null}

                {activeStep === 'roast' ? (
                  <RoastSelector
                    selectedRoast={selection.roast}
                    onSelect={handleRoastSelect}
                    onBurst={onBurst}
                  />
                ) : null}

                {activeStep === 'coffee' ? (
                  <CoffeeTypeSelector
                    selectedCoffee={selection.coffeeType}
                    beanPriceDelta={currentBean.priceDelta}
                    onSelect={handleCoffeeSelect}
                    onBurst={onBurst}
                  />
                ) : null}
              </div>

              <div className="studio-flavor-balance" aria-label="Flavor ink balance">
                <h3 className="studio-balance-heading">Flavor ink balance</h3>
                <div className="studio-balance-list">
                  <FlavorBrushRow
                    label="Acidity"
                    value={profile.acidity}
                    variant="acidity"
                  />
                  <FlavorBrushRow label="Body" value={profile.body} variant="body" />
                  <FlavorBrushRow
                    label="Sweetness"
                    value={profile.sweetness}
                    variant="sweetness"
                  />
                </div>
              </div>

              <div className="studio-footer">
                {primaryAction ? (
                  <button
                    type="button"
                    className="studio-primary-cta"
                    onClick={(event) =>
                      navigateStep(
                        primaryAction.nextStep,
                        event.currentTarget,
                        event.clientX,
                        event.clientY
                      )
                    }
                  >
                    <span className="studio-cta-label">{primaryAction.label}</span>
                  </button>
                ) : null}

                {backAction ? (
                  <button
                    type="button"
                    className="studio-text-action studio-back-action"
                    onClick={(event) =>
                      navigateStep(
                        backAction.prevStep,
                        event.currentTarget,
                        event.clientX,
                        event.clientY
                      )
                    }
                  >
                    <svg
                      className="studio-back-arrow"
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M 10.5 3.5 L 5.5 8 L 10.5 12.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>{backAction.label}</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : (
          <div
            key="brew"
            id="studio-panel-brew"
            role="tabpanel"
            aria-labelledby="studio-tab-brew"
            className={`studio-brew-stage ${panelEnterClass}`}
          >
            <div className="studio-brew-meta-bar">
              <p className="studio-composition studio-composition-brew">
                <span>{currentBean.name}</span>
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                <span>{currentRoast.name}</span>
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                <span>{currentCoffee.name}</span>
                <span className="studio-middot" aria-hidden="true">
                  {' '}
                  ·{' '}
                </span>
                <span className="studio-composition-price tabular">
                  ${profile.price}
                </span>
              </p>

              <button
                type="button"
                className="studio-text-action studio-adjust-action"
                onClick={(event) =>
                  navigateStep(
                    'coffee',
                    event.currentTarget,
                    event.clientX,
                    event.clientY
                  )
                }
              >
                Adjust recipe
              </button>
            </div>

            <div className="studio-cinema-frame">
              <InkBrewCinema
                selection={selection}
                isPlaying={isPlaying}
                onPlayingChange={setIsPlaying}
                onComplete={handleBrewComplete}
                onBurst={onBurst}
                replayToken={replayToken}
              />
              <InkTransitionCurtain
                transitionKey={`brew-${selection.bean}-${selection.roast}-${selection.coffeeType}`}
                direction={stepDirection}
                tint={currentBean.inkTint}
              />
            </div>

            {brewCompleted ? (
              <div className="studio-ticket-unfold">
                <OrderTicket
                  selection={selection}
                  onBurst={onBurst}
                  onBrewAnother={handleBrewAnother}
                />
              </div>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

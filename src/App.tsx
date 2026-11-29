import { useCallback, useRef, useState } from 'react';
import './styles/editorial.css';
import { DEFAULT_SELECTION, getBean } from './data/coffeeData';
import type {
  BeanId,
  BrewSelection,
  CoffeeTypeId,
  InkBurstEvent,
  StudioStep,
} from './types/coffee';
import { InkCanvasBackdrop } from './components/InkCanvasBackdrop';
import { SiteHeader } from './components/SiteHeader';
import { HeroSection } from './components/HeroSection';
import { BrewStudio } from './components/BrewStudio';
import { OriginsAtlas } from './components/OriginsAtlas';
import { MenuLedger } from './components/MenuLedger';
import { VisitFooter } from './components/VisitFooter';

export default function App() {
  const [selection, setSelection] = useState<BrewSelection>(DEFAULT_SELECTION);
  const [activeStep, setActiveStep] = useState<StudioStep>('beans');
  const [burst, setBurst] = useState<InkBurstEvent | null>(null);
  const burstIdRef = useRef(0);

  const handleBurst = useCallback((next: Omit<InkBurstEvent, 'id'>) => {
    burstIdRef.current += 1;
    setBurst({ ...next, id: burstIdRef.current });
  }, []);

  const scrollToStudio = useCallback(() => {
    const studioElement = document.getElementById('studio');
    if (!studioElement) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    studioElement.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    });
  }, []);

  const handleBeginBrew = useCallback(
    (x: number, y: number) => {
      handleBurst({ kind: 'step', x, y, intensity: 1.15 });
      scrollToStudio();
    },
    [handleBurst, scrollToStudio]
  );

  const handleSelectOrigin = useCallback(
    (beanId: BeanId, x: number, y: number) => {
      const bean = getBean(beanId);
      setSelection((prev) => ({ ...prev, bean: beanId }));
      setActiveStep('beans');
      handleBurst({
        kind: 'bean',
        x,
        y,
        tint: bean.inkTint,
        intensity: 1.05,
      });
      scrollToStudio();
    },
    [handleBurst, scrollToStudio]
  );

  const handleSelectCoffeeType = useCallback(
    (coffeeTypeId: CoffeeTypeId, x: number, y: number) => {
      setSelection((prev) => ({ ...prev, coffeeType: coffeeTypeId }));
      setActiveStep('coffee');
      handleBurst({
        kind: 'coffee',
        x,
        y,
        intensity: 1.05,
      });
      scrollToStudio();
    },
    [handleBurst, scrollToStudio]
  );

  const handleStudioSelectionChange = useCallback((next: BrewSelection) => {
    setSelection(next);
  }, []);

  return (
    <div className="app-shell">
      <InkCanvasBackdrop
        activeStep={activeStep}
        selection={selection}
        burst={burst}
      />
      <SiteHeader />
      <main className="page-main">
        <HeroSection onBeginBrew={handleBeginBrew} />
        <BrewStudio
          selection={selection}
          onSelectionChange={handleStudioSelectionChange}
          activeStep={activeStep}
          onStepChange={setActiveStep}
          onBurst={handleBurst}
        />
        <OriginsAtlas
          selectedBean={selection.bean}
          onSelectBean={handleSelectOrigin}
        />
        <MenuLedger
          selectedCoffeeType={selection.coffeeType}
          onSelectCoffeeType={handleSelectCoffeeType}
        />
      </main>
      <VisitFooter />
    </div>
  );
}

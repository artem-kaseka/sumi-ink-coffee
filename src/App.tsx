import { useState } from 'react';
import { DEFAULT_SELECTION } from './data/coffeeData';
import type { BrewSelection, InkBurstEvent, StudioStep } from './types/coffee';
import { InkCanvasBackdrop } from './components/InkCanvasBackdrop';
import { BrewStudio } from './components/BrewStudio';

export default function App() {
  const [selection, setSelection] = useState<BrewSelection>(DEFAULT_SELECTION);
  const [activeStep, setActiveStep] = useState<StudioStep>('beans');
  const [burst, setBurst] = useState<InkBurstEvent | null>(null);

  return (
    <div className="app-shell">
      <InkCanvasBackdrop activeStep={activeStep} selection={selection} burst={burst} />
      <main>
        <BrewStudio
          selection={selection}
          onSelectionChange={(next) => setSelection(next)}
          activeStep={activeStep}
          onStepChange={setActiveStep}
          onBurst={(next) => setBurst({ ...next, id: Date.now() })}
        />
      </main>
    </div>
  );
}

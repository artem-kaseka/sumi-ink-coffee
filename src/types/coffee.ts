export type BeanId = 'ethiopia' | 'colombia' | 'sumatra' | 'kenya';
export type RoastId = 'light' | 'medium' | 'dark';
export type CoffeeTypeId = 'pourover' | 'espresso' | 'flatwhite' | 'colddrip';
export type StudioStep = 'beans' | 'roast' | 'coffee' | 'brew';

export interface BeanOption {
  id: BeanId;
  name: string;
  region: string;
  elevation: string;
  process: string;
  notes: string;
  story: string;
  image: string;
  inkTint: string;
  acidityBase: number;
  bodyBase: number;
  sweetnessBase: number;
  priceDelta: number;
}

export interface RoastOption {
  id: RoastId;
  name: string;
  shortLabel: string;
  tempRange: string;
  finish: string;
  description: string;
  beanColor: string;
  washColor: string;
  smokeDensity: number;
  acidityDelta: number;
  bodyDelta: number;
  sweetnessDelta: number;
}

export interface BrewStageSpec {
  key: 'grind' | 'preinfuse' | 'extract' | 'finish';
  title: string;
  caption: string;
  durationSec: number;
  metricLabel: string;
  metricValue: string;
}

export interface CoffeeTypeOption {
  id: CoffeeTypeId;
  name: string;
  vesselName: string;
  tagline: string;
  grindLabel: string;
  doseGrams: number;
  yieldMl: number;
  tempCelsius: number;
  totalBrewLabel: string;
  basePrice: number;
  stages: [BrewStageSpec, BrewStageSpec, BrewStageSpec, BrewStageSpec];
}

export interface BrewSelection {
  bean: BeanId;
  roast: RoastId;
  coffeeType: CoffeeTypeId;
}

export interface InkBurstEvent {
  id: number;
  kind: 'step' | 'bean' | 'roast' | 'coffee' | 'stamp';
  x: number;
  y: number;
  intensity?: number;
  tint?: string;
}

export interface InkCanvasBackdropProps {
  activeStep: StudioStep;
  selection: BrewSelection;
  burst: InkBurstEvent | null;
}

export interface InkTransitionCurtainProps {
  transitionKey: string;
  direction: 'forward' | 'backward';
  tint?: string;
}

export interface InkVesselPreviewProps {
  activeStep: StudioStep;
  selection: BrewSelection;
  changeToken: number;
  lastChanged: 'bean' | 'roast' | 'coffee' | 'step';
}

export interface InkBrewCinemaProps {
  selection: BrewSelection;
  isPlaying: boolean;
  onPlayingChange: (playing: boolean) => void;
  onComplete: () => void;
  onStageChange?: (stageIndex: number) => void;
  onBurst?: (burst: Omit<InkBurstEvent, 'id'>) => void;
  replayToken: number;
}

export interface BrewStudioProps {
  selection: BrewSelection;
  onSelectionChange: (next: BrewSelection, changed: 'bean' | 'roast' | 'coffee') => void;
  activeStep: StudioStep;
  onStepChange: (step: StudioStep) => void;
  onBurst: (burst: Omit<InkBurstEvent, 'id'>) => void;
}

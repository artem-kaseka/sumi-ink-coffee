import type {
  BeanId,
  BeanOption,
  BrewSelection,
  CoffeeTypeId,
  CoffeeTypeOption,
  RoastId,
  RoastOption,
  StudioStep,
} from '../types/coffee';

export const STUDIO_STEPS: { id: StudioStep; label: string; prompt: string }[] = [
  { id: 'beans', label: 'Beans', prompt: 'Select a single-origin harvest' },
  { id: 'roast', label: 'Roast', prompt: 'Set the drum heat and depth' },
  { id: 'coffee', label: 'Method', prompt: 'Choose how the bar extracts it' },
  { id: 'brew', label: 'Prepare', prompt: 'Watch every stage unfold in ink' },
];

export const BEANS: BeanOption[] = [
  {
    id: 'ethiopia',
    name: 'Ethiopia Yirgacheffe',
    region: 'Gedeb Highlands',
    elevation: '2,100 m',
    process: 'Washed',
    notes: 'White jasmine, bergamot peel, crisp peach',
    story:
      'High-altitude heirloom lots washed in cold mountain spring water for tea-like clarity and lifted citrus aromatics.',
    image: `${import.meta.env.BASE_URL}images/origin-ethiopia.png`,
    inkTint: '#25323D',
    acidityBase: 86,
    bodyBase: 46,
    sweetnessBase: 78,
    priceDelta: 0.5,
  },
  {
    id: 'colombia',
    name: 'Colombia Huila',
    region: 'Pitalito Ridge',
    elevation: '1,780 m',
    process: 'Honey',
    notes: 'Roasted hazelnut, panela cane, ripe plum',
    story:
      'Grown on steep Andean volcanic soils and slow-dried in mucilage for rounded caramel sweetness and supple structure.',
    image: `${import.meta.env.BASE_URL}images/origin-colombia.png`,
    inkTint: '#2E2622',
    acidityBase: 64,
    bodyBase: 72,
    sweetnessBase: 88,
    priceDelta: 0,
  },
  {
    id: 'sumatra',
    name: 'Sumatra Mandheling',
    region: 'Gayo Volcanic Slope',
    elevation: '1,550 m',
    process: 'Wet-hulled',
    notes: 'Dark cacao, cedar bark, crushed cardamom',
    story:
      'Traditional wet-hulled lots yielding velvety weight, low acidity, and resonant bittersweet spice.',
    image: `${import.meta.env.BASE_URL}images/origin-sumatra.png`,
    inkTint: '#1E2421',
    acidityBase: 36,
    bodyBase: 92,
    sweetnessBase: 66,
    priceDelta: 0.25,
  },
  {
    id: 'kenya',
    name: 'Kenya Nyeri',
    region: 'Mount Kenya Foothills',
    elevation: '1,860 m',
    process: 'Double washed',
    notes: 'Blackcurrant jam, hibiscus, blood orange',
    story:
      'SL28 and SL34 varietals double-fermented in red volcanic clay basins for sparkling berry saturation and clean finish.',
    image: `${import.meta.env.BASE_URL}images/origin-kenya.png`,
    inkTint: '#331F24',
    acidityBase: 92,
    bodyBase: 62,
    sweetnessBase: 82,
    priceDelta: 0.75,
  },
];

export const ROASTS: RoastOption[] = [
  {
    id: 'light',
    name: 'Light',
    shortLabel: 'Light',
    tempRange: '198 C drop',
    finish: 'Floral clarity',
    description:
      'Dropped just after first crack to preserve delicate florals, bright fruit acidity, and pale sepia clarity.',
    beanColor: '#6D4E37',
    washColor: 'rgba(109, 78, 55, 0.16)',
    smokeDensity: 0.25,
    acidityDelta: 14,
    bodyDelta: -14,
    sweetnessDelta: 6,
  },
  {
    id: 'medium',
    name: 'Medium',
    shortLabel: 'Medium',
    tempRange: '208 C drop',
    finish: 'Balanced caramel',
    description:
      'Developed evenly through Maillard browning for toasted sugar depth, silky mouthfeel, and poised acidity.',
    beanColor: '#3B281E',
    washColor: 'rgba(59, 40, 30, 0.22)',
    smokeDensity: 0.55,
    acidityDelta: 0,
    bodyDelta: 4,
    sweetnessDelta: 12,
  },
  {
    id: 'dark',
    name: 'Dark',
    shortLabel: 'Dark',
    tempRange: '220 C drop',
    finish: 'Smoky sumi depth',
    description:
      'Taken to the edge of second crack for glistening obsidian beans, bold dark chocolate weight, and lingering smoke.',
    beanColor: '#161311',
    washColor: 'rgba(17, 18, 20, 0.30)',
    smokeDensity: 0.92,
    acidityDelta: -22,
    bodyDelta: 18,
    sweetnessDelta: -6,
  },
];

export const COFFEE_TYPES: CoffeeTypeOption[] = [
  {
    id: 'pourover',
    name: 'Pour-Over V60',
    vesselName: 'Ribbed glass dripper',
    tagline: 'Slow spiral hand pour with crystal clarity',
    grindLabel: 'Medium-fine burr',
    doseGrams: 16,
    yieldMl: 260,
    tempCelsius: 93,
    totalBrewLabel: '2 min 45 s',
    basePrice: 5.5,
    stages: [
      {
        key: 'grind',
        title: 'Grinding to medium-fine',
        caption: 'Whole roasted beans fracture evenly into a paper-lined cone.',
        durationSec: 3.4,
        metricLabel: 'Dose',
        metricValue: '16 g',
      },
      {
        key: 'preinfuse',
        title: 'Spiral bloom',
        caption: 'First 45 ml of 93 C water wets the bed and releases aromatic gases.',
        durationSec: 3.8,
        metricLabel: 'Bloom',
        metricValue: '45 ml',
      },
      {
        key: 'extract',
        title: 'Steady hand extraction',
        caption: 'Gooseneck ribbons draw rich black-ink droplets into the glass server.',
        durationSec: 4.8,
        metricLabel: 'Yield',
        metricValue: '260 ml',
      },
      {
        key: 'finish',
        title: 'Swirl and serve',
        caption: 'Fragrant ribbons of steam rise from the warm ceramic cup.',
        durationSec: 2.6,
        metricLabel: 'Temp',
        metricValue: '68 C',
      },
    ],
  },
  {
    id: 'espresso',
    name: 'Espresso',
    vesselName: 'Twin-spout portafilter',
    tagline: 'Nine bars of concentrated syrupy crema',
    grindLabel: 'Fine powder burr',
    doseGrams: 19,
    yieldMl: 38,
    tempCelsius: 92,
    totalBrewLabel: '29 s',
    basePrice: 4.25,
    stages: [
      {
        key: 'grind',
        title: 'Dosing fine grounds',
        caption: '19 grams of powder-fine coffee cascade into the steel basket.',
        durationSec: 3.2,
        metricLabel: 'Dose',
        metricValue: '19 g',
      },
      {
        key: 'preinfuse',
        title: 'Level tamp and lock',
        caption: 'Pressed flush and locked into the group head at nine bars.',
        durationSec: 3.6,
        metricLabel: 'Pressure',
        metricValue: '9.0 bar',
      },
      {
        key: 'extract',
        title: 'Twin-spout extraction',
        caption: 'Dense tiger-striped ink streams coil into a heated demitasse.',
        durationSec: 5.0,
        metricLabel: 'Yield',
        metricValue: '38 ml',
      },
      {
        key: 'finish',
        title: 'Velvet crema crown',
        caption: 'Thick hazelnut crema settles with crisp espresso aroma.',
        durationSec: 2.6,
        metricLabel: 'Ratio',
        metricValue: '1 : 2',
      },
    ],
  },
  {
    id: 'flatwhite',
    name: 'Flat White',
    vesselName: 'Stoneware tulip cup',
    tagline: 'Double ristretto folded with microfoam silk',
    grindLabel: 'Fine espresso burr',
    doseGrams: 19,
    yieldMl: 165,
    tempCelsius: 62,
    totalBrewLabel: '1 min 15 s',
    basePrice: 5.25,
    stages: [
      {
        key: 'grind',
        title: 'Grinding for ristretto',
        caption: 'Dense fine grounds build the sweet foundation under milk.',
        durationSec: 3.2,
        metricLabel: 'Dose',
        metricValue: '19 g',
      },
      {
        key: 'preinfuse',
        title: 'Pull shot and steam milk',
        caption: 'A syrupy base pulls while cold milk spins into glossy microfoam.',
        durationSec: 3.8,
        metricLabel: 'Milk',
        metricValue: '62 C',
      },
      {
        key: 'extract',
        title: 'Free-pour ink rosetta',
        caption: 'Paper-white milk ribbons weave across dark espresso ink.',
        durationSec: 5.0,
        metricLabel: 'Cup',
        metricValue: '165 ml',
      },
      {
        key: 'finish',
        title: 'Silky finish',
        caption: 'Crisp leaf petals rest atop warm velvety sweetness.',
        durationSec: 2.6,
        metricLabel: 'Texture',
        metricValue: 'Microfoam',
      },
    ],
  },
  {
    id: 'colddrip',
    name: 'Kyoto Cold Drip',
    vesselName: 'Slow glass drip tower',
    tagline: 'Ice-water drops steeped drop by patient drop',
    grindLabel: 'Coarse flake burr',
    doseGrams: 22,
    yieldMl: 220,
    tempCelsius: 4,
    totalBrewLabel: '6 hr steep',
    basePrice: 6.0,
    stages: [
      {
        key: 'grind',
        title: 'Coarse burr cracking',
        caption: 'Large uniform flakes prevent bitterness over slow cold steeping.',
        durationSec: 3.2,
        metricLabel: 'Dose',
        metricValue: '22 g',
      },
      {
        key: 'preinfuse',
        title: 'Ice chamber chill',
        caption: 'Melting glacier water cools the glass spiral to four degrees.',
        durationSec: 3.8,
        metricLabel: 'Temp',
        metricValue: '4 C',
      },
      {
        key: 'extract',
        title: 'Drop-by-drop diffusion',
        caption: 'Black ink plumes bloom and swirl slowly around hand-cut ice.',
        durationSec: 5.2,
        metricLabel: 'Rate',
        metricValue: '1 drop / s',
      },
      {
        key: 'finish',
        title: 'Chilled ink clarity',
        caption: 'Condensation beads gather on cold glass with wine-like sweetness.',
        durationSec: 2.6,
        metricLabel: 'Yield',
        metricValue: '220 ml',
      },
    ],
  },
];

export const DEFAULT_SELECTION: BrewSelection = {
  bean: 'ethiopia',
  roast: 'medium',
  coffeeType: 'pourover',
};

export function getBean(id: BeanId): BeanOption {
  return BEANS.find((b) => b.id === id) ?? BEANS[0];
}

export function getRoast(id: RoastId): RoastOption {
  return ROASTS.find((r) => r.id === id) ?? ROASTS[1];
}

export function getCoffeeType(id: CoffeeTypeId): CoffeeTypeOption {
  return COFFEE_TYPES.find((c) => c.id === id) ?? COFFEE_TYPES[0];
}

function clampMetric(value: number): number {
  return Math.max(15, Math.min(98, Math.round(value)));
}

export function computeCupProfile(selection: BrewSelection) {
  const bean = getBean(selection.bean);
  const roast = getRoast(selection.roast);
  const coffee = getCoffeeType(selection.coffeeType);

  const methodBodyBonus =
    selection.coffeeType === 'espresso'
      ? 14
      : selection.coffeeType === 'flatwhite'
        ? 10
        : selection.coffeeType === 'colddrip'
          ? 4
          : -8;

  const methodClarityBonus =
    selection.coffeeType === 'pourover'
      ? 14
      : selection.coffeeType === 'colddrip'
        ? 8
        : -6;

  return {
    acidity: clampMetric(bean.acidityBase + roast.acidityDelta + methodClarityBonus * 0.4),
    body: clampMetric(bean.bodyBase + roast.bodyDelta + methodBodyBonus),
    sweetness: clampMetric(bean.sweetnessBase + roast.sweetnessDelta),
    price: (coffee.basePrice + bean.priceDelta).toFixed(2),
  };
}

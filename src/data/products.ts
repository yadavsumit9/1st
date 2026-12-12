import {
  HAPPIME_THEMES,
  type HappiMeWorldPalette,
} from '../theme/happimeTheme';
import { BRAND_NAME } from '../utils/brandName';
import { getUnitPricePaise } from '../utils/pricing';

export type FlavourId = 'bergamot' | 'fig';

export interface BotanicalIngredient {
  id: string;
  name: string;
  origin: string;
  role: string;
  description: string;
  harvestNote: string;
  angleDeg: number;
  cropPosition: string;
}

export type FlavourTheme = HappiMeWorldPalette;

export interface Bottle3DSpec {
  glassColor: string;
  liquidColor: string;
  liquidEmissive: string;
  collarMetal: string;
  capMetal: string;
  labelPaper: string;
  labelInk: string;
  labelAccent: string;
  labelBorder: string;
  batchCode: string;
  editionNumber: string;
}

export interface FlavourProduct {
  id: FlavourId;
  indexLabel: '01' | '02';
  editionLabel: string;
  name: string;
  shortName: string;
  subtitle: string;
  heroHeadline: string;
  heroDescription: string;
  storyBeatOneTitle: string;
  storyBeatOneBody: string;
  storyBeatTwoTitle: string;
  storyBeatTwoBody: string;
  collectionDescription: string;
  tastingNotes: string[];
  servingRitual: string;
  volume: string;
  abv: string;
  price: number;
  inStock: boolean;
  stillLifeImage: string;
  stillLifeAlt: string;
  theme: FlavourTheme;
  bottle3D: Bottle3DSpec;
  ingredients: BotanicalIngredient[];
  backLabelSpecs: {
    botanicalsLine: string;
    macerationTime: string;
    sugarNote: string;
    servingTemp: string;
    originLine: string;
  };
}

export const BRAND_ASSETS = {
  atelierImage: '/src/assets/images/happime_about_chocolate_1796885858473.jpg',
  atelierAlt:
    'Extreme close-up studio photograph of rich dark chocolate bites with natural cocoa texture and roasted cocoa beans',
  everydayImage: '/src/assets/images/happime_everyday_campaign_1796971973010.jpg',
  everydayAlt:
    'Sunlit lifestyle campaign photograph of Happy Calm Bites and Happy Period Bites jars on Deep Teal and Peach Pink plinths beside Calm Bite and Love Your Period Days foil-wrapped chocolates and unwrapped square dark chocolate bites',
  finaleBackdropImage: '/src/assets/images/finale_studio_backdrop_1796506084719.jpg',
  finaleBackdropAlt:
    'Studio pedestal backdrop lit with directional light for the HappiMe showcase',
} as const;

export const BRAND_INFO = {
  name: BRAND_NAME,
  announcement: 'A Little Happiness in Every Bite.',
  tagline: 'Small Bites. Lasting Happiness.',
  description:
    "HappiMe brings together the rich taste of dark chocolate and selected mineral ingredients in two distinctive chocolate experiences, created for life's little moments.",
  location: 'India',
  copyrightYear: 2026,
} as const;

export const CRAFTSMANSHIP_PILLARS = [
  {
    number: '01',
    title: 'Little Everyday Moments',
    detail:
      "Happiness doesn't always need a big occasion. HappiMe is created for the little moments you make for yourself.",
  },
  {
    number: '02',
    title: 'Made with Dark Chocolate',
    detail:
      'Discover the rich taste of cocoa in delicious dark chocolate bites, created for moments worth enjoying.',
  },
  {
    number: '03',
    title: 'Thoughtfully Selected Minerals',
    detail:
      'Happy Calm Bites and Happy Period Bites bring together dark chocolate and their own selected mineral blends.',
  },
  {
    number: '04',
    title: 'Food Quality & Transparency',
    detail:
      'Discover what goes into your HappiMe Bites through clear ingredient and product information.',
  },
] as const;

export const FLAVOURS: Record<FlavourId, FlavourProduct> = {
  bergamot: {
    id: 'bergamot',
    indexLabel: '01',
    editionLabel: 'Product 01',
    name: 'Happy Calm Bites',
    shortName: 'Calm Bites',
    subtitle: 'Dark Chocolate Bites',
    heroHeadline: 'A little pause. A little happiness.',
    heroDescription:
      'Discover delicious dark chocolate combined with a mineral blend, made for those little everyday moments you take for yourself.',
    storyBeatOneTitle: 'Little Bites. Meaningful Moments.',
    storyBeatOneBody:
      "Happiness doesn't always need a big occasion. Sometimes, it begins with a little moment for yourself and the rich taste of dark chocolate.",
    storyBeatTwoTitle: 'A little pause. A little happiness.',
    storyBeatTwoBody:
      "HappiMe Calm Bites bring together the rich taste of dark chocolate with a carefully selected mineral blend for life's everyday pauses.",
    collectionDescription:
      'Delicious dark chocolate combined with a mineral blend featuring magnesium, calcium, sodium and potassium.',
    tastingNotes: [
      'Dark Chocolate',
      'Blended Magnesium',
      'Blended Calcium',
      'Sodium & Potassium',
    ],
    servingRitual:
      'Complete FSSAI ingredient declaration, nutritional facts, net weight, and storage guidance will be updated from final approved packaging.',
    volume: 'Dark Chocolate Bites',
    abv: 'India',
    price: (getUnitPricePaise('bergamot') ?? 0) / 100,
    inStock: true,
    stillLifeImage: '/assets/aistudio/calm-realistic-render_1f0daa00.png',
    stillLifeAlt: 'HappiMe Happy Calm Bites authentic dark chocolate jar',
    theme: HAPPIME_THEMES.calm,
    bottle3D: {
      glassColor: '#E4D8B4',
      liquidColor: '#C28A20',
      liquidEmissive: '#4D3206',
      collarMetal: '#C6AA6E',
      capMetal: '#AF9052',
      labelPaper: '#EFE8D8',
      labelInk: '#151713',
      labelAccent: '#7D5710',
      labelBorder: '#B9AC92',
      batchCode: 'PRODUCT 01 · CALM BITES',
      editionNumber: 'N° 01',
    },
    ingredients: [
      {
        id: 'calm-dark-chocolate',
        name: 'Dark Chocolate',
        origin: 'Product 01',
        role: 'Highlight 01',
        description:
          'The rich taste of cocoa forms the heart of every HappiMe Calm Bite.',
        harvestNote: 'Dark chocolate base',
        angleDeg: -145,
        cropPosition: '40% 62%',
      },
      {
        id: 'calm-blended-magnesium',
        name: 'Blended Magnesium',
        origin: 'Product 01',
        role: 'Highlight 02',
        description:
          'Magnesium is one of the selected minerals in the Calm Bites formulation.',
        harvestNote: 'Selected mineral',
        angleDeg: 145,
        cropPosition: '56% 42%',
      },
      {
        id: 'calm-blended-calcium',
        name: 'Blended Calcium',
        origin: 'Product 01',
        role: 'Highlight 03',
        description: "Calcium forms part of the product's mineral blend.",
        harvestNote: 'Selected mineral',
        angleDeg: -35,
        cropPosition: '82% 70%',
      },
      {
        id: 'calm-sodium-potassium',
        name: 'Sodium & Potassium',
        origin: 'Product 01',
        role: 'Highlight 04',
        description:
          'Two minerals included together in the Calm Bites formulation.',
        harvestNote: 'Selected minerals',
        angleDeg: 35,
        cropPosition: '20% 80%',
      },
    ],
    backLabelSpecs: {
      botanicalsLine:
        'Key ingredient highlights: Dark Chocolate, Blended Magnesium, Blended Calcium, Sodium & Potassium. Complete legal ingredient declaration pending final packaging approval.',
      macerationTime: 'Dark Chocolate Bites',
      sugarNote: 'Nutritional panel pending verification',
      servingTemp: 'Pack weight & storage guidance pending final packaging approval',
      originLine: 'HappiMe · Product 01 · Happy Calm Bites',
    },
  },
  fig: {
    id: 'fig',
    indexLabel: '02',
    editionLabel: 'Product 02',
    name: 'Happy Period Bites',
    shortName: 'Period Bites',
    subtitle: 'Dark Chocolate Bites',
    heroHeadline: 'Your moment. Your chocolate.',
    heroDescription:
      'Enjoy a delicious dark chocolate experience with a mineral blend, created for your little moments of self-care during your period.',
    storyBeatOneTitle: 'Little Bites. Meaningful Moments.',
    storyBeatOneBody:
      "Happiness doesn't always need a big occasion. Sometimes, it begins with a little moment for yourself and the rich taste of dark chocolate.",
    storyBeatTwoTitle: 'Your moment. Your chocolate.',
    storyBeatTwoBody:
      'HappiMe Period Bites bring together rich dark chocolate and a carefully selected mineral blend for your moments of self-care.',
    collectionDescription:
      'Delicious dark chocolate combined with a mineral blend featuring magnesium, sodium, potassium and iron.',
    tastingNotes: [
      'Dark Chocolate',
      'Blended Magnesium',
      'Sodium & Potassium',
      'Blended Iron',
    ],
    servingRitual:
      'Complete FSSAI ingredient declaration, nutritional facts, net weight, and storage guidance will be updated from final approved packaging.',
    volume: 'Dark Chocolate Bites',
    abv: 'India',
    price: (getUnitPricePaise('fig') ?? 0) / 100,
    inStock: true,
    stillLifeImage: '/assets/aistudio/period-realistic-render_0824724e.png',
    stillLifeAlt: 'HappiMe Happy Period Bites authentic dark chocolate jar',
    theme: HAPPIME_THEMES.period,
    bottle3D: {
      glassColor: '#6E2B35',
      liquidColor: '#691825',
      liquidEmissive: '#350910',
      collarMetal: '#8B736B',
      capMetal: '#402B2E',
      labelPaper: '#201719',
      labelInk: '#F4EFEF',
      labelAccent: '#D9A79B',
      labelBorder: '#5B4449',
      batchCode: 'PRODUCT 02 · PERIOD BITES',
      editionNumber: 'N° 02',
    },
    ingredients: [
      {
        id: 'period-dark-chocolate',
        name: 'Dark Chocolate',
        origin: 'Product 02',
        role: 'Highlight 01',
        description: 'A rich and delicious cocoa-based chocolate experience.',
        harvestNote: 'Dark chocolate base',
        angleDeg: -145,
        cropPosition: '50% 48%',
      },
      {
        id: 'period-blended-magnesium',
        name: 'Blended Magnesium',
        origin: 'Product 02',
        role: 'Highlight 02',
        description:
          'Magnesium forms part of the selected mineral blend in Period Bites.',
        harvestNote: 'Selected mineral',
        angleDeg: 145,
        cropPosition: '68% 68%',
      },
      {
        id: 'period-sodium-potassium',
        name: 'Sodium & Potassium',
        origin: 'Product 02',
        role: 'Highlight 03',
        description:
          'Two minerals included together in the Period Bites formulation.',
        harvestNote: 'Selected minerals',
        angleDeg: -35,
        cropPosition: '28% 66%',
      },
      {
        id: 'period-blended-iron',
        name: 'Blended Iron',
        origin: 'Product 02',
        role: 'Highlight 04',
        description:
          'Iron is one of the selected minerals in the Period Bites formulation.',
        harvestNote: 'Selected mineral',
        angleDeg: 35,
        cropPosition: '84% 52%',
      },
    ],
    backLabelSpecs: {
      botanicalsLine:
        'Key ingredient highlights: Dark Chocolate, Blended Magnesium, Sodium & Potassium, Blended Iron. Complete legal ingredient declaration pending final packaging approval.',
      macerationTime: 'Dark Chocolate Bites',
      sugarNote: 'Nutritional panel pending verification',
      servingTemp: 'Pack weight & storage guidance pending final packaging approval',
      originLine: 'HappiMe · Product 02 · Happy Period Bites',
    },
  },
};

export const FLAVOUR_LIST: FlavourProduct[] = [FLAVOURS.bergamot, FLAVOURS.fig];

export function getOtherFlavourId(id: FlavourId): FlavourId {
  return id === 'bergamot' ? 'fig' : 'bergamot';
}

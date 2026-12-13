import {
  HAPPIME_THEMES,
  type HappiMeWorldPalette,
} from '../theme/happimeTheme';
import { BRAND_NAME } from '../utils/brandName';
import { getUnitPricePaise } from '../utils/pricing';
import { getAuthoritativeIngredientHighlights } from './clientIngredientHighlights';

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
  announcement: "Life doesn't feel the same every day. Your little moments can still be sweet.",
  tagline: 'Small Bites. Lasting Happiness.',
  description:
    "Life isn't made only of the big moments. HappiMe celebrates everyday pauses and personal moments with thoughtfully created dark chocolate experiences.",
  location: 'India',
  copyrightYear: 2026,
} as const;

export const CRAFTSMANSHIP_PILLARS = [
  {
    number: '01',
    title: 'A Little Moment For You',
    detail:
      "Happiness doesn't always wait for big occasions. HappiMe is made for the quiet pauses and personal moments that belong to you.",
  },
  {
    number: '02',
    title: 'Rich Dark Chocolate',
    detail:
      'Every HappiMe bite begins with smooth, deeply satisfying dark chocolate made for rituals worth slowing down for.',
  },
  {
    number: '03',
    title: 'Made For Different Days',
    detail:
      'Some moments belong to calm. Some belong to a little extra kindness. Two distinct dark chocolate experiences for how today feels.',
  },
  {
    number: '04',
    title: 'Thoughtful Transparency',
    detail:
      'Every little bite has a story. Discover the thoughtfully chosen ingredients and clear product details behind yours.',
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
    heroHeadline: 'When life gets loud, take a little pause.',
    heroDescription:
      "Between the endless thoughts, busy days and everything on your mind, find a little moment that's entirely yours.",
    storyBeatOneTitle: 'A little pause changes the pace.',
    storyBeatOneBody:
      'Life moves quickly. Between the things you have to do and the places you have to be, there is still room for a little moment of your own. Make it yours with the rich taste of dark chocolate and your favourite everyday ritual.',
    storyBeatTwoTitle: 'A little bite. A moment of calm.',
    storyBeatTwoBody:
      'Because not every moment needs to belong to the rest of the world.',
    collectionDescription:
      'Rich dark chocolate for the little moments you choose to keep for yourself.',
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
    stillLifeImage: '/assets/product-family/calm-bottle-official.webp',
    stillLifeAlt: 'HappiMe Happy Calm Bites authentic Deep Teal dark chocolate bottle',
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
    ingredients: getAuthoritativeIngredientHighlights('bergamot').map(
      (item, idx) => {
        const meta = [
          { harvestNote: 'Dark chocolate base', angleDeg: -145, cropPosition: '40% 62%' },
          { harvestNote: 'Selected mineral', angleDeg: 145, cropPosition: '56% 42%' },
          { harvestNote: 'Selected mineral', angleDeg: -35, cropPosition: '82% 70%' },
          { harvestNote: 'Selected minerals', angleDeg: 35, cropPosition: '20% 80%' },
        ][idx];
        return {
          id: item.id,
          name: item.title,
          origin: 'Product 01',
          role: `Highlight ${item.number}`,
          description: item.description,
          harvestNote: meta.harvestNote,
          angleDeg: meta.angleDeg,
          cropPosition: meta.cropPosition,
        };
      },
    ),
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
    heroHeadline: 'Some days ask for a little more kindness.',
    heroDescription:
      'For the days that feel a little different, make room for comfort, chocolate and a little extra love for yourself.',
    storyBeatOneTitle: 'Your days. Your pace.',
    storyBeatOneBody:
      "Not every day feels the same, and you don't have to treat them all the same. Take your time, listen to yourself and enjoy the little things that make your day yours.",
    storyBeatTwoTitle: 'Little bites. A little extra love.',
    storyBeatTwoBody:
      'A little kindness looks good on every kind of day.',
    collectionDescription:
      'Thoughtfully created dark chocolate for your period-day rituals and personal moments.',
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
    stillLifeImage: '/assets/product-family/period-bottle-official.webp',
    stillLifeAlt: 'HappiMe Happy Period Bites authentic pink dark chocolate bottle',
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
    ingredients: getAuthoritativeIngredientHighlights('fig').map(
      (item, idx) => {
        const meta = [
          { harvestNote: 'Dark chocolate base', angleDeg: -145, cropPosition: '50% 48%' },
          { harvestNote: 'Selected mineral', angleDeg: 145, cropPosition: '68% 68%' },
          { harvestNote: 'Selected minerals', angleDeg: -35, cropPosition: '28% 66%' },
          { harvestNote: 'Selected mineral', angleDeg: 35, cropPosition: '84% 52%' },
        ][idx];
        return {
          id: item.id,
          name: item.title,
          origin: 'Product 02',
          role: `Highlight ${item.number}`,
          description: item.description,
          harvestNote: meta.harvestNote,
          angleDeg: meta.angleDeg,
          cropPosition: meta.cropPosition,
        };
      },
    ),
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

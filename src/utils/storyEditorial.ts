import type { FlavourId } from '../data/products';
import { HAPPIME_BRAND_PALETTE } from '../theme/happimeTheme';
import { getHappiMeLocale, type LanguageCode } from '../data/happimeContent';

export interface StoryInfoColumn {
  line1: string;
  line2: string;
}

export interface StoryEditorialContent {
  eyebrow: string;
  headlineLines: readonly [string, string];
  description: string;
  closingLine: string;
  ctaLabel: string;
  infoStrip: readonly [StoryInfoColumn, StoryInfoColumn, StoryInfoColumn];
  panelWordmark: 'CALM' | 'PERIOD';
  panelWordmarkFontSize: string;
  panelIdLine1: string;
  panelIdLine2: string;
  colors: {
    eyebrow: string;
    headlinePrimary: string;
    headlineAccent: string;
    description: string;
    ctaBg: string;
    ctaHoverBg: string;
    ctaFg: string;
    panelBg: string;
    panelIdLine1: string;
    panelIdLine2: string;
    divider: string;
    stripInk: string;
    floorShadow: string;
  };
}

export const STORY_INFO_STRIP: readonly [
  StoryInfoColumn,
  StoryInfoColumn,
  StoryInfoColumn,
] = [
  { line1: 'DARK', line2: 'CHOCOLATE' },
  { line1: 'SELECTED', line2: 'MINERALS' },
  { line1: 'AN INDIAN', line2: 'BRAND' },
] as const;

const STORY_VISUAL_TOKENS: Record<
  FlavourId,
  Pick<
    StoryEditorialContent,
    'panelWordmark' | 'panelWordmarkFontSize' | 'colors'
  >
> = {
  bergamot: {
    panelWordmark: 'CALM',
    panelWordmarkFontSize: 'clamp(4.6rem, 37cqw, 13.2rem)',
    colors: {
      eyebrow: HAPPIME_BRAND_PALETTE.calm.primary,
      headlinePrimary: HAPPIME_BRAND_PALETTE.calm.dark,
      headlineAccent: HAPPIME_BRAND_PALETTE.calm.primary,
      description: '#334155',
      ctaBg: HAPPIME_BRAND_PALETTE.calm.primary,
      ctaHoverBg: HAPPIME_BRAND_PALETTE.calm.dark,
      ctaFg: HAPPIME_BRAND_PALETTE.neutral.white,
      panelBg: HAPPIME_BRAND_PALETTE.calm.primary,
      panelIdLine1: 'rgba(255, 255, 255, 0.86)',
      panelIdLine2: HAPPIME_BRAND_PALETTE.neutral.white,
      divider: HAPPIME_BRAND_PALETTE.calm.surfaceBorder,
      stripInk: HAPPIME_BRAND_PALETTE.calm.dark,
      floorShadow: 'rgba(5, 45, 54, 0.22)',
    },
  },
  fig: {
    panelWordmark: 'PERIOD',
    panelWordmarkFontSize: 'clamp(3.8rem, 29cqw, 11.2rem)',
    colors: {
      eyebrow: HAPPIME_BRAND_PALETTE.period.deepRose,
      headlinePrimary: HAPPIME_BRAND_PALETTE.period.darkRose,
      headlineAccent: HAPPIME_BRAND_PALETTE.period.deepRose,
      description: '#522C34',
      ctaBg: HAPPIME_BRAND_PALETTE.period.deepRose,
      ctaHoverBg: HAPPIME_BRAND_PALETTE.period.darkRose,
      ctaFg: HAPPIME_BRAND_PALETTE.neutral.white,
      panelBg: HAPPIME_BRAND_PALETTE.period.primary,
      panelIdLine1: 'rgba(72, 33, 40, 0.84)',
      panelIdLine2: HAPPIME_BRAND_PALETTE.period.darkRose,
      divider: HAPPIME_BRAND_PALETTE.period.surfaceBorder,
      stripInk: HAPPIME_BRAND_PALETTE.period.deepRose,
      floorShadow: 'rgba(72, 33, 40, 0.18)',
    },
  },
};

export function getStoryEditorialContent(
  flavourId: FlavourId,
  lang: LanguageCode = 'en',
): StoryEditorialContent {
  const productCopy = getHappiMeLocale(lang).products[flavourId];
  const tokens = STORY_VISUAL_TOKENS[flavourId];

  return {
    eyebrow: productCopy.storyEyebrow,
    headlineLines: productCopy.storyHeadlineLines,
    description: productCopy.storyDescription,
    closingLine: productCopy.storyClosingLine,
    ctaLabel: productCopy.storyCtaLabel,
    infoStrip: productCopy.storyInfoStrip,
    panelWordmark: tokens.panelWordmark,
    panelWordmarkFontSize: tokens.panelWordmarkFontSize,
    panelIdLine1: productCopy.storyPanelIdLine1,
    panelIdLine2: productCopy.storyPanelIdLine2,
    colors: tokens.colors,
  };
}

export const STORY_EDITORIAL_CONTENT: Record<FlavourId, StoryEditorialContent> = {
  bergamot: getStoryEditorialContent('bergamot', 'en'),
  fig: getStoryEditorialContent('fig', 'en'),
};


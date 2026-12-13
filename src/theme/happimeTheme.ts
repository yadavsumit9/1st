import type { StageSceneId } from '../utils/stageChoreography';

export type HappiMeThemeId = 'calm' | 'period';
export type ProductSlotId = 'bergamot' | 'fig';

/**
 * Authoritative HappiMe Global Brand Chromatic Architecture.
 *
 * - Calm Bites primary (`calm.primary`) is locked to exact Deep Teal `#0B6477`
 *   (CMYK 91, 49, 41, 16 -> RGB 11, 100, 119).
 * - Period Bites primary (`period.primary`) is centralized in ONE single token
 *   (`#F7B5AD` Peach Pink) so any future brand-shade refinement updates the
 *   entire Period Bites experience automatically.
 */
export const HAPPIME_BRAND_PALETTE = {
  calm: {
    primary: '#0B6477', // Exact Deep Teal (RGB 11, 100, 119)
    dark: '#073D49', // Dark Teal
    deepest: '#052D36', // Deepest Teal (Footer & deepest studio anchor)
    secondary: '#16899B', // Secondary Teal
    lightAccent: '#65C4CF', // Light Teal Accent (hairlines, icons, dark-bg accents)
    readableAccent: '#A4E5EC', // WCAG AA >= 4.5:1 light teal text on #0B6477
    softBg: '#E5F3F5', // Soft Teal Background
    surfaceBorder: '#C4E2E7', // Soft Teal Hairline
  },
  period: {
    primary: '#F7B5AD', // Single replaceable Peach Pink primary token (RGB 247, 181, 173)
    softBg: '#FFF0EB', // Soft Peach
    lightTint: '#FAD5CF', // Light Peach Pink
    secondaryAccent: '#D9827D', // Secondary Peach Accent
    deepRose: '#632E36', // Deep Rose (primary text/CTA on Peach Pink — 6.36:1 AA)
    darkRose: '#482128', // Dark Rose (deepest ink/hover/studio — 8.19:1 AAA on Peach Pink)
    midRose: '#7D3B44', // Muted rose body ink on light/white surfaces
    surfaceBorder: '#F2D5CE', // Warm Peach Hairline
  },
  neutral: {
    white: '#FFFFFF',
    softWhite: '#F7FAFA',
    primaryText: '#111827',
    secondaryText: '#475569',
    neutralBorder: '#E2E8F0',
  },
} as const;

export const HAPPIME_NEUTRALS = {
  white: HAPPIME_BRAND_PALETTE.neutral.white,
  softWhite: HAPPIME_BRAND_PALETTE.neutral.softWhite,
  primaryText: HAPPIME_BRAND_PALETTE.neutral.primaryText,
  secondaryText: HAPPIME_BRAND_PALETTE.neutral.secondaryText,
  neutralBorder: HAPPIME_BRAND_PALETTE.neutral.neutralBorder,
  universalDark: HAPPIME_BRAND_PALETTE.calm.dark,
  footerDark: HAPPIME_BRAND_PALETTE.calm.deepest,
  // Calm Bites — Deep Teal World
  calmTeal: HAPPIME_BRAND_PALETTE.calm.primary,
  calmDarkTeal: HAPPIME_BRAND_PALETTE.calm.dark,
  calmDeepestTeal: HAPPIME_BRAND_PALETTE.calm.deepest,
  calmSecondaryTeal: HAPPIME_BRAND_PALETTE.calm.secondary,
  calmLightTeal: HAPPIME_BRAND_PALETTE.calm.lightAccent,
  calmReadableTeal: HAPPIME_BRAND_PALETTE.calm.readableAccent,
  calmSoftBg: HAPPIME_BRAND_PALETTE.calm.softBg,
  calmBorder: HAPPIME_BRAND_PALETTE.calm.surfaceBorder,
  // Period Bites — Peach Pink World
  periodPeach: HAPPIME_BRAND_PALETTE.period.primary,
  periodSoftPeach: HAPPIME_BRAND_PALETTE.period.softBg,
  periodLightPeach: HAPPIME_BRAND_PALETTE.period.lightTint,
  periodSecondaryPeach: HAPPIME_BRAND_PALETTE.period.secondaryAccent,
  periodDeepRose: HAPPIME_BRAND_PALETTE.period.deepRose,
  periodDarkRose: HAPPIME_BRAND_PALETTE.period.darkRose,
  periodMidRose: HAPPIME_BRAND_PALETTE.period.midRose,
  periodBorder: HAPPIME_BRAND_PALETTE.period.surfaceBorder,
} as const;

export interface SemanticCssTokens {
  '--brand-primary': string;
  '--brand-secondary': string;
  '--brand-accent': string;
  '--brand-dark': string;
  '--page-background': string;
  '--surface-background': string;
  '--hero-background': string;
  '--hero-text': string;
  '--hero-muted-text': string;
  '--section-background': string;
  '--section-text': string;
  '--studio-background': string;
  '--studio-glow': string;
  '--studio-text': string;
  '--button-background': string;
  '--button-text': string;
  '--button-hover': string;
  '--button-border': string;
  '--border-colour': string;
  '--focus-ring': string;
  '--shadow-colour': string;
  '--decorative-accent': string;
}

export interface HappiMeWorldPalette {
  id: HappiMeThemeId;
  worldLabel: string;
  // Hero stage
  heroBg: string;
  heroGlow: string;
  heroInk: string;
  heroMuted: string;
  heroDisplayWord: string;
  heroOutlineDark: boolean;
  heroRingBorder: string;
  heroSecondaryCardBg: string;
  heroCtaBg: string;
  heroCtaFg: string;
  heroCtaHoverBg: string;
  // Marquee ribbon
  ribbonBg: string;
  ribbonFg: string;
  ribbonAccent: string;
  ribbonSecondaryAccent: string;
  ribbonBorder: string;
  ribbonShadow: string;
  // Editorial Story section
  storyHeadline: string;
  storyAccent: string;
  storySurface: string;
  storyBlockBg: string;
  storyBlockInk: string;
  storyBlockMuted: string;
  // Ingredients immersive world
  ingredientBg: string;
  ingredientGlow: string;
  ingredientSurface: string;
  ingredientInk: string;
  ingredientMuted: string;
  ingredientAccent: string;
  ingredientHairline: string;
  ingredientActiveBtnBg: string;
  ingredientActiveBtnFg: string;
  // Dark Studio / Ritual Explorer
  explorerBg: string;
  explorerGlow: string;
  explorerRing: string;
  explorerAccent: string;
  explorerMuted: string;
  explorerBtnActiveBg: string;
  explorerBtnActiveFg: string;
  // Permanent Collection Campaign Poster
  posterBg: string;
  posterGlow: string;
  posterInk: string;
  posterMuted: string;
  posterAccent: string;
  posterHairline: string;
  posterButtonBg: string;
  posterButtonFg: string;
  posterButtonHoverBg: string;
  // Shared neutral & utility tokens
  background: string;
  surface: string;
  surfaceStrong: string;
  ink: string;
  muted: string;
  primary: string;
  buttonBg: string;
  buttonFg: string;
  atmosphereGlow: string;
  border: string;
  swatchHex: string;
  ringHex: string;
  // Craftsmanship Plate accent
  craftFrameBg: string;
  // Centralized CSS Custom Properties
  cssVars: SemanticCssTokens;
}

const CALM = HAPPIME_BRAND_PALETTE.calm;
const PERIOD = HAPPIME_BRAND_PALETTE.period;
const NEUTRAL = HAPPIME_BRAND_PALETTE.neutral;

export const HAPPIME_THEMES: Record<HappiMeThemeId, HappiMeWorldPalette> = {
  calm: {
    id: 'calm',
    worldLabel: 'The Deep Teal World',
    heroBg: CALM.primary,
    heroGlow: 'rgba(22, 137, 155, 0.72)',
    heroInk: NEUTRAL.white,
    heroMuted: CALM.softBg,
    heroDisplayWord: 'CALM BITES',
    heroOutlineDark: false,
    heroRingBorder: 'rgba(101, 196, 207, 0.36)',
    heroSecondaryCardBg: 'rgba(7, 61, 73, 0.80)',
    heroCtaBg: NEUTRAL.white,
    heroCtaFg: CALM.dark,
    heroCtaHoverBg: CALM.softBg,
    ribbonBg: CALM.dark,
    ribbonFg: NEUTRAL.white,
    ribbonAccent: CALM.lightAccent,
    ribbonSecondaryAccent: PERIOD.primary,
    ribbonBorder: 'rgba(255, 255, 255, 0.14)',
    ribbonShadow:
      '0 12px 28px -10px rgba(5, 45, 54, 0.30), 0 -6px 18px -8px rgba(5, 45, 54, 0.20)',
    storyHeadline: CALM.dark,
    storyAccent: CALM.primary,
    storySurface: CALM.softBg,
    storyBlockBg: CALM.primary,
    storyBlockInk: NEUTRAL.white,
    storyBlockMuted: CALM.readableAccent,
    ingredientBg: CALM.primary,
    ingredientGlow: 'rgba(22, 137, 155, 0.68)',
    ingredientSurface: CALM.dark,
    ingredientInk: NEUTRAL.white,
    ingredientMuted: CALM.softBg,
    ingredientAccent: CALM.readableAccent,
    ingredientHairline: 'rgba(101, 196, 207, 0.40)',
    ingredientActiveBtnBg: NEUTRAL.white,
    ingredientActiveBtnFg: CALM.dark,
    explorerBg: CALM.dark,
    explorerGlow: 'rgba(11, 100, 119, 0.74)',
    explorerRing: 'rgba(101, 196, 207, 0.38)',
    explorerAccent: CALM.lightAccent,
    explorerMuted: CALM.softBg,
    explorerBtnActiveBg: NEUTRAL.white,
    explorerBtnActiveFg: CALM.dark,
    posterBg: CALM.primary,
    posterGlow: 'rgba(22, 137, 155, 0.66)',
    posterInk: NEUTRAL.white,
    posterMuted: CALM.softBg,
    posterAccent: CALM.readableAccent,
    posterHairline: 'rgba(101, 196, 207, 0.34)',
    posterButtonBg: NEUTRAL.white,
    posterButtonFg: CALM.dark,
    posterButtonHoverBg: CALM.softBg,
    background: NEUTRAL.white,
    surface: NEUTRAL.softWhite,
    surfaceStrong: CALM.softBg,
    ink: NEUTRAL.primaryText,
    muted: NEUTRAL.secondaryText,
    primary: CALM.primary,
    buttonBg: CALM.dark,
    buttonFg: NEUTRAL.white,
    atmosphereGlow: 'rgba(22, 137, 155, 0.36)',
    border: NEUTRAL.neutralBorder,
    swatchHex: CALM.primary,
    ringHex: CALM.lightAccent,
    craftFrameBg: CALM.softBg,
    cssVars: {
      '--brand-primary': CALM.primary,
      '--brand-secondary': CALM.secondary,
      '--brand-accent': CALM.lightAccent,
      '--brand-dark': CALM.dark,
      '--page-background': NEUTRAL.white,
      '--surface-background': NEUTRAL.softWhite,
      '--hero-background': CALM.primary,
      '--hero-text': NEUTRAL.white,
      '--hero-muted-text': CALM.softBg,
      '--section-background': CALM.softBg,
      '--section-text': CALM.dark,
      '--studio-background': CALM.dark,
      '--studio-glow': 'rgba(11, 100, 119, 0.74)',
      '--studio-text': NEUTRAL.white,
      '--button-background': NEUTRAL.white,
      '--button-text': CALM.dark,
      '--button-hover': CALM.softBg,
      '--button-border': 'rgba(101, 196, 207, 0.38)',
      '--border-colour': NEUTRAL.neutralBorder,
      '--focus-ring': CALM.lightAccent,
      '--shadow-colour': 'rgba(5, 45, 54, 0.34)',
      '--decorative-accent': CALM.lightAccent,
    },
  },
  period: {
    id: 'period',
    worldLabel: 'The Peach Pink World',
    heroBg: PERIOD.primary,
    heroGlow: 'rgba(255, 240, 235, 0.78)',
    heroInk: PERIOD.darkRose,
    heroMuted: PERIOD.deepRose,
    heroDisplayWord: 'PERIOD BITES',
    heroOutlineDark: true,
    heroRingBorder: 'rgba(99, 46, 54, 0.28)',
    heroSecondaryCardBg: 'rgba(255, 240, 235, 0.88)',
    heroCtaBg: PERIOD.deepRose,
    heroCtaFg: NEUTRAL.white,
    heroCtaHoverBg: PERIOD.darkRose,
    ribbonBg: PERIOD.deepRose,
    ribbonFg: NEUTRAL.white,
    ribbonAccent: PERIOD.primary,
    ribbonSecondaryAccent: PERIOD.lightTint,
    ribbonBorder: 'rgba(250, 213, 207, 0.22)',
    ribbonShadow:
      '0 12px 28px -10px rgba(72, 33, 40, 0.34), 0 -6px 18px -8px rgba(72, 33, 40, 0.22)',
    storyHeadline: PERIOD.deepRose,
    storyAccent: PERIOD.darkRose,
    storySurface: PERIOD.softBg,
    storyBlockBg: PERIOD.primary,
    storyBlockInk: PERIOD.darkRose,
    storyBlockMuted: PERIOD.deepRose,
    ingredientBg: PERIOD.primary,
    ingredientGlow: 'rgba(255, 240, 235, 0.76)',
    ingredientSurface: PERIOD.softBg,
    ingredientInk: PERIOD.darkRose,
    ingredientMuted: PERIOD.deepRose,
    ingredientAccent: PERIOD.deepRose,
    ingredientHairline: 'rgba(99, 46, 54, 0.32)',
    ingredientActiveBtnBg: PERIOD.deepRose,
    ingredientActiveBtnFg: NEUTRAL.white,
    explorerBg: PERIOD.darkRose,
    explorerGlow: 'rgba(99, 46, 54, 0.68)',
    explorerRing: 'rgba(250, 213, 207, 0.36)',
    explorerAccent: PERIOD.primary,
    explorerMuted: PERIOD.lightTint,
    explorerBtnActiveBg: NEUTRAL.white,
    explorerBtnActiveFg: PERIOD.darkRose,
    posterBg: PERIOD.primary,
    posterGlow: 'rgba(255, 240, 235, 0.74)',
    posterInk: PERIOD.darkRose,
    posterMuted: PERIOD.deepRose,
    posterAccent: PERIOD.deepRose,
    posterHairline: 'rgba(99, 46, 54, 0.28)',
    posterButtonBg: PERIOD.deepRose,
    posterButtonFg: NEUTRAL.white,
    posterButtonHoverBg: PERIOD.darkRose,
    background: NEUTRAL.white,
    surface: NEUTRAL.softWhite,
    surfaceStrong: PERIOD.softBg,
    ink: NEUTRAL.primaryText,
    muted: NEUTRAL.secondaryText,
    primary: PERIOD.deepRose,
    buttonBg: CALM.dark,
    buttonFg: NEUTRAL.white,
    atmosphereGlow: 'rgba(217, 130, 125, 0.34)',
    border: NEUTRAL.neutralBorder,
    swatchHex: PERIOD.primary,
    ringHex: PERIOD.deepRose,
    craftFrameBg: PERIOD.softBg,
    cssVars: {
      '--brand-primary': PERIOD.primary,
      '--brand-secondary': PERIOD.secondaryAccent,
      '--brand-accent': PERIOD.deepRose,
      '--brand-dark': PERIOD.darkRose,
      '--page-background': NEUTRAL.white,
      '--surface-background': NEUTRAL.softWhite,
      '--hero-background': PERIOD.primary,
      '--hero-text': PERIOD.darkRose,
      '--hero-muted-text': PERIOD.deepRose,
      '--section-background': PERIOD.softBg,
      '--section-text': PERIOD.deepRose,
      '--studio-background': PERIOD.darkRose,
      '--studio-glow': 'rgba(99, 46, 54, 0.68)',
      '--studio-text': NEUTRAL.white,
      '--button-background': PERIOD.deepRose,
      '--button-text': NEUTRAL.white,
      '--button-hover': PERIOD.darkRose,
      '--button-border': 'rgba(99, 46, 54, 0.32)',
      '--border-colour': NEUTRAL.neutralBorder,
      '--focus-ring': PERIOD.deepRose,
      '--shadow-colour': 'rgba(72, 33, 40, 0.26)',
      '--decorative-accent': PERIOD.deepRose,
    },
  },
};

/**
 * Stable product-slot to HappiMe theme world mapping.
 */
export function getThemeWorldId(slotId: ProductSlotId): HappiMeThemeId {
  return slotId === 'bergamot' ? 'calm' : 'period';
}

export function getThemeForSlot(slotId: ProductSlotId): HappiMeWorldPalette {
  return HAPPIME_THEMES[getThemeWorldId(slotId)];
}

export interface HeaderColorState {
  background: string;
  ink: string;
  mutedInk: string;
  activeUnderline: string;
  ctaBg: string;
  ctaFg: string;
  borderColor: string;
  menuBorderColor: string;
}

/**
 * Computes WCAG-compliant adaptive sticky header colours based on the section
 * actually beneath the header AND the active colour world.
 */
export function getHeaderColorState(
  scene: StageSceneId,
  themeId: HappiMeThemeId,
  scrolled: boolean
): HeaderColorState {
  const world = HAPPIME_THEMES[themeId];

  // Calm Hero, Ingredients, or Product Family Showcase (Deep Teal #0B6477)
  if ((scene === 'hero' || scene === 'ingredients' || scene === 'explorer') && themeId === 'calm') {
    return {
      background: !scrolled && scene === 'hero' ? 'transparent' : CALM.primary,
      ink: NEUTRAL.white,
      mutedInk: CALM.softBg,
      activeUnderline: CALM.lightAccent,
      ctaBg: NEUTRAL.white,
      ctaFg: CALM.dark,
      borderColor: scrolled ? 'rgba(101, 196, 207, 0.26)' : 'transparent',
      menuBorderColor: 'rgba(101, 196, 207, 0.38)',
    };
  }

  // Period Hero, Ingredients, or Product Family Showcase (Peach Pink #F7B5AD + Deep/Dark Rose typography)
  if ((scene === 'hero' || scene === 'ingredients' || scene === 'explorer') && themeId === 'period') {
    return {
      background: !scrolled && scene === 'hero' ? 'transparent' : PERIOD.primary,
      ink: PERIOD.darkRose,
      mutedInk: PERIOD.deepRose,
      activeUnderline: PERIOD.deepRose,
      ctaBg: PERIOD.deepRose,
      ctaFg: NEUTRAL.white,
      borderColor: scrolled ? 'rgba(99, 46, 54, 0.22)' : 'transparent',
      menuBorderColor: 'rgba(99, 46, 54, 0.32)',
    };
  }

  // Fallback explorer header
  if (scene === 'explorer') {
    return {
      background: world.explorerBg,
      ink: NEUTRAL.white,
      mutedInk: world.explorerMuted,
      activeUnderline: world.explorerAccent,
      ctaBg: NEUTRAL.white,
      ctaFg: world.explorerBg,
      borderColor: 'rgba(101, 196, 207, 0.24)',
      menuBorderColor: 'rgba(255, 255, 255, 0.28)',
    };
  }

  // Unified Dark Teal Cinematic Finale (#073D49)
  if (scene === 'finale') {
    return {
      background: CALM.dark,
      ink: NEUTRAL.white,
      mutedInk: CALM.softBg,
      activeUnderline: CALM.lightAccent,
      ctaBg: NEUTRAL.white,
      ctaFg: CALM.dark,
      borderColor: 'rgba(101, 196, 207, 0.22)',
      menuBorderColor: 'rgba(101, 196, 207, 0.34)',
    };
  }

  // Neutral Editorial Sections (Story, Collection, Craftsmanship -> White #FFFFFF)
  return {
    background: NEUTRAL.white,
    ink: CALM.dark,
    mutedInk: NEUTRAL.secondaryText,
    activeUnderline: themeId === 'calm' ? CALM.primary : PERIOD.deepRose,
    ctaBg: CALM.dark,
    ctaFg: NEUTRAL.white,
    borderColor: scrolled ? NEUTRAL.neutralBorder : 'transparent',
    menuBorderColor: NEUTRAL.neutralBorder,
  };
}

/**
 * Centralized Rounded Button & Interactive Control Design Tokens.
 * Powers consistent capsule geometry, brand-adaptive colour modes,
 * directional hover micro-interactions, sliding segmented indicators,
 * and unified quantity controls across the entire HappiMe website.
 */

export const SOFT_MOTION_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

export const SOFT_MOTION_TIMING = {
  hoverMs: 220,
  pressMs: 140,
  segmentedMs: 300,
  feedbackMs: 1500,
} as const;

export const SOFT_MOTION_RADIUS = {
  capsule: '9999px',
  circular: '9999px',
  segmentedOuter: '20px',
  segmentedInner: '16px',
  cardControl: '16px',
} as const;

export type ButtonSurfaceContext =
  | 'calm-surface'
  | 'period-surface'
  | 'dark-teal'
  | 'neutral-calm'
  | 'neutral-period';

export interface SoftMotionSurfacePalette {
  readonly context: ButtonSurfaceContext;
  readonly primaryBg: string;
  readonly primaryFg: string;
  readonly primaryHoverBg: string;
  readonly primaryShadow: string;
  readonly primaryArrowChipBg: string;
  readonly primaryArrowChipFg: string;
  readonly secondaryBg: string;
  readonly secondaryFg: string;
  readonly secondaryBorder: string;
  readonly secondaryFillBg: string;
  readonly secondaryFillFg: string;
  readonly segmentedTrackBg: string;
  readonly segmentedTrackBorder: string;
  readonly segmentedPillBg: string;
  readonly segmentedPillFg: string;
  readonly segmentedInactiveFg: string;
  readonly segmentedPillShadow: string;
  readonly stepperTrackBg: string;
  readonly stepperTrackBorder: string;
  readonly stepperFg: string;
  readonly stepperBtnHoverBg: string;
  readonly iconBg: string;
  readonly iconFg: string;
  readonly iconBorder: string;
  readonly iconHoverBg: string;
  readonly iconHoverFg: string;
  readonly iconHoverBorder: string;
  readonly focusRing: string;
}

const SURFACE_PALETTES: Record<ButtonSurfaceContext, SoftMotionSurfacePalette> = {
  /** Deep Teal (#0B6477) backgrounds — Hero Calm, Discovery Calm, Calm Boutique Panel */
  'calm-surface': {
    context: 'calm-surface',
    primaryBg: '#FFFFFF',
    primaryFg: '#073D49',
    primaryHoverBg: '#E5F3F5',
    primaryShadow: '0 14px 28px -14px rgba(5, 45, 54, 0.44)',
    primaryArrowChipBg: '#0B6477',
    primaryArrowChipFg: '#FFFFFF',
    secondaryBg: 'rgba(255, 255, 255, 0.08)',
    secondaryFg: '#FFFFFF',
    secondaryBorder: 'rgba(229, 243, 245, 0.42)',
    secondaryFillBg: '#FFFFFF',
    secondaryFillFg: '#073D49',
    segmentedTrackBg: 'rgba(5, 45, 54, 0.28)',
    segmentedTrackBorder: 'rgba(229, 243, 245, 0.28)',
    segmentedPillBg: '#FFFFFF',
    segmentedPillFg: '#073D49',
    segmentedInactiveFg: '#E5F3F5',
    segmentedPillShadow: '0 8px 18px -10px rgba(5, 45, 54, 0.46)',
    stepperTrackBg: 'rgba(5, 45, 54, 0.34)',
    stepperTrackBorder: 'rgba(229, 243, 245, 0.26)',
    stepperFg: '#FFFFFF',
    stepperBtnHoverBg: 'rgba(255, 255, 255, 0.14)',
    iconBg: 'rgba(255, 255, 255, 0.06)',
    iconFg: '#FFFFFF',
    iconBorder: 'rgba(255, 255, 255, 0.42)',
    iconHoverBg: 'rgba(255, 255, 255, 0.16)',
    iconHoverFg: '#FFFFFF',
    iconHoverBorder: 'rgba(255, 255, 255, 0.86)',
    focusRing: '#65C4CF',
  },

  /** Peach Pink (#F7B5AD) backgrounds — Hero Period, Discovery Period, Period Boutique Panel */
  'period-surface': {
    context: 'period-surface',
    primaryBg: '#632E36',
    primaryFg: '#FFFFFF',
    primaryHoverBg: '#482128',
    primaryShadow: '0 14px 28px -14px rgba(72, 33, 40, 0.38)',
    primaryArrowChipBg: '#F7B5AD',
    primaryArrowChipFg: '#482128',
    secondaryBg: 'rgba(99, 46, 54, 0.07)',
    secondaryFg: '#482128',
    secondaryBorder: 'rgba(99, 46, 54, 0.38)',
    secondaryFillBg: '#632E36',
    secondaryFillFg: '#FFFFFF',
    segmentedTrackBg: 'rgba(99, 46, 54, 0.12)',
    segmentedTrackBorder: 'rgba(99, 46, 54, 0.28)',
    segmentedPillBg: '#632E36',
    segmentedPillFg: '#FFFFFF',
    segmentedInactiveFg: '#482128',
    segmentedPillShadow: '0 8px 18px -10px rgba(72, 33, 40, 0.38)',
    stepperTrackBg: 'rgba(255, 248, 246, 0.72)',
    stepperTrackBorder: 'rgba(99, 46, 54, 0.26)',
    stepperFg: '#482128',
    stepperBtnHoverBg: 'rgba(99, 46, 54, 0.10)',
    iconBg: 'rgba(99, 46, 54, 0.06)',
    iconFg: '#482128',
    iconBorder: 'rgba(99, 46, 54, 0.38)',
    iconHoverBg: 'rgba(99, 46, 54, 0.14)',
    iconHoverFg: '#482128',
    iconHoverBorder: 'rgba(99, 46, 54, 0.82)',
    focusRing: '#632E36',
  },

  /** Dark Teal (#073D49 / #052D36) surfaces — Brand Finale, Signature Footer, About Reminder */
  'dark-teal': {
    context: 'dark-teal',
    primaryBg: '#FFFFFF',
    primaryFg: '#052D36',
    primaryHoverBg: '#E5F3F5',
    primaryShadow: '0 16px 32px -16px rgba(2, 20, 24, 0.56)',
    primaryArrowChipBg: '#0B6477',
    primaryArrowChipFg: '#FFFFFF',
    secondaryBg: 'rgba(255, 255, 255, 0.06)',
    secondaryFg: '#E5F3F5',
    secondaryBorder: 'rgba(101, 196, 207, 0.34)',
    secondaryFillBg: '#FFFFFF',
    secondaryFillFg: '#052D36',
    segmentedTrackBg: 'rgba(255, 255, 255, 0.08)',
    segmentedTrackBorder: 'rgba(101, 196, 207, 0.28)',
    segmentedPillBg: '#FFFFFF',
    segmentedPillFg: '#052D36',
    segmentedInactiveFg: '#E5F3F5',
    segmentedPillShadow: '0 8px 18px -10px rgba(2, 20, 24, 0.45)',
    stepperTrackBg: 'rgba(255, 255, 255, 0.08)',
    stepperTrackBorder: 'rgba(101, 196, 207, 0.28)',
    stepperFg: '#FFFFFF',
    stepperBtnHoverBg: 'rgba(255, 255, 255, 0.14)',
    iconBg: 'rgba(255, 255, 255, 0.06)',
    iconFg: '#E5F3F5',
    iconBorder: 'rgba(101, 196, 207, 0.34)',
    iconHoverBg: '#FFFFFF',
    iconHoverFg: '#052D36',
    iconHoverBorder: '#FFFFFF',
    focusRing: '#65C4CF',
  },

  /** Neutral White / Soft Surface (#FFFFFF / #F7FAFA) — Cart, Checkout, Story (Calm), Product Info */
  'neutral-calm': {
    context: 'neutral-calm',
    primaryBg: '#0B6477',
    primaryFg: '#FFFFFF',
    primaryHoverBg: '#073D49',
    primaryShadow: '0 14px 26px -14px rgba(7, 61, 73, 0.40)',
    primaryArrowChipBg: '#65C4CF',
    primaryArrowChipFg: '#052D36',
    secondaryBg: '#FFFFFF',
    secondaryFg: '#073D49',
    secondaryBorder: '#CBD5E1',
    secondaryFillBg: '#073D49',
    secondaryFillFg: '#FFFFFF',
    segmentedTrackBg: '#F1F6F7',
    segmentedTrackBorder: '#DCE7EA',
    segmentedPillBg: '#0B6477',
    segmentedPillFg: '#FFFFFF',
    segmentedInactiveFg: '#334E56',
    segmentedPillShadow: '0 8px 16px -10px rgba(7, 61, 73, 0.36)',
    stepperTrackBg: '#F7FAFA',
    stepperTrackBorder: '#D5E3E6',
    stepperFg: '#073D49',
    stepperBtnHoverBg: '#E5F3F5',
    iconBg: '#FFFFFF',
    iconFg: '#073D49',
    iconBorder: '#DCE4E7',
    iconHoverBg: '#E5F3F5',
    iconHoverFg: '#052D36',
    iconHoverBorder: '#0B6477',
    focusRing: '#0B6477',
  },

  /** Neutral White / Soft Surface with Period Rose Primary — Story (Period), Period Toast/Sheet */
  'neutral-period': {
    context: 'neutral-period',
    primaryBg: '#632E36',
    primaryFg: '#FFFFFF',
    primaryHoverBg: '#482128',
    primaryShadow: '0 14px 26px -14px rgba(72, 33, 40, 0.38)',
    primaryArrowChipBg: '#F7B5AD',
    primaryArrowChipFg: '#482128',
    secondaryBg: '#FFFFFF',
    secondaryFg: '#482128',
    secondaryBorder: 'rgba(99, 46, 54, 0.30)',
    secondaryFillBg: '#632E36',
    secondaryFillFg: '#FFFFFF',
    segmentedTrackBg: '#FDF2F0',
    segmentedTrackBorder: '#F2D6D1',
    segmentedPillBg: '#632E36',
    segmentedPillFg: '#FFFFFF',
    segmentedInactiveFg: '#5B2B33',
    segmentedPillShadow: '0 8px 16px -10px rgba(72, 33, 40, 0.34)',
    stepperTrackBg: '#FDF6F4',
    stepperTrackBorder: '#ECCDC7',
    stepperFg: '#482128',
    stepperBtnHoverBg: '#FAD5CF',
    iconBg: '#FFFFFF',
    iconFg: '#482128',
    iconBorder: '#E5D5D2',
    iconHoverBg: '#FDF0EE',
    iconHoverFg: '#482128',
    iconHoverBorder: '#632E36',
    focusRing: '#632E36',
  },
};

export function getSoftMotionPalette(
  context: ButtonSurfaceContext,
): SoftMotionSurfacePalette {
  return SURFACE_PALETTES[context];
}

export interface SegmentedPillGeometry {
  readonly clampedIndex: number;
  readonly widthCalc: string;
  readonly transform: string;
}

/**
 * Computes exact GPU-composited sliding active indicator geometry
 * for a uniform-column segmented control (`padding: 4px` / `p-1`).
 */
export function computeSegmentedPillGeometry(
  activeIndex: number,
  optionCount: number,
  insetPx = 4,
): SegmentedPillGeometry {
  const safeCount = Math.max(1, Math.floor(optionCount));
  const clampedIndex = Math.max(0, Math.min(safeCount - 1, Math.floor(activeIndex)));
  const totalInsetPx = insetPx * 2;
  return {
    clampedIndex,
    widthCalc: `calc((100% - ${totalInsetPx}px) / ${safeCount})`,
    transform: `translate3d(${clampedIndex * 100}%, 0, 0)`,
  };
}

export interface StepperClampResult {
  readonly value: number;
  readonly canDecrease: boolean;
  readonly canIncrease: boolean;
}

export function clampStepperQuantity(
  quantity: number,
  min = 1,
  max = 12,
): StepperClampResult {
  const safeMin = Math.min(min, max);
  const safeMax = Math.max(min, max);
  const value = Math.max(safeMin, Math.min(safeMax, Math.round(quantity)));
  return {
    value,
    canDecrease: value > safeMin,
    canIncrease: value < safeMax,
  };
}

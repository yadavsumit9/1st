import { BRAND_NAME } from './brandName';
import { formatPricePaise } from './pricing';

export type LittleMomentId =
  | 'moment-for-me'
  | 'middle-of-it-all'
  | 'month-of-me'
  | 'all-of-me';

export type LittleMomentVisualWorld =
  | 'soft-teal'
  | 'soft-peach'
  | 'rich-teal'
  | 'dual-signature';

export type LittleMomentPricingStatus = 'pending' | 'verified';
export type LittleMomentPackagingStatus = 'illustrative-preview' | 'verified';

export type LittleMomentUnitType = 'jar' | 'pouch';

export interface LittleMomentPackUnitSpec {
  readonly unitType: LittleMomentUnitType;
  readonly unitCount: number;
  readonly bitesPerUnit: number;
  readonly totalBites: number;
}

export interface LittleMomentPackConfiguration {
  readonly calm: LittleMomentPackUnitSpec;
  readonly period: LittleMomentPackUnitSpec;
}

export interface LittleMomentCombinationConfig {
  readonly id: LittleMomentId;
  readonly editorialNumber: '01' | '02' | '03' | '04';
  readonly collectionLabel: string;
  readonly name: string;
  readonly tagline: string;
  readonly supportingCopy: string;
  readonly secondarySignatureLine?: string;
  readonly calmBites: number;
  readonly periodBites: number;
  /** Optional confirmed pack structure (e.g. 1 Calm Jar + 2 Period Pouches) */
  readonly packConfiguration?: LittleMomentPackConfiguration;
  /** Optional subtle pack clarity microcopy shown when confirmed */
  readonly packSummary?: string;
  readonly visualWorld: LittleMomentVisualWorld;
  readonly discoveryCtaLabel: string;
  readonly sku: string;
  /**
   * Verified unit price in INR paise (e.g. 69900 for ₹699).
   * MUST remain `null` until verified combination pricing is supplied by the owner.
   * Never reuse single-jar prices (₹499 / ₹549) as per-bite prices.
   */
  readonly approvedPricePaise: number | null;
  readonly pricingStatus: LittleMomentPricingStatus;
  readonly packagingStatus: LittleMomentPackagingStatus;
}

export interface LittleMomentCombination extends LittleMomentCombinationConfig {
  /** Mathematically derived: calmBites + periodBites */
  readonly totalBites: number;
  /** Exact proportion of Calm Bites (0..1) */
  readonly calmProportion: number;
  /** Exact proportion of Period Bites (0..1) */
  readonly periodProportion: number;
  /** True only for the single largest combination by mathematically derived totalBites */
  readonly isLargestCollection: boolean;
  /** True only for the emotional centrepiece combination ("All of Me.") */
  readonly isSignatureCenterpiece: boolean;
  /** True only when verified combination pricing is approved and non-null */
  readonly isPurchasable: boolean;
  /** Formatted INR unit price when verified, otherwise honest pending state */
  readonly priceDisplay: string;
}

export interface LittleMomentsMastheadCopy {
  readonly eyebrow: string;
  readonly headlineLine1: string;
  readonly headlineLine2: string;
  readonly supportingDescription: string;
  readonly signatureLine: string;
  readonly packagingNotice: string;
  readonly pricingPendingLabel: string;
  readonly pricingPendingSublabel: string;
}

export const LITTLE_MOMENTS_MASTHEAD: LittleMomentsMastheadCopy = {
  eyebrow: `THE ${BRAND_NAME} COLLECTION OF LITTLE MOMENTS`,
  headlineLine1: 'Whatever today feels like,',
  headlineLine2: 'make a little room for you.',
  supportingDescription:
    "Life doesn't feel the same every day. And that's okay. Four thoughtfully paired chocolate combinations, celebrating every little version of you.",
  signatureLine: 'Different days. Different feelings. Still beautifully you.',
  packagingNotice:
    'Product imagery is shown for illustrative presentation of both HappiMe worlds. Final combination packaging and pricing will be confirmed at launch.',
  pricingPendingLabel: 'Price Pending',
  pricingPendingSublabel: 'Coming Soon',
};

const RAW_LITTLE_MOMENT_CONFIGS: readonly LittleMomentCombinationConfig[] = [
  {
    id: 'moment-for-me',
    editorialNumber: '01',
    collectionLabel: 'A MOMENT OF YOUR OWN',
    name: 'A Moment for Me.',
    tagline:
      'In a day full of things to do, let one little thing be just for you.',
    supportingCopy:
      "A little space in your everyday story. A moment that's entirely yours.",
    calmBites: 10,
    periodBites: 10,
    visualWorld: 'soft-teal',
    discoveryCtaLabel: 'Choose My Moment',
    sku: 'HM-LM-MOMENT-20',
    approvedPricePaise: null,
    pricingStatus: 'pending',
    packagingStatus: 'illustrative-preview',
  },
  {
    id: 'middle-of-it-all',
    editorialNumber: '02',
    collectionLabel: 'A LITTLE KINDNESS TO YOURSELF',
    name: 'In the Middle of It All.',
    tagline:
      "For all the moments you spend showing up for others, here's a little something just for you.",
    supportingCopy:
      'Between everything life brings, remember that your little moments matter too.',
    calmBites: 15,
    periodBites: 15,
    visualWorld: 'soft-peach',
    discoveryCtaLabel: 'Explore This Pairing',
    sku: 'HM-LM-MIDDLE-30',
    approvedPricePaise: null,
    pricingStatus: 'pending',
    packagingStatus: 'illustrative-preview',
  },
  {
    id: 'month-of-me',
    editorialNumber: '03',
    collectionLabel: 'THE MONTHLY COLLECTION',
    name: 'A Month of Me.',
    tagline:
      'Because you deserve to be part of your own priorities, not just when everything else is done.',
    supportingCopy:
      'A collection for the ordinary days, the extraordinary days and all the little moments that make a month yours.',
    calmBites: 28,
    periodBites: 28,
    visualWorld: 'rich-teal',
    discoveryCtaLabel: 'Discover This Collection',
    sku: 'HM-LM-MONTH-56',
    approvedPricePaise: null,
    pricingStatus: 'pending',
    packagingStatus: 'illustrative-preview',
  },
  {
    id: 'all-of-me',
    editorialNumber: '04',
    collectionLabel: 'THE SIGNATURE COLLECTION',
    name: 'All of Me.',
    tagline:
      "For the days you feel like yourself, the days you don't, and every beautiful version of you in between.",
    supportingCopy:
      'Some days are effortless. Some ask a little more of you. Every version of you deserves the same little kindness.',
    secondarySignatureLine: 'Different feelings. One beautiful you.',
    calmBites: 28,
    periodBites: 20,
    packConfiguration: {
      calm: {
        unitType: 'jar',
        unitCount: 1,
        bitesPerUnit: 28,
        totalBites: 28,
      },
      period: {
        unitType: 'pouch',
        unitCount: 2,
        bitesPerUnit: 10,
        totalBites: 20,
      },
    },
    packSummary: '1 Calm Jar • 2 Period Packs',
    visualWorld: 'dual-signature',
    discoveryCtaLabel: 'Choose My Moment',
    sku: 'HM-LM-ALLOFME-48',
    approvedPricePaise: null,
    pricingStatus: 'pending',
    packagingStatus: 'illustrative-preview',
  },
];

export function buildLittleMomentCatalog(
  configs: readonly LittleMomentCombinationConfig[] = RAW_LITTLE_MOMENT_CONFIGS,
): readonly LittleMomentCombination[] {
  const maxTotalBites = configs.reduce(
    (max, item) => Math.max(max, item.calmBites + item.periodBites),
    0,
  );

  return configs.map((item) => {
    const totalBites = item.calmBites + item.periodBites;
    const calmProportion = totalBites > 0 ? item.calmBites / totalBites : 0.5;
    const periodProportion =
      totalBites > 0 ? item.periodBites / totalBites : 0.5;
    const isPurchasable =
      item.pricingStatus === 'verified' &&
      item.approvedPricePaise !== null &&
      Number.isFinite(item.approvedPricePaise) &&
      item.approvedPricePaise > 0;

    return {
      ...item,
      totalBites,
      calmProportion,
      periodProportion,
      isLargestCollection: totalBites === maxTotalBites && totalBites > 0,
      isSignatureCenterpiece: item.id === 'all-of-me',
      isPurchasable,
      priceDisplay:
        isPurchasable && item.approvedPricePaise !== null
          ? formatPricePaise(item.approvedPricePaise)
          : LITTLE_MOMENTS_MASTHEAD.pricingPendingLabel,
    };
  });
}

export const LITTLE_MOMENTS_COMBINATIONS: readonly LittleMomentCombination[] =
  buildLittleMomentCatalog(RAW_LITTLE_MOMENT_CONFIGS);

export const DEFAULT_LITTLE_MOMENT_ID: LittleMomentId = 'all-of-me';

export const MIN_COMBINATION_UNITS = 1;
export const MAX_COMBINATION_UNITS = 24;

export function clampCombinationUnits(units: number): number {
  if (!Number.isFinite(units)) return MIN_COMBINATION_UNITS;
  return Math.max(
    MIN_COMBINATION_UNITS,
    Math.min(MAX_COMBINATION_UNITS, Math.floor(units)),
  );
}

export function getLittleMomentById(
  id: LittleMomentId,
  catalog: readonly LittleMomentCombination[] = LITTLE_MOMENTS_COMBINATIONS,
): LittleMomentCombination {
  const match = catalog.find((item) => item.id === id);
  return match ?? catalog[0];
}

export interface LittleMomentOrderSummary {
  readonly combinationId: LittleMomentId;
  readonly sku: string;
  readonly name: string;
  readonly units: number;
  readonly calmBitesPerUnit: number;
  readonly periodBitesPerUnit: number;
  readonly totalBitesPerUnit: number;
  readonly totalCalmBites: number;
  readonly totalPeriodBites: number;
  readonly totalBites: number;
  readonly unitPricePaise: number | null;
  readonly lineTotalPaise: number | null;
  readonly unitPriceDisplay: string;
  readonly lineTotalDisplay: string;
  readonly isPurchasable: boolean;
}

/**
 * Computes exact individual bite totals and verified combination pricing for N units
 * of a single Little Moments combination.
 *
 * Example:
 * - 1 unit of All of Me. = 28 Calm (1 jar) + 20 Period (2 pouches × 10) = 48 individual bites.
 * - 2 units of All of Me. = 56 Calm + 40 Period = 96 individual bites.
 * - Price is strictly unitPricePaise * units (never jar price * individual bites).
 */
export function computeLittleMomentOrderSummary(
  combinationId: LittleMomentId,
  units = 1,
  catalog: readonly LittleMomentCombination[] = LITTLE_MOMENTS_COMBINATIONS,
): LittleMomentOrderSummary {
  const combo = getLittleMomentById(combinationId, catalog);
  const safeUnits = clampCombinationUnits(units);

  const totalCalmBites = combo.calmBites * safeUnits;
  const totalPeriodBites = combo.periodBites * safeUnits;
  const totalBites = combo.totalBites * safeUnits;

  const unitPricePaise = combo.isPurchasable ? combo.approvedPricePaise : null;
  const lineTotalPaise =
    unitPricePaise !== null ? unitPricePaise * safeUnits : null;

  return {
    combinationId: combo.id,
    sku: combo.sku,
    name: combo.name,
    units: safeUnits,
    calmBitesPerUnit: combo.calmBites,
    periodBitesPerUnit: combo.periodBites,
    totalBitesPerUnit: combo.totalBites,
    totalCalmBites,
    totalPeriodBites,
    totalBites,
    unitPricePaise,
    lineTotalPaise,
    unitPriceDisplay:
      unitPricePaise !== null
        ? formatPricePaise(unitPricePaise)
        : LITTLE_MOMENTS_MASTHEAD.pricingPendingLabel,
    lineTotalDisplay:
      lineTotalPaise !== null
        ? formatPricePaise(lineTotalPaise)
        : LITTLE_MOMENTS_MASTHEAD.pricingPendingLabel,
    isPurchasable: combo.isPurchasable,
  };
}

export interface LittleMomentCartItem {
  readonly combinationId: LittleMomentId;
  readonly sku: string;
  readonly units: number;
}

export interface LittleMomentCartMutationResult {
  readonly items: LittleMomentCartItem[];
  readonly added: boolean;
  readonly reason: 'ok' | 'pricing-pending';
}

/**
 * Pure combination cart adder. Refuses to add combinations whose verified
 * pricing is pending so unsupported checkout states can never be simulated.
 */
export function addLittleMomentToCart(
  items: readonly LittleMomentCartItem[],
  combinationId: LittleMomentId,
  unitsToAdd = 1,
  catalog: readonly LittleMomentCombination[] = LITTLE_MOMENTS_COMBINATIONS,
): LittleMomentCartMutationResult {
  const combo = getLittleMomentById(combinationId, catalog);
  if (!combo.isPurchasable) {
    return {
      items: [...items],
      added: false,
      reason: 'pricing-pending',
    };
  }

  const safeAdd = clampCombinationUnits(unitsToAdd);
  const existing = items.find((item) => item.combinationId === combinationId);
  if (existing) {
    return {
      items: items.map((item) =>
        item.combinationId === combinationId
          ? {
              ...item,
              units: clampCombinationUnits(item.units + safeAdd),
            }
          : item,
      ),
      added: true,
      reason: 'ok',
    };
  }

  return {
    items: [
      ...items,
      {
        combinationId: combo.id,
        sku: combo.sku,
        units: safeAdd,
      },
    ],
    added: true,
    reason: 'ok',
  };
}

export function updateLittleMomentCartUnits(
  items: readonly LittleMomentCartItem[],
  combinationId: LittleMomentId,
  nextUnits: number,
): LittleMomentCartItem[] {
  if (!Number.isFinite(nextUnits) || Math.floor(nextUnits) <= 0) {
    return items.filter((item) => item.combinationId !== combinationId);
  }
  const safeUnits = clampCombinationUnits(nextUnits);
  return items.map((item) =>
    item.combinationId === combinationId ? { ...item, units: safeUnits } : item,
  );
}

export interface LittleMomentCartSummary {
  readonly totalCombinationUnits: number;
  readonly totalCalmBites: number;
  readonly totalPeriodBites: number;
  readonly totalBites: number;
  readonly subtotalPaise: number | null;
  readonly subtotalDisplay: string;
}

export function summarizeLittleMomentCart(
  items: readonly LittleMomentCartItem[],
  catalog: readonly LittleMomentCombination[] = LITTLE_MOMENTS_COMBINATIONS,
): LittleMomentCartSummary {
  let totalCombinationUnits = 0;
  let totalCalmBites = 0;
  let totalPeriodBites = 0;
  let totalBites = 0;
  let subtotalPaise: number | null = 0;

  for (const item of items) {
    const summary = computeLittleMomentOrderSummary(
      item.combinationId,
      item.units,
      catalog,
    );
    totalCombinationUnits += summary.units;
    totalCalmBites += summary.totalCalmBites;
    totalPeriodBites += summary.totalPeriodBites;
    totalBites += summary.totalBites;
    if (summary.lineTotalPaise === null || subtotalPaise === null) {
      subtotalPaise = null;
    } else {
      subtotalPaise += summary.lineTotalPaise;
    }
  }

  return {
    totalCombinationUnits,
    totalCalmBites,
    totalPeriodBites,
    totalBites,
    subtotalPaise,
    subtotalDisplay:
      subtotalPaise !== null
        ? formatPricePaise(subtotalPaise)
        : LITTLE_MOMENTS_MASTHEAD.pricingPendingLabel,
  };
}

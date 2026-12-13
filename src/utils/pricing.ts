import type { ProductSlotId } from '../theme/happimeTheme';

/**
 * AUTHORITATIVE HAPPIME INR PRICING CONFIGURATION
 * ---------------------------------------------------------------------------
 * Single source of truth for all confirmed individual product pack prices,
 * starting prices, and currency formatting across Hero, Product Boutique,
 * Product Details, Cart, Checkout, Mobile Shell, and structured data.
 *
 * CONFIRMED INDIVIDUAL PACK PRICING (INR):
 * Happy Calm Bites (bergamot):
 *   - 10 Bites — Trial Pack         — ₹450   (45000 paise)
 *   - 15 Bites — Little Ritual Pack — ₹649   (64900 paise)
 *   - 28 Bites — Everyday Pack      — ₹1,199 (119900 paise)
 *
 * Happy Period Bites (fig):
 *   - 10 Bites — Trial Pack         — ₹499   (49900 paise)
 *   - 15 Bites — Little Ritual Pack — ₹749   (74900 paise)
 *   - 28 Bites — Everyday Pack      — ₹1,499 (149900 paise)
 *
 * NOTE: Little Moments combinations are configured independently in
 * `src/utils/littleMoments.ts` and are NEVER auto-derived from these prices.
 * Live online payment processing remains disabled until a live Indian payment
 * gateway is connected (`paymentGatewayConnected: false`).
 */
export type PricedVariantKey =
  | 'calm-10'
  | 'calm-15'
  | 'calm-28'
  | 'period-10'
  | 'period-15'
  | 'period-28';

export interface ProductPriceEntry {
  readonly productId: ProductSlotId;
  readonly displayName: string;
  /** Confirmed default 28-bite Everyday Pack selling price in integer paise. */
  readonly approvedPricePaise: number | null;
  /** Lowest confirmed starting pack (10-bite Trial Pack) price in integer paise. */
  readonly startingPricePaise?: number | null;
  /** Development preview price in integer paise (null once final prices are confirmed). */
  readonly previewPricePaise: number | null;
}

export interface HappiMePricingConfig {
  readonly currency: 'INR';
  readonly currencySymbol: '₹';
  readonly locale: 'en-IN';
  /** True once final individual retail prices are officially confirmed. */
  readonly pricingApproved: boolean;
  /** Must remain false until a live Indian payment gateway is integrated. */
  readonly paymentGatewayConnected?: boolean;
  /** Optional approved fixed bundle price for 1+1 pair in integer paise (null = sum of units). */
  readonly approvedBundlePricePaise: number | null;
  readonly products: Record<ProductSlotId, ProductPriceEntry>;
  /** Authoritative confirmed INR prices in integer paise for all 6 individual pack variants. */
  readonly variants?: Partial<Record<PricedVariantKey, number | null>>;
}

export const HAPPIME_PRICING_CONFIG: HappiMePricingConfig = {
  currency: 'INR',
  currencySymbol: '₹',
  locale: 'en-IN',
  pricingApproved: true,
  paymentGatewayConnected: false,
  approvedBundlePricePaise: null,
  products: {
    bergamot: {
      productId: 'bergamot',
      displayName: 'Happy Calm Bites',
      approvedPricePaise: 119900,
      startingPricePaise: 45000,
      previewPricePaise: null,
    },
    fig: {
      productId: 'fig',
      displayName: 'Happy Period Bites',
      approvedPricePaise: 149900,
      startingPricePaise: 49900,
      previewPricePaise: null,
    },
  },
  variants: {
    'calm-10': 45000,
    'calm-15': 64900,
    'calm-28': 119900,
    'period-10': 49900,
    'period-15': 74900,
    'period-28': 149900,
  },
};

export const PRICE_COMING_SOON_LABEL = 'Price Coming Soon';
export const PREVIEW_PRICE_BADGE = 'Preview Price';

const inrFormatter = new Intl.NumberFormat(HAPPIME_PRICING_CONFIG.locale, {
  style: 'currency',
  currency: HAPPIME_PRICING_CONFIG.currency,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const inrFractionalFormatter = new Intl.NumberFormat(HAPPIME_PRICING_CONFIG.locale, {
  style: 'currency',
  currency: HAPPIME_PRICING_CONFIG.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats an integer paise amount into Indian Rupee notation (en-IN).
 * Whole rupees display without trailing decimals (e.g. ₹450, ₹1,199, ₹1,25,000);
 * fractional paise always render two decimal places (e.g. ₹499.50).
 */
export function formatPricePaise(amountPaise: number): string {
  const safePaise = Number.isFinite(amountPaise) ? Math.round(amountPaise) : 0;
  const rupees = safePaise / 100;
  if (Math.abs(safePaise) % 100 === 0) {
    return inrFormatter.format(rupees);
  }
  return inrFractionalFormatter.format(rupees);
}

/**
 * Returns the confirmed price in integer paise for a specific individual pack variant.
 */
export function getConfiguredVariantPricePaise(
  variantKey: PricedVariantKey,
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): number | null {
  const variantPrice = config.variants?.[variantKey];
  if (typeof variantPrice === 'number' && Number.isFinite(variantPrice)) {
    return Math.max(0, Math.round(variantPrice));
  }
  if (variantKey === 'calm-28') {
    return getUnitPricePaise('bergamot', config);
  }
  if (variantKey === 'period-28') {
    return getUnitPricePaise('fig', config);
  }
  return null;
}

/**
 * Returns the active default unit price (28-bite Everyday Pack) in integer paise
 * for a product slot. Prefers `approvedPricePaise`, falling back to `previewPricePaise`, or `null`.
 */
export function getUnitPricePaise(
  productId: ProductSlotId,
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): number | null {
  const entry = config.products[productId];
  if (!entry) return null;
  if (entry.approvedPricePaise !== null) {
    return Math.max(0, Math.round(entry.approvedPricePaise));
  }
  if (entry.previewPricePaise !== null) {
    return Math.max(0, Math.round(entry.previewPricePaise));
  }
  return null;
}

/**
 * Returns the lowest confirmed starting price (10-bite Trial Pack) in integer paise
 * for a product slot, falling back to its unit price if no starting price is configured.
 */
export function getStartingPricePaise(
  productId: ProductSlotId,
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): number | null {
  const entry = config.products[productId];
  if (!entry) return null;
  if (
    typeof entry.startingPricePaise === 'number' &&
    Number.isFinite(entry.startingPricePaise)
  ) {
    return Math.max(0, Math.round(entry.startingPricePaise));
  }
  const trialKey: PricedVariantKey =
    productId === 'bergamot' ? 'calm-10' : 'period-10';
  const trialPrice = config.variants?.[trialKey];
  if (typeof trialPrice === 'number' && Number.isFinite(trialPrice)) {
    return Math.max(0, Math.round(trialPrice));
  }
  return getUnitPricePaise(productId, config);
}

/**
 * Formats a product's lowest starting INR price (e.g. "₹450" for Calm, "₹499" for Period).
 */
export function formatStartingPrice(
  productId: ProductSlotId,
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): string {
  const paise = getStartingPricePaise(productId, config);
  if (paise === null) return PRICE_COMING_SOON_LABEL;
  return formatPricePaise(paise);
}

/**
 * Formats a product's default single-unit INR price, or returns "Price Coming Soon"
 * when neither an approved nor preview price is configured.
 */
export function formatUnitPrice(
  productId: ProductSlotId,
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): string {
  const paise = getUnitPricePaise(productId, config);
  if (paise === null) return PRICE_COMING_SOON_LABEL;
  return formatPricePaise(paise);
}

/**
 * Calculates an exact line-item total in integer paise with zero floating-point drift.
 */
export function calculateLineTotalPaise(
  productId: ProductSlotId,
  quantity: number,
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): number | null {
  const unitPaise = getUnitPricePaise(productId, config);
  if (unitPaise === null) return null;
  const safeQty = Math.max(0, Math.floor(quantity));
  return unitPaise * safeQty;
}

/**
 * Formats a quantity-multiplied line total in INR or returns "Price Coming Soon".
 */
export function formatLineTotal(
  productId: ProductSlotId,
  quantity: number,
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): string {
  const totalPaise = calculateLineTotalPaise(productId, quantity, config);
  if (totalPaise === null) return PRICE_COMING_SOON_LABEL;
  return formatPricePaise(totalPaise);
}

/**
 * Calculates bundle total in integer paise using standard sum of configured unit prices
 * (or approved bundle price only when explicitly approved for a 1+1 pair).
 */
export function calculateBundleTotalPaise(
  calmQty: number,
  periodQty: number,
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): number | null {
  const safeCalm = Math.max(0, Math.floor(calmQty));
  const safePeriod = Math.max(0, Math.floor(periodQty));

  if (
    config.pricingApproved &&
    config.approvedBundlePricePaise !== null &&
    safeCalm === 1 &&
    safePeriod === 1
  ) {
    return Math.max(0, Math.round(config.approvedBundlePricePaise));
  }

  const calmPaise = getUnitPricePaise('bergamot', config);
  const periodPaise = getUnitPricePaise('fig', config);

  if ((safeCalm > 0 && calmPaise === null) || (safePeriod > 0 && periodPaise === null)) {
    return null;
  }

  return safeCalm * (calmPaise ?? 0) + safePeriod * (periodPaise ?? 0);
}

/**
 * Returns true only when business pricing is explicitly approved, every product
 * has a verified approved price, AND a live payment gateway is connected.
 */
export function isLiveCheckoutAllowed(
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): boolean {
  if (!config.pricingApproved) return false;
  if (config.paymentGatewayConnected === false) return false;
  return Object.values(config.products).every(
    (entry) => entry.approvedPricePaise !== null && entry.approvedPricePaise > 0,
  );
}

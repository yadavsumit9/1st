import type { ProductSlotId } from '../theme/happimeTheme';

/**
 * AUTHORITATIVE HAPPIME INR PRICING CONFIGURATION
 * ---------------------------------------------------------------------------
 * Single source of truth for all product prices, bundle totals, and currency
 * formatting across Hero, Product Cards, Bundle Builder, Cart, and Modals.
 *
 * HOW TO ENTER FINAL APPROVED RETAIL PRICES:
 * 1. Set `approvedPricePaise` for each product in integer paise
 *    (for example, ₹499 = 49900, ₹499.50 = 49950).
 * 2. Optionally set `approvedBundlePricePaise` if an approved bundle price
 *    exists; keep `null` for standard sum of unit prices.
 * 3. Change `pricingApproved` to `true` only once final retail prices are
 *    signed off by the business and a live Indian payment gateway is connected.
 *
 * While `pricingApproved` is `false`, clearly labelled preview prices are used
 * to demonstrate cart and bundle calculations and live checkout stays disabled.
 */
export interface ProductPriceEntry {
  readonly productId: ProductSlotId;
  readonly displayName: string;
  /** Final business-approved selling price in integer paise (null until approved). */
  readonly approvedPricePaise: number | null;
  /** Development preview price in integer paise for demonstrating cart/bundle math. */
  readonly previewPricePaise: number | null;
}

export interface HappiMePricingConfig {
  readonly currency: 'INR';
  readonly currencySymbol: '₹';
  readonly locale: 'en-IN';
  /** Must remain false until final retail prices are approved by the business. */
  readonly pricingApproved: boolean;
  /** Optional approved fixed bundle price for 1+1 pair in integer paise (null = sum of units). */
  readonly approvedBundlePricePaise: number | null;
  readonly products: Record<ProductSlotId, ProductPriceEntry>;
}

export const HAPPIME_PRICING_CONFIG: HappiMePricingConfig = {
  currency: 'INR',
  currencySymbol: '₹',
  locale: 'en-IN',
  pricingApproved: false,
  approvedBundlePricePaise: null,
  products: {
    bergamot: {
      productId: 'bergamot',
      displayName: 'Happy Calm Bites',
      approvedPricePaise: null,
      previewPricePaise: 49900,
    },
    fig: {
      productId: 'fig',
      displayName: 'Happy Period Bites',
      approvedPricePaise: null,
      previewPricePaise: 54900,
    },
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
 * Whole rupees display without trailing decimals (e.g. ₹499, ₹1,25,000);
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
 * Returns the active unit price in integer paise for a product slot.
 * Prefers `approvedPricePaise`, falling back to `previewPricePaise`, or `null`.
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
 * Formats a product's single-unit INR price, or returns "Price Coming Soon"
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
 * Returns true only when business pricing is explicitly approved and every
 * product has a verified approved price.
 */
export function isLiveCheckoutAllowed(
  config: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): boolean {
  if (!config.pricingApproved) return false;
  return Object.values(config.products).every(
    (entry) => entry.approvedPricePaise !== null && entry.approvedPricePaise > 0,
  );
}

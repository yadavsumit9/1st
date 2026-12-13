import type { FlavourId } from '../data/products';
import type { ProductIngredientHighlight } from '../data/happimeContent';
import {
  getVariantForFlavourAndPack,
  type PackSize,
  type ProductVariantId,
} from './productVariants';

/**
 * Authoritative Design Variation 01 editorial colour tokens for Section 03
 * (THE THOUGHT BEHIND EVERY BITE — Chocolate Discovery).
 *
 * Scoped strictly to #ingredients without mutating the global site theme.
 * Preserves the warm ivory canvas in BOTH Calm Bites and Period Bites modes.
 */
export const DISCOVERY_EDITORIAL_PALETTE = {
  /** Warm editorial ivory surface shared across both products */
  canvasIvory: '#FFF7EF',
  /** Official HappiMe Deep Teal */
  deepTeal: '#0B6477',
  /** Official HappiMe Dark Teal */
  darkTeal: '#073D49',
  /** Official HappiMe Peach Pink */
  peachPink: '#F7B5AD',
  /** Refined muted peach stroke for underline & corner linework */
  peachStroke: '#EA9E95',
  /** Official HappiMe Dark Rose */
  darkRose: '#632E36',
  /** Rich dark chocolate-brown editorial serif title ink */
  chocolateTitle: '#3D221B',
  /** Softened cocoa-rose title ink for Period Bites editorial balance */
  periodTitle: '#5A2931',
  /** Primary body ink with high WCAG AA+ contrast on #FFF7EF */
  bodyInk: '#4A3A35',
  /** Secondary supporting subtitle ink (high contrast on #FFF7EF) */
  subtitleInk: '#5E4E48',
  /** Architectural thin hairline divider */
  dividerLine: 'rgba(11, 100, 119, 0.22)',
  /** Subtle horizontal rule inside left/right ingredient columns */
  dividerHorizontal: 'rgba(11, 100, 119, 0.18)',
  /** Hover-extended delicate accent rule */
  accentRuleHover: '#0B6477',
  /** Soft warm white capsule fill for inactive segmented switcher */
  capsuleIvory: '#FFFBF7',
} as const;

export type DiscoveryPurchaseIntent = 'add-to-bag' | 'buy-now';

export type DiscoveryPurchaseResolution =
  | {
      readonly type: 'open-pack-selection';
      readonly flavourId: FlavourId;
      readonly intent: DiscoveryPurchaseIntent;
    }
  | {
      readonly type: DiscoveryPurchaseIntent;
      readonly flavourId: FlavourId;
      readonly packSize: PackSize;
      readonly quantity: number;
      readonly variantId: ProductVariantId;
      readonly packName: string;
      readonly unitPricePaise: number;
      readonly unitPriceInr: number;
    };

/**
 * Formats the editorial eyebrow matching Design Variation 01:
 * "THE THOUGHT BEHIND EVERY BITE — PRODUCT 01" (Calm Bites)
 * "THE THOUGHT BEHIND EVERY BITE — PRODUCT 02" (Period Bites)
 */
export function formatDiscoveryEyebrow(
  eyebrowPrefix: string,
  editionLabel: string,
): string {
  const cleanPrefix = eyebrowPrefix.trim();
  const cleanEdition = editionLabel.trim();
  if (!cleanEdition) return cleanPrefix;
  return `${cleanPrefix} — ${cleanEdition}`;
}

/**
 * Returns the segmented pill slider index for smooth 250–350ms active pill glide:
 * 0 -> 01 — CALM BITES (bergamot)
 * 1 -> 02 — PERIOD BITES (fig)
 */
export function getDiscoverySelectorSlideIndex(flavourId: FlavourId): 0 | 1 {
  return flavourId === 'bergamot' ? 0 : 1;
}

/**
 * Returns restrained product-specific editorial ink & subtle accent pairing while
 * preserving the warm ivory (#FFF7EF) environment and Deep Teal primary controls
 * across both Calm Bites and Period Bites.
 */
export function getDiscoveryEditorialTone(flavourId: FlavourId): {
  readonly titleColor: string;
  readonly productNameColor: string;
  readonly activeDotColor: string;
  readonly eyebrowRuleColor: string;
  readonly capsuleBg: string;
  readonly capsuleHoverBg: string;
} {
  if (flavourId === 'fig') {
    return {
      titleColor: DISCOVERY_EDITORIAL_PALETTE.periodTitle,
      productNameColor: DISCOVERY_EDITORIAL_PALETTE.darkRose,
      activeDotColor: DISCOVERY_EDITORIAL_PALETTE.peachStroke,
      eyebrowRuleColor: 'rgba(99, 46, 54, 0.30)',
      capsuleBg: DISCOVERY_EDITORIAL_PALETTE.deepTeal,
      capsuleHoverBg: DISCOVERY_EDITORIAL_PALETTE.darkTeal,
    };
  }
  return {
    titleColor: DISCOVERY_EDITORIAL_PALETTE.chocolateTitle,
    productNameColor: DISCOVERY_EDITORIAL_PALETTE.darkTeal,
    activeDotColor: DISCOVERY_EDITORIAL_PALETTE.peachPink,
    eyebrowRuleColor: 'rgba(11, 100, 119, 0.32)',
    capsuleBg: DISCOVERY_EDITORIAL_PALETTE.deepTeal,
    capsuleHoverBg: DISCOVERY_EDITORIAL_PALETTE.darkTeal,
  };
}

/**
 * Authoritative purchase resolver for the Chocolate Discovery section buttons.
 *
 * Enforces §17–18:
 * - Never silently purchases an arbitrary pack size when the customer has not
 *   explicitly selected a pack variant yet: routes to the existing pack-selection
 *   experience first.
 * - When the customer HAS explicitly selected a valid pack variant for the active
 *   product, executes Add to Bag / Buy Now with that exact variant and verified price.
 */
export function resolveDiscoveryPurchaseAction(params: {
  intent: DiscoveryPurchaseIntent;
  flavourId: FlavourId;
  hasExplicitPackSelection: boolean;
  selectedPackSize: PackSize;
  selectedQuantity?: number;
}): DiscoveryPurchaseResolution {
  const {
    intent,
    flavourId,
    hasExplicitPackSelection,
    selectedPackSize,
    selectedQuantity = 1,
  } = params;

  if (!hasExplicitPackSelection) {
    return {
      type: 'open-pack-selection',
      flavourId,
      intent,
    };
  }

  const variant = getVariantForFlavourAndPack(flavourId, selectedPackSize);
  const effectivePricePaise = variant.approvedPricePaise ?? variant.previewPricePaise;
  if (!variant.purchaseEligible || effectivePricePaise === null) {
    return {
      type: 'open-pack-selection',
      flavourId,
      intent,
    };
  }

  const safeQuantity = Math.max(1, Math.min(12, Math.floor(selectedQuantity || 1)));

  return {
    type: intent,
    flavourId,
    packSize: variant.packSize,
    quantity: safeQuantity,
    variantId: variant.variantId,
    packName: variant.packName,
    unitPricePaise: effectivePricePaise,
    unitPriceInr: effectivePricePaise / 100,
  };
}

/**
 * Validates that the 4 rendered ingredient blocks preserve exact authoritative order,
 * slot mapping, and strict product-ingredient separation (no Iron in Calm Bites;
 * no Calcium in Period Bites; no invented claims such as bloating/water retention).
 */
export function validateDiscoveryIngredientsIntegrity(
  flavourId: FlavourId,
  highlights: readonly ProductIngredientHighlight[],
): { readonly ok: boolean; readonly reason?: string } {
  if (highlights.length !== 4) {
    return { ok: false, reason: `Expected 4 highlights, received ${highlights.length}` };
  }

  const expectedSlots = ['upper-left', 'lower-left', 'upper-right', 'lower-right'] as const;
  const expectedNumbers = ['01', '02', '03', '04'] as const;

  for (let i = 0; i < 4; i += 1) {
    if (highlights[i].slot !== expectedSlots[i]) {
      return {
        ok: false,
        reason: `Slot mismatch at index ${i}: expected ${expectedSlots[i]}, got ${highlights[i].slot}`,
      };
    }
    if (highlights[i].number !== expectedNumbers[i]) {
      return {
        ok: false,
        reason: `Number mismatch at index ${i}: expected ${expectedNumbers[i]}, got ${highlights[i].number}`,
      };
    }
  }

  const combinedText = highlights
    .map((h) => `${h.title} ${h.description}`)
    .join(' ')
    .toLowerCase();

  if (combinedText.includes('bloat') || combinedText.includes('water retention')) {
    return {
      ok: false,
      reason: 'Detected unapproved generated claim (bloating / water retention)',
    };
  }

  if (flavourId === 'bergamot') {
    const hasIron = highlights.some(
      (h) => h.marker === 'iron' || /\biron\b/i.test(h.title),
    );
    const hasCalcium = highlights.some(
      (h) => h.marker === 'calcium' || /calcium|कैल्शियम/i.test(h.title),
    );
    if (hasIron) {
      return { ok: false, reason: 'Calm Bites must not include Iron' };
    }
    if (!hasCalcium) {
      return { ok: false, reason: 'Calm Bites must include Calcium' };
    }
  } else {
    const hasCalcium = highlights.some(
      (h) => h.marker === 'calcium' || /\bcalcium\b/i.test(h.title),
    );
    const hasIron = highlights.some(
      (h) => h.marker === 'iron' || /iron|आयरन/i.test(h.title),
    );
    if (hasCalcium) {
      return { ok: false, reason: 'Period Bites must not include Calcium' };
    }
    if (!hasIron) {
      return { ok: false, reason: 'Period Bites must include Iron' };
    }
  }

  return { ok: true };
}

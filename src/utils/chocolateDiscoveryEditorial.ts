import type { FlavourId } from '../data/products';
import type { ProductIngredientHighlight } from '../data/happimeContent';
import { getThemeForSlot } from '../theme/happimeTheme';

export interface DiscoverySectionPalette {
  readonly background: string;
  readonly ambientGlow: string;
  readonly ink: string;
  readonly subtitleInk: string;
  readonly eyebrowInk: string;
  readonly pointHeading: string;
  readonly pointDescription: string;
  readonly pointAccent: string;
  readonly pointNumber: string;
  readonly pointBadgeBg: string;
  readonly pointBadgeBorder: string;
  readonly pointSeparator: string;
  readonly dividerGradient: string;
  readonly dividerSolid: string;
  readonly activeBtnBg: string;
  readonly activeBtnFg: string;
  readonly inactiveBtnBorder: string;
  readonly inactiveBtnFg: string;
  readonly contactShadow: string;
}

/**
 * Returns the restored original Chocolate Discovery palette for Calm Bites
 * (Deep Teal #0B6477) and Period Bites (Peach Pink #F7B5AD), paired with
 * high-contrast refined highlight tokens for the four ingredient points.
 */
export function getDiscoverySectionPalette(
  flavourId: FlavourId,
): DiscoverySectionPalette {
  const theme = getThemeForSlot(flavourId);

  if (flavourId === 'fig') {
    return {
      background: theme.ingredientBg, // #F7B5AD Peach Pink
      ambientGlow: theme.ingredientGlow,
      ink: theme.ingredientInk, // #482128 Dark Rose
      subtitleInk: theme.ingredientMuted, // #632E36 Deep Rose
      eyebrowInk: theme.ingredientAccent, // #632E36 Deep Rose
      pointHeading: '#482128', // Dark Rose heading (8.19:1 AAA on #F7B5AD)
      pointDescription: '#52232B', // High-contrast readable dark rose description
      pointAccent: '#632E36', // Refined Dark Rose accent bar & icon
      pointNumber: '#482128', // Crisp tabular number ink
      pointBadgeBg: 'rgba(99, 46, 54, 0.08)',
      pointBadgeBorder: 'rgba(99, 46, 54, 0.26)',
      pointSeparator: 'rgba(99, 46, 54, 0.36)',
      dividerGradient:
        'linear-gradient(90deg, rgba(99, 46, 54, 0.36) 0%, rgba(99, 46, 54, 0.16) 68%, rgba(99, 46, 54, 0) 100%)',
      dividerSolid: 'rgba(99, 46, 54, 0.24)',
      activeBtnBg: theme.ingredientActiveBtnBg, // #632E36
      activeBtnFg: theme.ingredientActiveBtnFg, // #FFFFFF
      inactiveBtnBorder: 'rgba(99, 46, 54, 0.36)',
      inactiveBtnFg: '#482128',
      contactShadow:
        'radial-gradient(ellipse at center, rgba(72, 33, 40, 0.24) 0%, rgba(72, 33, 40, 0.06) 56%, rgba(72, 33, 40, 0) 100%)',
    };
  }

  return {
    background: theme.ingredientBg, // #0B6477 Deep Teal
    ambientGlow: theme.ingredientGlow,
    ink: theme.ingredientInk, // #FFFFFF White
    subtitleInk: theme.ingredientMuted, // #E5F3F5 Soft Teal
    eyebrowInk: theme.ingredientAccent, // #A4E5EC Readable Light Teal
    pointHeading: '#FFFFFF', // Crisp White heading on #0B6477
    pointDescription: 'rgba(241, 250, 251, 0.94)', // High-contrast light description
    pointAccent: '#65C4CF', // Light Teal accent bar & icon
    pointNumber: '#A4E5EC', // Readable Light Teal tabular number
    pointBadgeBg: 'rgba(101, 196, 207, 0.13)',
    pointBadgeBorder: 'rgba(164, 229, 236, 0.34)',
    pointSeparator: 'rgba(164, 229, 236, 0.42)',
    dividerGradient:
      'linear-gradient(90deg, rgba(101, 196, 207, 0.54) 0%, rgba(101, 196, 207, 0.22) 68%, rgba(101, 196, 207, 0) 100%)',
    dividerSolid: 'rgba(101, 196, 207, 0.34)',
    activeBtnBg: theme.ingredientActiveBtnBg, // #FFFFFF
    activeBtnFg: theme.ingredientActiveBtnFg, // #073D49
    inactiveBtnBorder: 'rgba(164, 229, 236, 0.42)',
    inactiveBtnFg: '#FFFFFF',
    contactShadow:
      'radial-gradient(ellipse at center, rgba(5, 45, 54, 0.36) 0%, rgba(5, 45, 54, 0.10) 56%, rgba(5, 45, 54, 0) 100%)',
  };
}

/**
 * Formats the original eyebrow:
 * "THE THOUGHT BEHIND EVERY BITE · Product 01" (Calm Bites)
 * "THE THOUGHT BEHIND EVERY BITE · Product 02" (Period Bites)
 */
export function formatDiscoveryEyebrow(
  eyebrowPrefix: string,
  editionLabel: string,
): string {
  const cleanPrefix = eyebrowPrefix.trim();
  const cleanEdition = editionLabel.trim();
  if (!cleanEdition) return cleanPrefix;
  return `${cleanPrefix} · ${cleanEdition}`;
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

/**
 * Single authoritative customer-facing brand name constant and casing helpers.
 * Only 'H' and 'M' are uppercase; every other letter is lowercase; zero spaces.
 */
export const BRAND_NAME = 'HappiMe' as const;

export interface BrandTextSegment {
  readonly text: string;
  readonly isBrand: boolean;
}

/**
 * Matches customer-facing brand name variations (HAPPIME, happime, Happime,
 * HAPPIMe, Happi Me, HAPPI ME, Happy Me, HappyMe, HAPPYME, HappiMe) while
 * excluding technical identifiers/URLs/emails and never touching product names
 * like "Happy Calm Bites" or "Happy Period Bites".
 */
const BRAND_VARIATION_PATTERN =
  /(?<![A-Za-z0-9_.\-/])(?:happi\s*me|happy\s*me)(?![A-Za-z0-9_\-/]|\.[A-Za-z0-9])/gi;

/**
 * Normalizes any incorrect customer-facing spelling/capitalisation of the brand
 * name to the single approved spelling: "HappiMe".
 */
export function normalizeBrandName(text: string): string {
  return text.replace(BRAND_VARIATION_PATTERN, BRAND_NAME);
}

/**
 * Splits a customer-facing string into alternating plain and brand segments so
 * UI components inside uppercase/lowercase/capitalize containers can wrap only
 * the brand name in `text-transform: none` without altering surrounding text.
 */
export function splitBrandText(text: string): BrandTextSegment[] {
  if (!text) return [];
  const normalized = normalizeBrandName(text);
  const segments: BrandTextSegment[] = [];
  let lastIndex = 0;

  BRAND_VARIATION_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = BRAND_VARIATION_PATTERN.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        text: normalized.slice(lastIndex, match.index),
        isBrand: false,
      });
    }
    segments.push({
      text: BRAND_NAME,
      isBrand: true,
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < normalized.length) {
    segments.push({
      text: normalized.slice(lastIndex),
      isBrand: false,
    });
  }

  return segments;
}

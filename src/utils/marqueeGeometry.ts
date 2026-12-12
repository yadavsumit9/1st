export type MarqueeViewportTier = 'mobile' | 'tablet' | 'desktop' | 'ultrawide';

export interface MarqueeSpec {
  tier: MarqueeViewportTier;
  heightPx: number;
  angleDeg: number;
  fontSizePx: number;
  gapPx: number;
  diamondSizePx: number;
  overscanPx: number;
  durationSec: number;
  heroClearancePx: number;
  storyClearancePx: number;
}

export interface MarqueeCoverageAnalysis {
  tier: MarqueeViewportTier;
  viewportWidth: number;
  heightPx: number;
  halfHeightPx: number;
  angleDeg: number;
  edgeVerticalDropPx: number;
  seamOverlapMarginPx: number;
  coversSeamCompletely: boolean;
  effectiveHorizontalCoveragePx: number;
  coversViewportWidthCompletely: boolean;
  maxVerticalEncroachmentPx: number;
}

/**
 * Single source of truth for HappiMe's responsive boundary-bridging marquee dimensions.
 * Kept strictly in sync with the responsive CSS custom properties in src/index.css.
 */
export const MARQUEE_SPECS: Record<MarqueeViewportTier, MarqueeSpec> = {
  mobile: {
    tier: 'mobile',
    heightPx: 58,
    angleDeg: -1.65,
    fontSizePx: 13.5,
    gapPx: 24,
    diamondSizePx: 7,
    overscanPx: 140,
    durationSec: 36,
    heroClearancePx: 48,
    storyClearancePx: 64,
  },
  tablet: {
    tier: 'tablet',
    heightPx: 72,
    angleDeg: -1.5,
    fontSizePx: 16,
    gapPx: 30,
    diamondSizePx: 7.5,
    overscanPx: 140,
    durationSec: 42,
    heroClearancePx: 64,
    storyClearancePx: 80,
  },
  desktop: {
    tier: 'desktop',
    heightPx: 84,
    angleDeg: -1.35,
    fontSizePx: 18,
    gapPx: 34,
    diamondSizePx: 8,
    overscanPx: 160,
    durationSec: 46,
    heroClearancePx: 80,
    storyClearancePx: 96,
  },
  ultrawide: {
    tier: 'ultrawide',
    heightPx: 92,
    angleDeg: -1.05,
    fontSizePx: 19,
    gapPx: 38,
    diamondSizePx: 8.5,
    overscanPx: 180,
    durationSec: 50,
    heroClearancePx: 88,
    storyClearancePx: 112,
  },
};

export function getMarqueeViewportTier(viewportWidth: number): MarqueeViewportTier {
  if (viewportWidth >= 1900) return 'ultrawide';
  if (viewportWidth >= 1024) return 'desktop';
  if (viewportWidth >= 640) return 'tablet';
  return 'mobile';
}

export function getMarqueeSpecForViewport(viewportWidth: number): MarqueeSpec {
  return MARQUEE_SPECS[getMarqueeViewportTier(viewportWidth)];
}

/**
 * Calculates exact diagonal ribbon coverage across a horizontal section seam (y = 0)
 * when the ribbon's vertical center is anchored directly at y = 0.
 *
 * A strip of height H rotated by angle θ across viewport width W drops by
 * Δy = (W / 2) * tan(|θ|) at the left/right viewport edges.
 * The horizontal seam is 100% hidden across the entire viewport iff:
 *   H / 2 > Δy   (seamOverlapMarginPx > 0).
 */
export function analyzeMarqueeSeamCoverage(
  viewportWidth: number,
  spec: MarqueeSpec = getMarqueeSpecForViewport(viewportWidth),
): MarqueeCoverageAnalysis {
  const safeWidth = Math.max(280, viewportWidth);
  const absRad = (Math.abs(spec.angleDeg) * Math.PI) / 180;
  const halfHeightPx = spec.heightPx / 2;
  const edgeVerticalDropPx = (safeWidth / 2) * Math.tan(absRad);
  const seamOverlapMarginPx = halfHeightPx - edgeVerticalDropPx;

  const ribbonTotalWidth = safeWidth + spec.overscanPx;
  const effectiveHorizontalCoveragePx =
    ribbonTotalWidth * Math.cos(absRad) - spec.heightPx * Math.sin(absRad);

  const maxVerticalEncroachmentPx = halfHeightPx + edgeVerticalDropPx;

  return {
    tier: spec.tier,
    viewportWidth: safeWidth,
    heightPx: spec.heightPx,
    halfHeightPx,
    angleDeg: spec.angleDeg,
    edgeVerticalDropPx: Number(edgeVerticalDropPx.toFixed(2)),
    seamOverlapMarginPx: Number(seamOverlapMarginPx.toFixed(2)),
    coversSeamCompletely: seamOverlapMarginPx > 0,
    effectiveHorizontalCoveragePx: Number(effectiveHorizontalCoveragePx.toFixed(2)),
    coversViewportWidthCompletely: effectiveHorizontalCoveragePx > safeWidth,
    maxVerticalEncroachmentPx: Number(maxVerticalEncroachmentPx.toFixed(2)),
  };
}

/**
 * Builds one half of an exact 2-group seamless marquee track.
 * Repeating the phrase list `repeatsPerGroup` times inside each half ensures
 * a single half exceeds even 4K ultrawide viewports, while rendering two identical
 * halves with translate3d(0) -> translate3d(-50%) guarantees 0.00px loop discontinuity.
 */
export function buildMarqueeGroupItems(
  items: readonly string[],
  repeatsPerGroup = 2,
): string[] {
  if (items.length === 0 || repeatsPerGroup < 1) return [];
  const out: string[] = [];
  for (let i = 0; i < repeatsPerGroup; i += 1) {
    for (const phrase of items) {
      out.push(phrase);
    }
  }
  return out;
}

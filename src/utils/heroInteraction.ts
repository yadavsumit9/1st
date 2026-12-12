import type { FlavourId } from '../data/products';

export interface HeroWordmarkConfig {
  fullText: string;
  mobileLines: [string, string];
  desktopFontSize: string;
  mobileFontSize: string;
}

/**
 * Individually balanced typography scales for the oversized solid-white Hero
 * background wordmarks so both CALM BITES (10 chars) and PERIOD BITES (12 chars)
 * achieve balanced ~82-90% visual width on desktop without viewport clipping,
 * and deliberate monumental 2-line hierarchy on narrow mobile viewports.
 */
export const HERO_WORDMARK_CONFIG: Record<FlavourId, HeroWordmarkConfig> = {
  bergamot: {
    fullText: 'CALM BITES',
    mobileLines: ['CALM', 'BITES'],
    desktopFontSize: 'clamp(4.4rem, min(14.2vw, 21.5vh), 16.5rem)',
    mobileFontSize: 'clamp(5.2rem, 29.5vw, 8.2rem)',
  },
  fig: {
    fullText: 'PERIOD BITES',
    mobileLines: ['PERIOD', 'BITES'],
    desktopFontSize: 'clamp(3.8rem, min(12.2vw, 19vh), 14.2rem)',
    mobileFontSize: 'clamp(4.05rem, 22.8vw, 6.8rem)',
  },
};

export const HERO_TAP_MAX_DISTANCE_PX = 10;

/**
 * Distinguishes intentional taps/clicks from vertical scrolling or drag gestures.
 */
export function isTapGesture(
  downX: number,
  downY: number,
  upX: number,
  upY: number,
  maxDistancePx = HERO_TAP_MAX_DISTANCE_PX,
): boolean {
  const dx = upX - downX;
  const dy = upY - downY;
  return dx * dx + dy * dy <= maxDistancePx * maxDistancePx;
}

/**
 * Converts viewport pointer coordinates to Three.js normalized device coordinates [-1, 1].
 */
export function clientToNdc(
  clientX: number,
  clientY: number,
  viewportWidth: number,
  viewportHeight: number,
): { x: number; y: number } {
  const safeW = viewportWidth > 0 ? viewportWidth : 1;
  const safeH = viewportHeight > 0 ? viewportHeight : 1;
  return {
    x: (clientX / safeW) * 2 - 1,
    y: -(clientY / safeH) * 2 + 1,
  };
}

/**
 * Resolves a direct 3D product click/tap inside the Hero stage.
 * - Clicking the secondary product returns its FlavourId to trigger product switch.
 * - Clicking the already active product returns null (no animation restart, no cart add).
 * - Clicking empty hero background returns null.
 */
export function resolveHeroProductClick(
  hitFlavour: FlavourId | null,
  activeFlavour: FlavourId,
): FlavourId | null {
  if (!hitFlavour || hitFlavour === activeFlavour) {
    return null;
  }
  return hitFlavour;
}

export interface HeroArrowPlacementInput {
  containerWidth: number;
  containerHeight: number;
  textLeft: number;
  textRight: number;
  textCenterY: number;
  viewportWidth: number;
  safeTopPx?: number;
  safeBottomPx?: number;
}

export interface HeroArrowPlacement {
  buttonSize: number;
  leftX: number;
  rightX: number;
  centerY: number;
  gapPx: number;
  dockedToEdges: boolean;
}

/**
 * Dynamically positions the left/right circular hero navigation arrows directly
 * beside the measured rendered wordmark typography (CALM BITES / PERIOD BITES),
 * vertically centered to the text, with proportional spacing and safe outer-edge
 * fallback clamping on narrower screens so arrows never clip or overlap UI chrome.
 */
export function computeHeroArrowPlacement(
  input: HeroArrowPlacementInput,
): HeroArrowPlacement {
  const cw = Math.max(1, input.containerWidth);
  const ch = Math.max(1, input.containerHeight);
  const vw = Math.max(1, input.viewportWidth);

  const buttonSize = vw >= 1440 ? 52 : vw >= 1024 ? 48 : 44;
  const preferredGap =
    vw >= 1440 ? 28 : vw >= 1280 ? 24 : vw >= 1024 ? 18 : vw >= 640 ? 14 : 10;
  const minComfortGap = vw >= 1024 ? 12 : 8;
  const safeEdge =
    vw >= 1440 ? 24 : vw >= 1280 ? 20 : vw >= 1024 ? 16 : vw >= 640 ? 12 : 8;

  const availLeft = input.textLeft - safeEdge - buttonSize;
  const availRight = cw - safeEdge - buttonSize - input.textRight;
  const symmetricAvail = Math.min(availLeft, availRight);

  let leftX: number;
  let rightX: number;
  let gapPx: number;
  let dockedToEdges = false;

  if (symmetricAvail >= minComfortGap) {
    gapPx = Math.min(preferredGap, Math.round(symmetricAvail));
    leftX = Math.round(input.textLeft - gapPx - buttonSize);
    rightX = Math.round(input.textRight + gapPx);
  } else {
    dockedToEdges = true;
    leftX = safeEdge;
    rightX = Math.max(safeEdge + buttonSize + 8, Math.round(cw - safeEdge - buttonSize));
    gapPx = Math.max(0, Math.round(Math.min(input.textLeft - (leftX + buttonSize), rightX - input.textRight)));
  }

  // Final safety bounds inside the container
  leftX = Math.max(safeEdge, Math.min(leftX, Math.floor(cw * 0.42) - buttonSize));
  rightX = Math.min(
    Math.round(cw - safeEdge - buttonSize),
    Math.max(rightX, Math.ceil(cw * 0.58)),
  );

  const halfBtn = buttonSize / 2;
  const minY = (input.safeTopPx ?? 0) + halfBtn;
  const maxY = Math.max(minY, ch - (input.safeBottomPx ?? 0) - halfBtn);
  const centerY = Math.round(Math.max(minY, Math.min(maxY, input.textCenterY)));

  return {
    buttonSize,
    leftX,
    rightX,
    centerY,
    gapPx,
    dockedToEdges,
  };
}

/**
 * Distinguishes intentional horizontal product-switching swipes/drags from
 * vertical scrolling, taps, or diagonal gestures.
 */
export function isHorizontalSwipeGesture(
  dx: number,
  dy: number,
  thresholdPx = 44,
  dominanceRatio = 1.4,
): boolean {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  return absX >= thresholdPx && absX > absY * dominanceRatio;
}


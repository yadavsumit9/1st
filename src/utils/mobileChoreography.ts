import type { SlotAnchorMetrics } from './desktopScale';
import type { StageSceneId } from './stageChoreography';

export interface MobileHeroPlacement {
  activeX: number;
  activeY: number;
  activeScale: number;
  secondaryX: number;
  secondaryY: number;
  secondaryScale: number;
}

export interface MobileSlotPlacement {
  x: number;
  y: number;
  scale: number;
}

export interface MobileStickyBarParams {
  viewportWidth: number;
  viewportHeight: number;
  heroCtaOutOfView: boolean;
  activeScene: StageSceneId;
  footerInView: boolean;
  pairingInView?: boolean;
  mobileMenuOpen: boolean;
  cartOpen: boolean;
  detailModalOpen: boolean;
  keyboardLikelyOpen?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Computes exact camera-FOV-grounded mobile Hero placement for both the primary
 * active jar and recessed secondary jar inside [data-mobile-hero-slot].
 *
 * Guarantees:
 * - Active jar fills ~72–78% of the dedicated mobile product stage height
 *   (zero lid or base clipping across 320×568 through 480×960 and 768×1024).
 * - Secondary jar sits cleanly beside & behind the active jar at ~50–58%
 *   apparent height and remains fully inside the horizontal viewport bounds
 *   for reliable tap-to-switch interaction.
 */
export function computeMobileHeroPlacement(params: {
  slot: SlotAnchorMetrics;
  jarWorldHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  cameraFovDeg?: number;
  cameraZ?: number;
  activeZ?: number;
  secondaryZ?: number;
}): MobileHeroPlacement {
  const {
    slot,
    jarWorldHeight,
    viewportWidth,
    viewportHeight,
    cameraFovDeg = 30,
    cameraZ = 8.6,
    activeZ = 0.22,
    secondaryZ = -0.68,
  } = params;

  const safeW = Math.max(300, viewportWidth || 390);
  const safeH = Math.max(360, viewportHeight || 844);
  const aspect = safeW / safeH;

  const activeDist = cameraZ - activeZ;
  const visibleWorldHeight =
    2 * Math.tan((cameraFovDeg * Math.PI) / 360) * activeDist;
  const visibleWorldWidth = visibleWorldHeight * aspect;

  // Jar natural aspect ratio (diameter / height ~= 0.727)
  const jarWorldWidth = jarWorldHeight * 0.727;

  // Target ~75% of the mobile hero stage height, bounded by horizontal safety cap
  const targetSlotFill = safeW >= 640 ? 0.76 : 0.75;
  const desiredFractionOfCanvas = clamp(slot.heightRatio, 0.22, 0.52) * targetSlotFill;
  const scaleByHeight =
    (desiredFractionOfCanvas * visibleWorldHeight) / Math.max(0.5, jarWorldHeight);

  // Keep active jar <= 45% of narrow phone width so secondary jar never clips off-screen
  const maxWidthFraction = safeW < 360 ? 0.43 : safeW < 640 ? 0.45 : 0.36;
  const scaleByWidth =
    (maxWidthFraction * visibleWorldWidth) / Math.max(0.4, jarWorldWidth);

  const activeScale = Number(clamp(Math.min(scaleByHeight, scaleByWidth), 0.34, 0.64).toFixed(4));

  // Secondary jar: ~0.62x world scale at recessed Z => ~54-56% apparent visual height
  const secondaryScale = Number((activeScale * 0.62).toFixed(4));

  // Compute active jar half-width in NDC [-1, 1] at activeZ
  const activeHalfWidthNdc =
    ((jarWorldWidth * activeScale) / Math.max(0.5, visibleWorldWidth));
  const perspectiveRatio = activeDist / (cameraZ - secondaryZ);
  const secondaryHalfWidthNdc =
    activeHalfWidthNdc * 0.62 * perspectiveRatio;

  // Shift active jar slightly left of slot center and place secondary jar cleanly to its right
  const activeOffsetX = clamp(activeHalfWidthNdc * 0.36, 0.09, 0.17);
  const activeX = Number((slot.x - activeOffsetX).toFixed(4));

  const desiredSecondaryX =
    activeX + activeHalfWidthNdc * 0.92 + secondaryHalfWidthNdc * 0.68;
  const maxSafeSecondaryX = 0.92 - secondaryHalfWidthNdc;
  const secondaryX = Number(
    clamp(desiredSecondaryX, activeX + 0.26, maxSafeSecondaryX).toFixed(4),
  );

  const activeY = Number((slot.y + 0.005).toFixed(4));
  const secondaryY = Number((slot.y - 0.025).toFixed(4));

  return {
    activeX,
    activeY,
    activeScale,
    secondaryX,
    secondaryY,
    secondaryScale,
  };
}

/**
 * Computes exact camera-FOV-grounded placement for the travelling 3D V2 jar
 * inside Section 03 (Mobile Discovery & Chocolate Splash Arena).
 */
export function computeMobileDiscoveryPlacement(params: {
  slot: SlotAnchorMetrics;
  jarWorldHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  cameraFovDeg?: number;
  cameraZ?: number;
  jarZ?: number;
}): MobileSlotPlacement {
  const {
    slot,
    jarWorldHeight,
    viewportWidth,
    viewportHeight,
    cameraFovDeg = 30,
    cameraZ = 8.6,
    jarZ = 0.16,
  } = params;

  const safeW = Math.max(300, viewportWidth || 390);
  const safeH = Math.max(360, viewportHeight || 844);
  const aspect = safeW / safeH;

  const dist = cameraZ - jarZ;
  const visibleWorldHeight = 2 * Math.tan((cameraFovDeg * Math.PI) / 360) * dist;
  const visibleWorldWidth = visibleWorldHeight * aspect;
  const jarWorldWidth = jarWorldHeight * 0.727;

  const targetSlotFill = safeW >= 640 ? 0.72 : 0.74;
  const desiredFractionOfCanvas = clamp(slot.heightRatio, 0.22, 0.56) * targetSlotFill;
  const scaleByHeight =
    (desiredFractionOfCanvas * visibleWorldHeight) / Math.max(0.5, jarWorldHeight);
  const scaleByWidth =
    (0.48 * visibleWorldWidth) / Math.max(0.4, jarWorldWidth);

  const scale = Number(clamp(Math.min(scaleByHeight, scaleByWidth), 0.36, 0.62).toFixed(4));

  return {
    x: Number(slot.x.toFixed(4)),
    y: Number((slot.y + 0.01).toFixed(4)),
    scale,
  };
}

/**
 * Computes exact landing placement for the travelling 3D V2 jar inside the
 * active Collection card's [data-collection-anchor] on mobile so handoff is
 * visually seamless without scale jumps or duplicate product frames.
 */
export function computeMobileCollectionPlacement(params: {
  slot: SlotAnchorMetrics;
  jarWorldHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  cameraFovDeg?: number;
  cameraZ?: number;
  jarZ?: number;
}): MobileSlotPlacement {
  const {
    slot,
    jarWorldHeight,
    viewportWidth,
    viewportHeight,
    cameraFovDeg = 30,
    cameraZ = 8.6,
    jarZ = 0.08,
  } = params;

  const safeW = Math.max(300, viewportWidth || 390);
  const safeH = Math.max(360, viewportHeight || 844);
  const aspect = safeW / safeH;

  const dist = cameraZ - jarZ;
  const visibleWorldHeight = 2 * Math.tan((cameraFovDeg * Math.PI) / 360) * dist;
  const visibleWorldWidth = visibleWorldHeight * aspect;
  const jarWorldWidth = jarWorldHeight * 0.727;

  const desiredFractionOfCanvas = clamp(slot.heightRatio, 0.2, 0.52) * 0.78;
  const scaleByHeight =
    (desiredFractionOfCanvas * visibleWorldHeight) / Math.max(0.5, jarWorldHeight);
  const scaleByWidth =
    (0.48 * visibleWorldWidth) / Math.max(0.4, jarWorldWidth);

  const scale = Number(clamp(Math.min(scaleByHeight, scaleByWidth), 0.36, 0.62).toFixed(4));

  return {
    x: Number(slot.x.toFixed(4)),
    y: Number(slot.y.toFixed(4)),
    scale,
  };
}

/**
 * Determines whether the compact mobile-only Sticky Purchase Bar should be visible.
 *
 * Strict usability & viewport budget rules:
 * 1. Never visible on desktop (>= 1024px).
 * 2. Never visible on short/landscape screens (< 750px height) so combined
 *    header (56px) + sticky bar (56px) = 112px NEVER exceeds 15% of viewport height.
 * 3. Never visible while Hero Buy CTA is visible, or inside Hero, 360° Studio,
 *    Collection, Finale, or Footer.
 * 4. Automatically hidden when Navigation Drawer, Cart Drawer, Specs Modal,
 *    or an on-screen keyboard is active.
 */
export function shouldShowMobileStickyBar(params: MobileStickyBarParams): boolean {
  const {
    viewportWidth,
    viewportHeight,
    heroCtaOutOfView,
    activeScene,
    footerInView,
    pairingInView = false,
    mobileMenuOpen,
    cartOpen,
    detailModalOpen,
    keyboardLikelyOpen = false,
  } = params;

  if (viewportWidth >= 1024) return false;
  if (viewportHeight < 750) return false;
  if (!heroCtaOutOfView) return false;
  if (mobileMenuOpen || cartOpen || detailModalOpen || keyboardLikelyOpen) {
    return false;
  }
  if (footerInView || pairingInView) return false;

  // Show only in editorial storytelling scenes where no inline primary Buy CTA is present
  return (
    activeScene === 'story' ||
    activeScene === 'ingredients' ||
    activeScene === 'craft'
  );
}

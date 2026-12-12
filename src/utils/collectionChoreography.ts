import type { SlotAnchorMetrics } from './desktopScale';
import { clamp01, smoothstep } from './stageChoreography';

export interface CollectionLandingPlacement {
  x: number;
  y: number;
  scale: number;
}

export interface CollectionHandoffBlend {
  /** Opacity of the travelling 3D WebGL jar (1 -> 0 as it settles into card). */
  stageOpacity: number;
  /** Opacity of the local card jar image (0 -> 1 cleanly synchronized with stageOpacity). */
  cardOpacity: number;
  /** Subtle settling scale multiplier (0.985 -> 1) applied to local card jar during handoff. */
  cardScale: number;
  /** True once handoff is complete and WebGL stage can hide completely with zero GPU cost. */
  settled: boolean;
}

export interface CachedDocRect {
  docLeft: number;
  docTop: number;
  width: number;
  height: number;
}

export interface PairingPreset {
  id: 'duo' | 'calm-focus' | 'share';
  label: string;
  sublabel: string;
  bergamotQty: number;
  figQty: number;
}

export const HAPPIME_PAIRING_PRESETS: readonly PairingPreset[] = [
  {
    id: 'duo',
    label: 'Signature Duo',
    sublabel: '1 Calm + 1 Period',
    bergamotQty: 1,
    figQty: 1,
  },
  {
    id: 'calm-focus',
    label: 'Calm Trio',
    sublabel: '2 Calm + 1 Period',
    bergamotQty: 2,
    figQty: 1,
  },
  {
    id: 'share',
    label: 'Share Pack',
    sublabel: '2 Calm + 2 Period',
    bergamotQty: 2,
    figQty: 2,
  },
] as const;

export function getActivePairingPresetId(
  bergamotQty: number,
  figQty: number,
): PairingPreset['id'] | null {
  const match = HAPPIME_PAIRING_PRESETS.find(
    (p) => p.bergamotQty === bergamotQty && p.figQty === figQty,
  );
  return match ? match.id : null;
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Converts a cached document-space DOM rect into live normalized Three.js viewport
 * anchor metrics using pure arithmetic (zero DOM reads / zero layout reflow on scroll).
 */
export function projectCachedRectToAnchor(params: {
  rect: CachedDocRect;
  scrollX: number;
  scrollY: number;
  viewportWidth: number;
  viewportHeight: number;
}): {
  x: number;
  y: number;
  scale: number;
  visible: boolean;
  heightRatio: number;
  bottomEdgeNdc: number;
  topEdgeNdc: number;
  leftEdgeNdc: number;
  rightEdgeNdc: number;
} {
  const { rect, scrollX, scrollY, viewportWidth, viewportHeight } = params;
  const vw = Math.max(1, viewportWidth);
  const vh = Math.max(1, viewportHeight);

  const left = rect.docLeft - scrollX;
  const right = left + rect.width;
  const top = rect.docTop - scrollY;
  const bottom = top + rect.height;

  const cx = left + rect.width * 0.5;
  const cy = top + rect.height * 0.5;

  const x = (cx / vw) * 2 - 1;
  const y = 1 - (cy / vh) * 2;
  const heightRatio = rect.height / vh;
  const topEdgeNdc = 1 - (top / vh) * 2;
  const bottomEdgeNdc = 1 - (bottom / vh) * 2;
  const leftEdgeNdc = (left / vw) * 2 - 1;
  const rightEdgeNdc = (right / vw) * 2 - 1;
  const scale = clamp(rect.height / (vh * 0.52), 0.42, 1.05);
  const visible = bottom > -240 && top < vh + 240;

  return {
    x,
    y,
    scale,
    visible,
    heightRatio,
    bottomEdgeNdc,
    topEdgeNdc,
    leftEdgeNdc,
    rightEdgeNdc,
  };
}

/**
 * Exact camera-FOV-grounded landing placement for the travelling 3D V2 jar
 * inside either desktop or mobile Collection card target (`[data-collection-jar-target]`).
 *
 * Matches the rendered height of the card's target jar image pixel-for-pixel so
 * the crossfade handoff has zero scale pop and lands dead-center inside the
 * active product card (Calm Bites left or Period Bites right).
 */
export function computeCollectionLandingPlacement(params: {
  slot: SlotAnchorMetrics;
  jarWorldHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  isMobile: boolean;
  cameraFovDeg?: number;
  cameraZ?: number;
  jarZ?: number;
}): CollectionLandingPlacement {
  const {
    slot,
    jarWorldHeight,
    viewportWidth,
    viewportHeight,
    isMobile,
    cameraFovDeg = 30,
    cameraZ = 8.6,
    jarZ = 0.08,
  } = params;

  const safeW = Math.max(300, viewportWidth || 1440);
  const safeH = Math.max(360, viewportHeight || 900);
  const aspect = safeW / safeH;

  const dist = cameraZ - jarZ;
  const visibleWorldHeight =
    2 * Math.tan((cameraFovDeg * Math.PI) / 360) * dist;
  const visibleWorldWidth = visibleWorldHeight * aspect;
  const jarWorldWidth = jarWorldHeight * 0.727;

  // Snapshot PNG frames the jar at ~90% of its inner target box height
  const targetHeightFill = isMobile ? 0.9 : 0.91;
  const desiredFractionOfCanvas =
    clamp(slot.heightRatio, 0.16, 0.56) * targetHeightFill;
  const scaleByHeight =
    (desiredFractionOfCanvas * visibleWorldHeight) / Math.max(0.5, jarWorldHeight);

  const maxWidthFraction = isMobile ? 0.52 : 0.28;
  const scaleByWidth =
    (maxWidthFraction * visibleWorldWidth) / Math.max(0.4, jarWorldWidth);

  const scale = Number(
    clamp(Math.min(scaleByHeight, scaleByWidth), 0.34, 0.78).toFixed(4),
  );

  return {
    x: Number(slot.x.toFixed(4)),
    y: Number(slot.y.toFixed(4)),
    scale,
  };
}

/**
 * Computes a tight, overlap-free, reversible crossfade between the travelling
 * 3D WebGL jar and the settled static jar inside the active Collection card.
 *
 * - For `handoffProgress <= 0.68`: 3D jar travels visibly into the exact card slot (`stageOpacity = 1`, `cardOpacity = 0`).
 * - Across `0.68..0.94`: tight smooth crossfade right as the jar reaches its landing coordinate.
 * - For `handoffProgress >= 0.95`: 3D jar is fully hidden (`stageOpacity = 0`, `settled = true`) and card owns slot at `cardOpacity = 1`.
 */
export function computeCollectionHandoffBlend(
  handoffProgress: number,
  reducedMotion = false,
): CollectionHandoffBlend {
  const p = clamp01(handoffProgress);
  if (reducedMotion) {
    const settled = p >= 0.5;
    return {
      stageOpacity: settled ? 0 : 1,
      cardOpacity: settled ? 1 : 0,
      cardScale: 1,
      settled,
    };
  }

  const t = smoothstep(0.66, 0.94, p);
  const stageOpacity = Number((1 - t).toFixed(4));
  const cardOpacity = Number(t.toFixed(4));
  const cardScale = Number((0.985 + 0.015 * t).toFixed(4));
  const settled = t >= 0.99;

  return {
    stageOpacity: settled ? 0 : stageOpacity,
    cardOpacity: settled ? 1 : cardOpacity,
    cardScale,
    settled,
  };
}

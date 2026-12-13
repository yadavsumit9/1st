import type { FlavourId } from '../data/products';
import { TARGET_JAR_WORLD_HEIGHT } from './jarNormalization';

export interface OfficialBottleAssetSpec {
  readonly flavourId: FlavourId;
  /** Original high-resolution uploaded master PNG (kept untouched on disk). */
  readonly masterUrl: string;
  readonly masterWidth: number;
  readonly masterHeight: number;
  /**
   * Tightly trimmed, alpha-cleaned, lossless-alpha WebP display derivative
   * sized to actual visible bottle boundaries with 6px anti-aliased padding.
   */
  readonly displayUrl: string;
  readonly displayWidth: number;
  readonly displayHeight: number;
  /** True visible bottle aspect ratio (width / height) excluding outer transparent margins. */
  readonly visibleAspect: number;
  /** Accessible packaging description matching the supplied updated bottle reference. */
  readonly alt: string;
}

/**
 * Single authoritative configuration for the updated official HappiMe bottle assets.
 *
 * Calm Bites: Deep Teal label + Dark Teal sealing strip (from HappiMe_Calm_Bites_Bottle.png).
 * Period Bites: Pink label + Pink sealing strip (from HappiMe_Period_Bites_Bottle.png).
 *
 * Pouches, individual foil wrappers, and dark chocolate assets remain strictly
 * separate in PRODUCT_FAMILY_ASSETS and are never replaced by bottle visuals.
 */
export const OFFICIAL_BOTTLE_ASSETS: Record<FlavourId, OfficialBottleAssetSpec> = {
  bergamot: {
    flavourId: 'bergamot',
    masterUrl: '/assets/aistudio/HappiMe_Calm_Bites_Bottle_cbb49029.png',
    masterWidth: 1536,
    masterHeight: 2048,
    displayUrl: '/assets/product-family/calm-bottle-official.webp',
    displayWidth: 827,
    displayHeight: 1200,
    visibleAspect: 818 / 1190,
    alt: 'HappiMe Happy Calm Bites dark chocolate transparent bottle with Deep Teal label, Dark Teal sealing strip, and silver foil wrapped bites',
  },
  fig: {
    flavourId: 'fig',
    masterUrl: '/assets/aistudio/HappiMe_Period_Bites_Bottle_b9e0c9be.png',
    masterWidth: 1637,
    masterHeight: 2048,
    displayUrl: '/assets/product-family/period-bottle-official.webp',
    displayWidth: 868,
    displayHeight: 1200,
    visibleAspect: 860 / 1192,
    alt: 'HappiMe Happy Period Bites dark chocolate transparent bottle with pink label, pink sealing strip, and silver foil wrapped bites',
  },
};

export const OFFICIAL_BOTTLE_DISPLAY_URLS: Record<FlavourId, string> = {
  bergamot: OFFICIAL_BOTTLE_ASSETS.bergamot.displayUrl,
  fig: OFFICIAL_BOTTLE_ASSETS.fig.displayUrl,
};

export interface PhotoBottleWorldSize {
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly shadowRadius: number;
  readonly shadowY: number;
}

/**
 * Normalizes each transparent bottle derivative to the exact same visual world height
 * (`TARGET_JAR_WORLD_HEIGHT`) using its actual trimmed image aspect ratio, ensuring
 * consistent perceived scale between Calm Bites and Period Bites without stretching.
 */
export function computePhotoBottleWorldSize(
  flavourId: FlavourId,
  targetWorldHeight = TARGET_JAR_WORLD_HEIGHT,
): PhotoBottleWorldSize {
  const spec = OFFICIAL_BOTTLE_ASSETS[flavourId];
  const aspect = spec.displayWidth / spec.displayHeight;
  const height = targetWorldHeight;
  const width = height * aspect;
  return {
    width,
    height,
    depth: width * 0.4,
    shadowRadius: width * 0.44,
    shadowY: -height * 0.5 - 0.055,
  };
}

export interface PhotoBottleEuler {
  readonly rotX: number;
  readonly rotY: number;
  readonly rotZ: number;
}

/**
 * Maps choreography rotations + optional pointer parallax into natural,
 * restrained photographic 3D tilts so a high-resolution front-facing bottle
 * moves with cinematic weight and depth without ever exposing flat-plane edges.
 */
export function computePhotoBottleEuler(params: {
  rotX: number;
  rotY: number;
  rotZ: number;
  pointerX?: number;
  pointerY?: number;
  isPrimary: boolean;
  reducedMotion?: boolean;
}): PhotoBottleEuler {
  const {
    rotX,
    rotY,
    rotZ,
    pointerX = 0,
    pointerY = 0,
    isPrimary,
    reducedMotion = false,
  } = params;

  const maxYaw = isPrimary ? 0.16 : 0.2;
  const maxPitch = 0.065;
  const maxRoll = 0.16;

  // Soft hyperbolic saturation keeps motion continuous and smooth while bounding extremes
  const clampedPointerX = Math.max(-1, Math.min(1, pointerX));
  const clampedPointerY = Math.max(-1, Math.min(1, pointerY));
  const parallaxYaw = reducedMotion
    ? 0
    : clampedPointerX * (isPrimary ? 0.052 : 0.032);
  const parallaxPitch = reducedMotion
    ? 0
    : -clampedPointerY * (isPrimary ? 0.032 : 0.02);

  const safeRotY = maxYaw * Math.tanh((rotY * 0.42 + parallaxYaw) / maxYaw);
  const safeRotX = maxPitch * Math.tanh((rotX * 0.7 + parallaxPitch) / maxPitch);
  const safeRotZ = Math.max(-maxRoll, Math.min(maxRoll, rotZ));

  return {
    rotX: safeRotX,
    rotY: safeRotY,
    rotZ: safeRotZ,
  };
}

const imageLoadCache = new Map<string, Promise<HTMLImageElement>>();

/**
 * Preloads and decodes an official bottle image exactly once per session,
 * reusing the same decoded HTMLImageElement across WebGL texture creation
 * and DOM consumers without duplicate network requests.
 */
export function loadDecodedBottleImage(
  flavourId: FlavourId,
): Promise<HTMLImageElement> {
  const url = OFFICIAL_BOTTLE_ASSETS[flavourId].displayUrl;
  const cached = imageLoadCache.get(url);
  if (cached) return cached;

  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => resolve(img))
          .catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => {
      imageLoadCache.delete(url);
      reject(new Error(`Failed to load official bottle image: ${url}`));
    };
    img.src = url;
  });

  imageLoadCache.set(url, pending);
  return pending;
}

export function preloadOfficialBottleImages(): Promise<
  [HTMLImageElement, HTMLImageElement]
> {
  return Promise.all([
    loadDecodedBottleImage('bergamot'),
    loadDecodedBottleImage('fig'),
  ]);
}

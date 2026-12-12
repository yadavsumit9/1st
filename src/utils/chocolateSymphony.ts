import type { StageSceneId } from './stageChoreography';

export interface BottleProjectionSnapshot {
  centerX: number;
  centerY: number;
  widthPx: number;
  heightPx: number;
  opacity: number;
  activeScene: StageSceneId;
  viewportWidth: number;
  viewportHeight: number;
}

export type ChocolatePhase =
  | 'hidden'
  | 'arrival'
  | 'burst'
  | 'rest'
  | 'clearance'
  | 'departure';

export interface ChocolateSymphonyState {
  phase: ChocolatePhase;
  localProgress: number; // 0..1 deterministic progress through Section 03
  visible: boolean;
  rearSplashOpacity: number;
  rearSplashScaleX: number;
  rearSplashScaleY: number;
  rearSplashOffsetY: number;
  rearSplashRotateDeg: number;
  rearSplashClipRx: number; // elliptical reveal X radius %
  rearSplashClipRy: number; // elliptical reveal Y radius %
  frontRibbonOpacity: number;
  frontRibbonScale: number;
  frontRibbonOffsetX: number;
  frontRibbonOffsetY: number;
  frontRibbonRotateDeg: number;
  frontRibbonClipRight: number; // % clipped from right along the curve
  pieceSpread: number; // 0..1 radial burst distance
  pieceOpacity: number;
  dropletSpread: number;
  dropletOpacity: number;
  idleEnabled: boolean;
}

export interface ChocolatePieceSpec {
  id: string;
  src: string;
  layer: 'rear-deep' | 'rear' | 'front';
  /** Offset from bottle center as multiple of clamped stage radius X/Y */
  dxRatio: number;
  dyRatio: number;
  /** Diameter in px on desktop (1440px baseline) */
  desktopSizePx: number;
  /** Diameter in px on mobile compact stage */
  mobileSizePx?: number;
  mobileDxPx?: number;
  mobileDyPx?: number;
  showOnMobile: boolean;
  baseRotateDeg: number;
  startRotateOffsetDeg: number;
  stagger: number; // 0..0.18
  floatClass: 'choc-float-a' | 'choc-float-b' | 'choc-float-c';
  flipX?: boolean;
  depthBrightness?: number;
}

export interface ChocolateDropletSpec {
  id: string;
  src: string;
  layer: 'rear' | 'front';
  dxRatio: number;
  dyRatio: number;
  desktopSizePx: number;
  mobileSizePx?: number;
  mobileDxPx?: number;
  mobileDyPx?: number;
  showOnMobile: boolean;
  rotateDeg: number;
  stagger: number;
}

export interface DiscoveryEditorialPoint {
  number: '01' | '02' | '03' | '04';
  title: string;
  slot: 'upper-left' | 'lower-left' | 'upper-right' | 'lower-right';
  description: string;
}

export const CHOCOLATE_ASSETS = {
  rearSplashDesktop: '/assets/chocolate/rear-splash.webp',
  rearSplashMobile: '/assets/chocolate/rear-splash-mobile.webp',
  frontRibbon: '/assets/chocolate/front-ribbon.webp',
  pieceHeroLeft: '/assets/chocolate/piece-hero-left.webp',
  pieceRight: '/assets/chocolate/piece-right.webp',
  pieceForeground: '/assets/chocolate/piece-foreground.webp',
  droplets: [
    '/assets/chocolate/droplet-01.webp',
    '/assets/chocolate/droplet-02.webp',
    '/assets/chocolate/droplet-03.webp',
    '/assets/chocolate/droplet-04.webp',
    '/assets/chocolate/droplet-05.webp',
    '/assets/chocolate/droplet-06.webp',
    '/assets/chocolate/droplet-07.webp',
    '/assets/chocolate/droplet-08.webp',
    '/assets/chocolate/droplet-09.webp',
  ],
} as const;

/**
 * Approved four editorial information points for Section 03 (Product Discovery).
 * Preserves verified HappiMe brand facts without invented cocoa %, claims, or fillers.
 */
export const DISCOVERY_EDITORIAL_POINTS: readonly DiscoveryEditorialPoint[] = [
  {
    number: '01',
    title: 'Dark chocolate.',
    slot: 'upper-left',
    description:
      'Made from rich dark chocolate to bring a delicious, comforting bite to the moments that matter.',
  },
  {
    number: '02',
    title: 'Everyday moments.',
    slot: 'lower-left',
    description:
      'Happiness does not always need a big occasion. Sometimes it starts with a quiet little pause in your day.',
  },
  {
    number: '03',
    title: 'Made for you.',
    slot: 'upper-right',
    description:
      'Created for the little moments you make for yourself — in Happy Calm Bites and Happy Period Bites.',
  },
  {
    number: '04',
    title: 'HappiMe India.',
    slot: 'lower-right',
    description:
      'A contemporary Indian dark chocolate experience crafted around small bites and lasting everyday happiness.',
  },
] as const;

/**
 * Individually art-directed bevelled dark chocolate pieces arranged across rear
 * and foreground depth planes, staying strictly inside the central exclusion zone.
 */
export const CHOCOLATE_PIECES: readonly ChocolatePieceSpec[] = [
  {
    id: 'piece-upper-left',
    src: CHOCOLATE_ASSETS.pieceHeroLeft,
    layer: 'rear',
    dxRatio: -0.78,
    dyRatio: -0.68,
    desktopSizePx: 108,
    mobileSizePx: 66,
    mobileDxPx: -112,
    mobileDyPx: -96,
    showOnMobile: true,
    baseRotateDeg: -14,
    startRotateOffsetDeg: -22,
    stagger: 0.0,
    floatClass: 'choc-float-a',
  },
  {
    id: 'piece-upper-right',
    src: CHOCOLATE_ASSETS.pieceRight,
    layer: 'rear',
    dxRatio: 0.76,
    dyRatio: -0.58,
    desktopSizePx: 92,
    mobileSizePx: 58,
    mobileDxPx: 112,
    mobileDyPx: -82,
    showOnMobile: true,
    baseRotateDeg: 11,
    startRotateOffsetDeg: 20,
    stagger: 0.05,
    floatClass: 'choc-float-b',
  },
  {
    id: 'piece-rear-deep',
    src: CHOCOLATE_ASSETS.pieceRight,
    layer: 'rear-deep',
    dxRatio: 0.44,
    dyRatio: -0.9,
    desktopSizePx: 54,
    showOnMobile: false,
    baseRotateDeg: -26,
    startRotateOffsetDeg: -18,
    stagger: 0.09,
    floatClass: 'choc-float-c',
    flipX: true,
    depthBrightness: 0.86,
  },
  {
    id: 'piece-lower-right-fg',
    src: CHOCOLATE_ASSETS.pieceForeground,
    layer: 'front',
    dxRatio: 0.66,
    dyRatio: 0.66,
    desktopSizePx: 102,
    mobileSizePx: 64,
    mobileDxPx: 106,
    mobileDyPx: 92,
    showOnMobile: true,
    baseRotateDeg: 8,
    startRotateOffsetDeg: 16,
    stagger: 0.07,
    floatClass: 'choc-float-b',
  },
  {
    id: 'piece-lower-left-fg',
    src: CHOCOLATE_ASSETS.pieceHeroLeft,
    layer: 'front',
    dxRatio: -0.74,
    dyRatio: 0.62,
    desktopSizePx: 72,
    showOnMobile: false,
    baseRotateDeg: 24,
    startRotateOffsetDeg: -18,
    stagger: 0.11,
    floatClass: 'choc-float-c',
    flipX: true,
  },
] as const;

/**
 * Restrained glossy dark chocolate liquid droplets (9 desktop / 4 mobile)
 * following the natural directional spray arcs of the main sculptural splash.
 */
export const CHOCOLATE_DROPLETS: readonly ChocolateDropletSpec[] = [
  {
    id: 'drop-ur-tip',
    src: CHOCOLATE_ASSETS.droplets[2],
    layer: 'rear',
    dxRatio: 0.94,
    dyRatio: -0.88,
    desktopSizePx: 38,
    mobileSizePx: 26,
    mobileDxPx: 126,
    mobileDyPx: -120,
    showOnMobile: true,
    rotateDeg: -28,
    stagger: 0.04,
  },
  {
    id: 'drop-ul-arc',
    src: CHOCOLATE_ASSETS.droplets[4],
    layer: 'rear',
    dxRatio: -0.95,
    dyRatio: -0.34,
    desktopSizePx: 26,
    mobileSizePx: 20,
    mobileDxPx: -132,
    mobileDyPx: -34,
    showOnMobile: true,
    rotateDeg: -58,
    stagger: 0.07,
  },
  {
    id: 'drop-top-crown',
    src: CHOCOLATE_ASSETS.droplets[1],
    layer: 'rear',
    dxRatio: -0.26,
    dyRatio: -0.96,
    desktopSizePx: 18,
    showOnMobile: false,
    rotateDeg: 0,
    stagger: 0.1,
  },
  {
    id: 'drop-mid-right',
    src: CHOCOLATE_ASSETS.droplets[3],
    layer: 'rear',
    dxRatio: 0.98,
    dyRatio: -0.06,
    desktopSizePx: 20,
    showOnMobile: false,
    rotateDeg: 18,
    stagger: 0.09,
  },
  {
    id: 'drop-ll-spray',
    src: CHOCOLATE_ASSETS.droplets[5],
    layer: 'front',
    dxRatio: -0.92,
    dyRatio: 0.34,
    desktopSizePx: 24,
    mobileSizePx: 18,
    mobileDxPx: -120,
    mobileDyPx: 54,
    showOnMobile: true,
    rotateDeg: -126,
    stagger: 0.12,
  },
  {
    id: 'drop-lr-trail',
    src: CHOCOLATE_ASSETS.droplets[7],
    layer: 'front',
    dxRatio: 0.88,
    dyRatio: 0.36,
    desktopSizePx: 22,
    mobileSizePx: 18,
    mobileDxPx: 124,
    mobileDyPx: 42,
    showOnMobile: true,
    rotateDeg: 132,
    stagger: 0.08,
  },
  {
    id: 'drop-lower-center-left',
    src: CHOCOLATE_ASSETS.droplets[6],
    layer: 'rear',
    dxRatio: -0.44,
    dyRatio: 0.86,
    desktopSizePx: 30,
    showOnMobile: false,
    rotateDeg: 155,
    stagger: 0.13,
  },
  {
    id: 'drop-upper-center-right',
    src: CHOCOLATE_ASSETS.droplets[0],
    layer: 'rear',
    dxRatio: 0.62,
    dyRatio: -0.82,
    desktopSizePx: 32,
    showOnMobile: false,
    rotateDeg: -12,
    stagger: 0.06,
  },
] as const;

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function easeOutQuint(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 5);
}

/** Smooth cubic-bezier-like viscous ease matching cubic-bezier(0.22, 1, 0.36, 1) */
export function easeViscousOut(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3.6);
}

export function smoothRange(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

/**
 * Computes deterministic normalized local progress p ∈ [0, 1] for the
 * Discovery product stage from its live DOM rect and viewport height.
 * At exact viewport center alignment of the stage, p === 0.50.
 */
export function computeSectionLocalProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
): number {
  const vh = Math.max(1, viewportHeight);
  const stageCenter = rectTop + rectHeight * 0.5;
  // Span calibrated so p = 0 when stage bottom enters well below viewport and p = 1 as it exits top;
  // stage center aligned with viewport center always maps to p === 0.50.
  const halfTravelSpan = Math.max(vh * 0.72, rectHeight * 0.92);
  return clamp01(0.5 + (vh * 0.5 - stageCenter) / (halfTravelSpan * 2));
}

/**
 * Pure deterministic 5-phase scroll-linked chocolate choreography evaluator:
 * - Phase A — Arrival (0.00..0.22): Jar approaches Zone B; chocolate stays strictly hidden (zero top-edge clipping).
 * - Phase B — Reveal (0.22..0.40): Liquid dark chocolate unfolds smoothly from behind jar; pieces, droplets, and ribbon follow.
 * - Phase C — Resting Composition (0.40..0.62): Full sculptural framing centered in Zone B, clear of Zones A & C.
 * - Phase D — Clearance (0.62..0.80): Foreground ribbon clears first, then pieces/droplets, then rear splash recedes cleanly to 0 before boundary.
 * - Phase E — Departure (0.80..1.00): Chocolate stays completely hidden as jar travels cleanly into The HappiMe Ritual.
 *
 * 100% deterministic & reversible across forward and upward scrolling.
 */
export function computeChocolateSymphonyState(
  localProgress: number,
  reducedMotion: boolean,
): ChocolateSymphonyState {
  const p = clamp01(localProgress);

  // Completely hidden during outer Arrival and Departure windows (zero horizontal section-boundary clipping!)
  if (p <= 0.16 || p >= 0.84) {
    return {
      phase: p <= 0.04 || p >= 0.96 ? 'hidden' : p < 0.5 ? 'arrival' : 'departure',
      localProgress: p,
      visible: false,
      rearSplashOpacity: 0,
      rearSplashScaleX: 0.56,
      rearSplashScaleY: 0.52,
      rearSplashOffsetY: 22,
      rearSplashRotateDeg: -4,
      rearSplashClipRx: 14,
      rearSplashClipRy: 14,
      frontRibbonOpacity: 0,
      frontRibbonScale: 0.72,
      frontRibbonOffsetX: -20,
      frontRibbonOffsetY: 16,
      frontRibbonRotateDeg: -9,
      frontRibbonClipRight: 100,
      pieceSpread: 0,
      pieceOpacity: 0,
      dropletSpread: 0,
      dropletOpacity: 0,
      idleEnabled: false,
    };
  }

  // Static settled sculptural composition for prefers-reduced-motion (still fades cleanly inside stage bounds)
  if (reducedMotion) {
    const edgeFade = Math.min(smoothRange(0.18, 0.3, p), 1 - smoothRange(0.7, 0.82, p));
    return {
      phase: edgeFade > 0.05 ? 'rest' : p < 0.5 ? 'arrival' : 'departure',
      localProgress: p,
      visible: edgeFade > 0.01,
      rearSplashOpacity: edgeFade,
      rearSplashScaleX: 1,
      rearSplashScaleY: 1,
      rearSplashOffsetY: 0,
      rearSplashRotateDeg: 0,
      rearSplashClipRx: 80,
      rearSplashClipRy: 80,
      frontRibbonOpacity: edgeFade * 0.95,
      frontRibbonScale: 1,
      frontRibbonOffsetX: 0,
      frontRibbonOffsetY: 0,
      frontRibbonRotateDeg: -2,
      frontRibbonClipRight: 0,
      pieceSpread: 1,
      pieceOpacity: edgeFade,
      dropletSpread: 1,
      dropletOpacity: edgeFade * 0.92,
      idleEnabled: false,
    };
  }

  let phase: ChocolatePhase = 'rest';
  if (p < 0.22) phase = 'arrival';
  else if (p < 0.4) phase = 'burst';
  else if (p <= 0.62) phase = 'rest';
  else if (p <= 0.8) phase = 'clearance';
  else phase = 'departure';

  // Phase B Reveal (0.18..0.41) & Phase D Clearance (0.62..0.82)
  // Ordered exit: Foreground ribbon clears FIRST -> droplets -> pieces -> main rear splash LAST.
  const rearEnter = easeViscousOut(clamp01((p - 0.18) / 0.21));
  const rearExit = 1 - smoothRange(0.67, 0.82, p);
  const rearAmount = Math.min(rearEnter, rearExit);

  const pieceEnter = easeViscousOut(clamp01((p - 0.23) / 0.17));
  const pieceExit = 1 - smoothRange(0.65, 0.78, p);
  const pieceSpread = Math.min(pieceEnter, pieceExit);

  const dropletEnter = easeViscousOut(clamp01((p - 0.26) / 0.16));
  const dropletExit = 1 - smoothRange(0.64, 0.76, p);
  const dropletSpread = Math.min(dropletEnter, dropletExit);

  const ribbonEnter = easeOutQuint(clamp01((p - 0.28) / 0.14));
  const ribbonExit = 1 - smoothRange(0.62, 0.73, p);
  const ribbonAmount = Math.min(ribbonEnter, ribbonExit);

  const rearSplashOpacity = Math.min(
    smoothRange(0.18, 0.31, p),
    1 - smoothRange(0.69, 0.82, p),
  );

  const pieceOpacity = Math.min(
    smoothRange(0.23, 0.35, p),
    1 - smoothRange(0.65, 0.77, p),
  );

  const dropletOpacity =
    Math.min(smoothRange(0.26, 0.38, p), 1 - smoothRange(0.64, 0.75, p)) * 0.94;

  const frontRibbonOpacity =
    Math.min(smoothRange(0.28, 0.39, p), 1 - smoothRange(0.62, 0.72, p)) * 0.95;

  // Non-uniform viscous liquid expansion + elliptical mask unfolding from behind product
  const rearSplashScaleX = 0.58 + rearAmount * 0.42;
  const rearSplashScaleY = 0.54 + rearAmount * 0.46;
  const rearSplashOffsetY = (1 - rearAmount) * 20;
  const rearSplashRotateDeg = (1 - rearAmount) * -4.2;
  const rearSplashClipRx = 16 + rearAmount * 68; // 16% -> 84%
  const rearSplashClipRy = 16 + rearAmount * 68;

  // Foreground sweeping chocolate ribbon wipe along the lower-outer bottle arc
  const frontRibbonScale = 0.8 + ribbonAmount * 0.2;
  const frontRibbonOffsetX = (1 - ribbonAmount) * -18;
  const frontRibbonOffsetY = (1 - ribbonAmount) * 14;
  const frontRibbonRotateDeg = -8 + ribbonAmount * 6; // -8deg -> -2deg
  const frontRibbonClipRight = (1 - ribbonAmount) * 86;

  return {
    phase,
    localProgress: p,
    visible: rearSplashOpacity > 0.005 || pieceOpacity > 0.005,
    rearSplashOpacity,
    rearSplashScaleX,
    rearSplashScaleY,
    rearSplashOffsetY,
    rearSplashRotateDeg,
    rearSplashClipRx,
    rearSplashClipRy,
    frontRibbonOpacity,
    frontRibbonScale,
    frontRibbonOffsetX,
    frontRibbonOffsetY,
    frontRibbonRotateDeg,
    frontRibbonClipRight,
    pieceSpread,
    pieceOpacity,
    dropletSpread,
    dropletOpacity,
    idleEnabled: phase === 'rest' || phase === 'burst',
  };
}

export interface ClampedStageDimensions {
  splashWidthPx: number;
  splashHeightPx: number;
  ribbonWidthPx: number;
  orbitRadiusX: number;
  orbitRadiusY: number;
  pieceScale: number;
}

/**
 * Computes product-relative chocolate splash & orbit dimensions while strictly
 * enforcing exclusion zones around Zone A (header), Zone C (selector), and the
 * left/right editorial information columns.
 */
export function computeClampedChocolateDimensions(params: {
  bottleWidthPx: number;
  bottleHeightPx: number;
  centerZoneWidthPx: number;
  centerZoneHeightPx: number;
}): ClampedStageDimensions {
  const { bottleWidthPx, bottleHeightPx, centerZoneWidthPx, centerZoneHeightPx } = params;

  // Guard against unmeasured/zero bounds while supporting scaled desktop jars across 1024×768..2560×1440
  const safeBottleW = Math.max(84, Math.min(250, bottleWidthPx || 140));
  const safeBottleH = Math.max(195, Math.min(440, bottleHeightPx || 300));
  // Strict interior padding inside Zone B so no piece, droplet, or splash edge ever touches text columns or Zones A/C
  const maxSafeWidth = Math.max(260, centerZoneWidthPx * 0.88);
  const maxSafeHeight = Math.max(250, centerZoneHeightPx * 0.86);

  // Rear splash: sculptural ~126% of projected product height, strictly clamped inside Zone B
  const targetHeight = safeBottleH * 1.26;
  const splashAspect = 1136 / 821;
  let splashHeightPx = Math.min(targetHeight, maxSafeHeight);
  let splashWidthPx = splashHeightPx * splashAspect;
  if (splashWidthPx > maxSafeWidth) {
    splashWidthPx = maxSafeWidth;
    splashHeightPx = splashWidthPx / splashAspect;
  }
  splashWidthPx = Math.min(maxSafeWidth, Math.max(Math.min(maxSafeWidth, safeBottleW * 1.92), splashWidthPx));
  splashHeightPx = Math.min(maxSafeHeight, splashWidthPx / splashAspect);

  // Sleek foreground ribbon scaled cleanly to cradle the lower outer rim without touching Zone C or label
  const ribbonWidthPx = Math.min(maxSafeWidth * 0.46, Math.max(155, safeBottleW * 1.36));
  const orbitRadiusX = Math.min(maxSafeWidth * 0.41, splashWidthPx * 0.44);
  const orbitRadiusY = Math.min(maxSafeHeight * 0.39, splashHeightPx * 0.42);
  const pieceScale = Math.max(0.58, Math.min(0.96, maxSafeWidth / 620));

  return {
    splashWidthPx,
    splashHeightPx,
    ribbonWidthPx,
    orbitRadiusX,
    orbitRadiusY,
    pieceScale,
  };
}

// Lightweight zero-allocation pub/sub bridge from ProductStage's existing rAF loop
// to Section 03's DOM refs — avoids a second rAF loop and avoids React re-renders.
type ProjectionListener = (snapshot: BottleProjectionSnapshot) => void;
const projectionListeners = new Set<ProjectionListener>();
let latestProjection: BottleProjectionSnapshot | null = null;

export function publishBottleProjection(snapshot: BottleProjectionSnapshot): void {
  latestProjection = snapshot;
  projectionListeners.forEach((listener) => listener(snapshot));
}

export function subscribeBottleProjection(listener: ProjectionListener): () => void {
  projectionListeners.add(listener);
  if (latestProjection) {
    listener(latestProjection);
  }
  return () => {
    projectionListeners.delete(listener);
  };
}

export function getLatestBottleProjection(): BottleProjectionSnapshot | null {
  return latestProjection;
}

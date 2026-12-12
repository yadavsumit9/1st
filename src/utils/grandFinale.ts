export interface FinaleChocolateAccent {
  readonly id: string;
  readonly side: 'calm' | 'period';
  readonly src: string;
  readonly alt: string;
  /** Complete static Tailwind responsive positioning & visibility classes (outer edge safe zones only) */
  readonly positionClass: string;
  readonly mobileVisible: boolean;
  readonly sizeClass: string;
  readonly baseRotateDeg: number;
  readonly entryOffsetX: number;
  readonly entryOffsetY: number;
  readonly driftY: number;
  readonly staggerStart: number;
  readonly staggerEnd: number;
}

export interface FinaleViewportMode {
  readonly isMobile: boolean;
  readonly isNarrowMobile: boolean;
  readonly reducedMotion: boolean;
}

export interface FinaleJarPose {
  readonly translateX: number;
  readonly translateY: number;
  readonly scale: number;
  readonly rotateDeg: number;
  readonly opacity: number;
  readonly shadowScale: number;
  readonly shadowOpacity: number;
}

export interface FinaleAccentPose {
  readonly id: string;
  readonly translateX: number;
  readonly translateY: number;
  readonly scale: number;
  readonly rotateDeg: number;
  readonly opacity: number;
}

export interface FinaleAnimationState {
  readonly progress: number;
  /** 0..1 ambient split-world key lighting & typography intensity */
  readonly worldReveal: number;
  /** Monumental CALM / PERIOD background word scale & horizontal drift */
  readonly wordScale: number;
  readonly wordOpacity: number;
  readonly calmWordOffsetX: number;
  readonly periodWordOffsetX: number;
  /** Top editorial headline entrance (never invisible even at progress 0) */
  readonly headlineTranslateY: number;
  readonly headlineOpacity: number;
  /** Dual-product arrival & commercial poise */
  readonly calmJar: FinaleJarPose;
  readonly periodJar: FinaleJarPose;
  /** Outer dark chocolate piece reveals */
  readonly accents: readonly FinaleAccentPose[];
  /** Studio radial spotlight intensity */
  readonly studioGlowOpacity: number;
  /** Lower signature & CTA poise (always accessible and readable) */
  readonly signatureTranslateY: number;
  readonly signatureOpacity: number;
}

/**
 * Curated realistic dark chocolate accent assets sourced from /public/assets/chocolate/.
 * Positioned exclusively around outer left & outer right perimeter zones so jar labels
 * and brand typography remain 100% unobstructed on every viewport.
 */
export const FINALE_CHOCOLATE_ACCENTS: readonly FinaleChocolateAccent[] = [
  {
    id: 'calm-upper-outer',
    side: 'calm',
    src: '/assets/chocolate/piece-hero-left.webp',
    alt: '',
    positionClass: 'block top-[7%] left-[2%] sm:top-[10%] sm:left-[3%] lg:left-[4.5%] xl:left-[6%]',
    mobileVisible: true,
    sizeClass: 'w-[46px] min-[375px]:w-[48px] sm:w-[74px] lg:w-[92px] xl:w-[108px]',
    baseRotateDeg: -14,
    entryOffsetX: -36,
    entryOffsetY: -14,
    driftY: -9,
    staggerStart: 0.44,
    staggerEnd: 0.68,
  },
  {
    id: 'calm-lower-outer',
    side: 'calm',
    src: '/assets/chocolate/piece-foreground.webp',
    alt: '',
    positionClass: 'hidden sm:block bottom-[22%] left-[3%] lg:left-[5.5%] xl:left-[7.5%]',
    mobileVisible: false,
    sizeClass: 'w-[68px] lg:w-[86px] xl:w-[98px]',
    baseRotateDeg: 18,
    entryOffsetX: -28,
    entryOffsetY: 18,
    driftY: 8,
    staggerStart: 0.48,
    staggerEnd: 0.72,
  },
  {
    id: 'calm-mid-droplet',
    side: 'calm',
    src: '/assets/chocolate/droplet-02.webp',
    alt: '',
    positionClass: 'hidden lg:block top-[47%] left-[2.2%] xl:left-[3.2%]',
    mobileVisible: false,
    sizeClass: 'w-[30px] xl:w-[36px]',
    baseRotateDeg: -12,
    entryOffsetX: -22,
    entryOffsetY: 6,
    driftY: -6,
    staggerStart: 0.52,
    staggerEnd: 0.74,
  },
  {
    id: 'period-upper-outer',
    side: 'period',
    src: '/assets/chocolate/piece-right.webp',
    alt: '',
    positionClass: 'block top-[7%] right-[2%] sm:top-[10%] sm:right-[3%] lg:right-[4.5%] xl:right-[6%]',
    mobileVisible: true,
    sizeClass: 'w-[46px] min-[375px]:w-[48px] sm:w-[74px] lg:w-[92px] xl:w-[108px]',
    baseRotateDeg: 15,
    entryOffsetX: 36,
    entryOffsetY: -14,
    driftY: -9,
    staggerStart: 0.45,
    staggerEnd: 0.69,
  },
  {
    id: 'period-lower-outer',
    side: 'period',
    src: '/assets/chocolate/piece-hero-left.webp',
    alt: '',
    positionClass: 'hidden sm:block bottom-[22%] right-[3%] lg:right-[5.5%] xl:right-[7.5%]',
    mobileVisible: false,
    sizeClass: 'w-[66px] lg:w-[84px] xl:w-[96px]',
    baseRotateDeg: -22,
    entryOffsetX: 28,
    entryOffsetY: 18,
    driftY: 8,
    staggerStart: 0.5,
    staggerEnd: 0.74,
  },
  {
    id: 'period-mid-droplet',
    side: 'period',
    src: '/assets/chocolate/droplet-02.webp',
    alt: '',
    positionClass: 'hidden lg:block top-[46%] right-[2%] xl:right-[3%]',
    mobileVisible: false,
    sizeClass: 'w-[32px] xl:w-[38px]',
    baseRotateDeg: 11,
    entryOffsetX: 22,
    entryOffsetY: 6,
    driftY: -6,
    staggerStart: 0.54,
    staggerEnd: 0.76,
  },
] as const;

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/** Smooth cubic ease-out for calm, physical studio settling */
export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

/** Smoothstep curve for continuous, flicker-free forward & reverse scroll transitions */
export function smoothRange(start: number, end: number, value: number): number {
  if (end <= start) return value >= end ? 1 : 0;
  const t = clamp01((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * clamp01(t);
}

/**
 * Computes deterministic, reversible local scroll progress [0..1] for #finale.
 * Progress reaches 0 when #finale enters the lower viewport and smoothly reaches 1
 * once the split-world stage is centered/settled in the viewport.
 */
export function computeFinaleScrollProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
): number {
  if (viewportHeight <= 0 || rectHeight <= 0) return 1;
  const startTop = viewportHeight * 0.92;
  const idealSettledTop = Math.min(viewportHeight * 0.08, viewportHeight - rectHeight * 0.78);
  const minRunway = Math.max(240, viewportHeight * 0.56);
  const endTop = Math.min(idealSettledTop, startTop - minRunway);
  return clamp01((startTop - rectTop) / (startTop - endTop));
}

/**
 * Evaluates the 6-stage deterministic choreography for Project Grand Finale:
 *  - 0.00..0.18: Two Worlds Reveal (Blue & Pink key lighting + CALM/PERIOD backdrop scale)
 *  - 0.15..0.52: Headline Entrance + Dual-Product Arrival (Calm from left, Period from right)
 *  - 0.44..0.76: Cinematic Chocolate Reveal (outer perimeter chocolate pieces)
 *  - 0.65..0.88: Grand Brand Moment (settled poise + studio highlights + grounded shadows)
 *  - 0.85..1.00: Final Brand Signature & CTA poise (always visible & clickable at any progress)
 */
export function computeFinaleAnimationState(
  rawProgress: number,
  mode: FinaleViewportMode,
): FinaleAnimationState {
  const progress = mode.reducedMotion ? 1 : clamp01(rawProgress);

  // Stage 1: Two Worlds Reveal (0% - 18%)
  const worldReveal = mode.reducedMotion ? 1 : smoothRange(0.0, 0.2, progress);
  const wordScale = lerp(0.93, 1.0, worldReveal);
  const wordOpacity = lerp(0.55, 1.0, worldReveal);
  const wordDriftMax = mode.isMobile ? 10 : 22;
  const calmWordOffsetX = lerp(-wordDriftMax, 0, worldReveal);
  const periodWordOffsetX = lerp(wordDriftMax, 0, worldReveal);

  // Stage 2: Headline & Dual-Product Arrival (15% - 52%)
  const headlineT = mode.reducedMotion ? 1 : easeOutCubic(smoothRange(0.08, 0.36, progress));
  const headlineTranslateY = lerp(mode.isMobile ? 10 : 16, 0, headlineT);
  const headlineOpacity = lerp(0.72, 1.0, headlineT);

  const arrivalT = mode.reducedMotion ? 1 : easeOutCubic(smoothRange(0.14, 0.56, progress));
  const poiseT = mode.reducedMotion ? 1 : smoothRange(0.58, 0.86, progress);

  // Reduced travel distance on mobile/narrow viewports for crisp framing & zero overflow
  const travelX = mode.isNarrowMobile ? 18 : mode.isMobile ? 26 : 68;
  const travelY = mode.isMobile ? 12 : 20;
  const restingTilt = mode.isNarrowMobile ? 3.5 : mode.isMobile ? 4.5 : 5.5;
  const entryTilt = mode.isNarrowMobile ? 6.5 : mode.isMobile ? 8.0 : 10.0;

  const calmJar: FinaleJarPose = {
    translateX: lerp(-travelX, 0, arrivalT),
    translateY: lerp(travelY, 0, arrivalT),
    scale: lerp(0.9, 1.0, arrivalT),
    rotateDeg: lerp(-entryTilt, -restingTilt, arrivalT),
    opacity: lerp(0.45, 1.0, arrivalT),
    shadowScale: lerp(0.82, 1.0, poiseT),
    shadowOpacity: lerp(0.48, 1.0, poiseT),
  };

  const periodJar: FinaleJarPose = {
    translateX: lerp(travelX, 0, arrivalT),
    translateY: lerp(travelY, 0, arrivalT),
    scale: lerp(0.9, 1.0, arrivalT),
    rotateDeg: lerp(entryTilt, restingTilt, arrivalT),
    opacity: lerp(0.45, 1.0, arrivalT),
    shadowScale: lerp(0.82, 1.0, poiseT),
    shadowOpacity: lerp(0.48, 1.0, poiseT),
  };

  // Stage 3: Outer Dark Chocolate Pieces (44% - 76%) + gentle late drift
  const driftT = mode.reducedMotion ? 0 : smoothRange(0.65, 1.0, progress);
  const mobileScaleFactor = mode.isMobile ? 0.55 : 1;

  const accents: FinaleAccentPose[] = FINALE_CHOCOLATE_ACCENTS.map((accent) => {
    const reveal = mode.reducedMotion
      ? 1
      : easeOutCubic(smoothRange(accent.staggerStart, accent.staggerEnd, progress));

    return {
      id: accent.id,
      translateX: lerp(accent.entryOffsetX * mobileScaleFactor, 0, reveal),
      translateY:
        lerp(accent.entryOffsetY * mobileScaleFactor, 0, reveal) +
        (mode.reducedMotion ? 0 : accent.driftY * mobileScaleFactor * driftT),
      scale: lerp(0.82, 1.0, reveal),
      rotateDeg: accent.baseRotateDeg + (mode.reducedMotion ? 0 : (1 - reveal) * (accent.side === 'calm' ? -10 : 10)),
      opacity: mode.reducedMotion ? 1 : reveal,
    };
  });

  // Stage 4 & 5: Studio Highlights & Always-Accessible Signature/CTA
  const studioGlowOpacity = lerp(0.55, 1.0, poiseT);
  const signatureT = mode.reducedMotion ? 1 : easeOutCubic(smoothRange(0.68, 0.94, progress));
  const signatureTranslateY = lerp(mode.isMobile ? 6 : 10, 0, signatureT);
  const signatureOpacity = lerp(0.92, 1.0, signatureT);

  return {
    progress,
    worldReveal,
    wordScale,
    wordOpacity,
    calmWordOffsetX,
    periodWordOffsetX,
    headlineTranslateY,
    headlineOpacity,
    calmJar,
    periodJar,
    accents,
    studioGlowOpacity,
    signatureTranslateY,
    signatureOpacity,
  };
}

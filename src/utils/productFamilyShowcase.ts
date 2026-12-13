import { type FlavourId } from '../data/products';
import { type LanguageCode } from '../data/happimeContent';
import { HAPPIME_BRAND_PALETTE } from '../theme/happimeTheme';
import { BRAND_NAME } from './brandName';

export type PackagingFormatId = 'jar' | 'pouch' | 'bites';

export type CinematicShowcasePhase =
  | 'idle'
  | 'reveal'
  | 'assemble'
  | 'jar'
  | 'pouch'
  | 'bites'
  | 'resting';

export type WorldSwitchStage = 'idle' | 'outgoing' | 'incoming' | 'settling';

export interface ProductFamilyAssetSet {
  readonly pouch: string;
  readonly biteFront: string;
  readonly biteAlt: string;
  readonly jarFallback: string;
  readonly chocolateHeroLeft: string;
  readonly chocolateRearUpper: string;
  readonly chocolateFrontRight: string;
  readonly cocoaDropletA: string;
  readonly cocoaDropletB: string;
}

/**
 * Verified high-resolution transparent WebP cutouts for the Floating Product
 * Composition in Section 04 (Calm + Period worlds).
 * - Authentic HappiMe packaging preserved without recolouring.
 * - Independent front (HappiMe logo) and alternate (Calm Bite / Love Your Period Days)
 *   silver foil bites for true multi-plane floating choreography.
 * - Studio floating dark chocolate squares with transparent edges (zero stone platforms).
 * - jarFallback renders ONLY when WebGL or GLB models are unavailable/loading.
 */
export const PRODUCT_FAMILY_ASSETS: Record<FlavourId, ProductFamilyAssetSet> = {
  bergamot: {
    pouch: '/assets/product-family/calm-pouch.webp',
    biteFront: '/assets/product-family/calm-bite-front.webp',
    biteAlt: '/assets/product-family/calm-bite-alt.webp',
    jarFallback: '/assets/product-family/calm-bottle-official.webp',
    chocolateHeroLeft: '/assets/chocolate/piece-hero-left.webp',
    chocolateRearUpper: '/assets/chocolate/piece-right.webp',
    chocolateFrontRight: '/assets/chocolate/piece-foreground.webp',
    cocoaDropletA: '/assets/chocolate/droplet-02.webp',
    cocoaDropletB: '/assets/chocolate/droplet-05.webp',
  },
  fig: {
    pouch: '/assets/product-family/period-pouch.webp',
    biteFront: '/assets/product-family/period-bite-front.webp',
    biteAlt: '/assets/product-family/period-bite-alt.webp',
    jarFallback: '/assets/product-family/period-bottle-official.webp',
    chocolateHeroLeft: '/assets/chocolate/piece-hero-left.webp',
    chocolateRearUpper: '/assets/chocolate/piece-right.webp',
    chocolateFrontRight: '/assets/chocolate/piece-foreground.webp',
    cocoaDropletA: '/assets/chocolate/droplet-02.webp',
    cocoaDropletB: '/assets/chocolate/droplet-05.webp',
  },
};

export function getAllProductFamilyAssetUrls(): string[] {
  return [
    PRODUCT_FAMILY_ASSETS.bergamot.pouch,
    PRODUCT_FAMILY_ASSETS.bergamot.biteFront,
    PRODUCT_FAMILY_ASSETS.bergamot.biteAlt,
    PRODUCT_FAMILY_ASSETS.bergamot.jarFallback,
    PRODUCT_FAMILY_ASSETS.fig.pouch,
    PRODUCT_FAMILY_ASSETS.fig.biteFront,
    PRODUCT_FAMILY_ASSETS.fig.biteAlt,
    PRODUCT_FAMILY_ASSETS.fig.jarFallback,
    PRODUCT_FAMILY_ASSETS.bergamot.chocolateHeroLeft,
    PRODUCT_FAMILY_ASSETS.bergamot.chocolateRearUpper,
    PRODUCT_FAMILY_ASSETS.bergamot.chocolateFrontRight,
    PRODUCT_FAMILY_ASSETS.bergamot.cocoaDropletA,
    PRODUCT_FAMILY_ASSETS.bergamot.cocoaDropletB,
  ];
}

export interface RibbonPalette {
  readonly stop0: string;
  readonly stop1: string;
  readonly stop2: string;
  readonly stop3: string;
  readonly highlightEdge: string;
  readonly rearOpacity: number;
  readonly frontOpacity: number;
  readonly filamentStroke: string;
  readonly glowColor: string;
}

export interface ProductFamilyPalette {
  readonly id: 'calm' | 'period';
  readonly decorativeWord: 'Calm' | 'Period';
  readonly sectionBg: string;
  readonly sectionGradient: string;
  readonly darkSupport: string;
  readonly deepestEnv: string;
  readonly accent: string;
  readonly lightAccent: string;
  readonly primaryInk: string;
  readonly mutedInk: string;
  readonly accentInk: string;
  readonly hairline: string;
  readonly strongHairline: string;
  readonly switcherBg: string;
  readonly switcherBorder: string;
  readonly switcherActiveBg: string;
  readonly switcherActiveFg: string;
  readonly switcherInactiveInk: string;
  readonly controlBg: string;
  readonly controlBorder: string;
  readonly controlActiveBg: string;
  readonly controlActiveBorder: string;
  readonly controlActiveInk: string;
  readonly controlInactiveInk: string;
  readonly ctaBg: string;
  readonly ctaFg: string;
  readonly ctaShadow: string;
  readonly focusRing: string;
  readonly decorativeWordColor: string;
  readonly studioLighting: string;
  readonly diagonalLightRays: string;
  readonly ambientHaloColor: string;
  readonly ambientSpaceShadow: string;
  readonly dropShadowRgba: string;
  readonly ribbon: RibbonPalette;
}

export const PRODUCT_FAMILY_PALETTES: Record<FlavourId, ProductFamilyPalette> = {
  bergamot: {
    id: 'calm',
    decorativeWord: 'Calm',
    sectionBg: HAPPIME_BRAND_PALETTE.calm.primary, // #0B6477
    sectionGradient:
      'linear-gradient(135deg, #0E748A 0%, #0B6477 42%, #073D49 84%, #052D36 100%)',
    darkSupport: HAPPIME_BRAND_PALETTE.calm.dark, // #073D49
    deepestEnv: HAPPIME_BRAND_PALETTE.calm.deepest, // #052D36
    accent: HAPPIME_BRAND_PALETTE.calm.secondary, // #16899B
    lightAccent: HAPPIME_BRAND_PALETTE.calm.lightAccent, // #65C4CF
    primaryInk: '#FFFFFF',
    mutedInk: '#DDF0F3',
    accentInk: '#A8E6ED',
    hairline: 'rgba(229, 243, 245, 0.22)',
    strongHairline: 'rgba(168, 230, 237, 0.56)',
    switcherBg: 'rgba(5, 45, 54, 0.48)',
    switcherBorder: 'rgba(168, 230, 237, 0.30)',
    switcherActiveBg: '#FFFFFF',
    switcherActiveFg: '#073D49',
    switcherInactiveInk: '#E5F3F5',
    controlBg: 'rgba(5, 45, 54, 0.28)',
    controlBorder: 'rgba(229, 243, 245, 0.22)',
    controlActiveBg: 'rgba(101, 196, 207, 0.22)',
    controlActiveBorder: 'rgba(168, 230, 237, 0.76)',
    controlActiveInk: '#FFFFFF',
    controlInactiveInk: 'rgba(229, 243, 245, 0.86)',
    ctaBg: '#FFFFFF',
    ctaFg: '#073D49',
    ctaShadow: '0 16px 32px -12px rgba(5, 45, 54, 0.58)',
    focusRing: '#A8E6ED',
    decorativeWordColor: 'rgba(229, 243, 245, 0.13)',
    studioLighting:
      'radial-gradient(58% 64% at 66% 44%, rgba(101, 196, 207, 0.26) 0%, rgba(22, 137, 155, 0.10) 44%, rgba(5, 45, 54, 0.36) 100%)',
    diagonalLightRays:
      'linear-gradient(124deg, rgba(168, 230, 237, 0.13) 0%, rgba(168, 230, 237, 0.03) 26%, transparent 46%, rgba(101, 196, 207, 0.09) 62%, transparent 82%)',
    ambientHaloColor: 'rgba(101, 196, 207, 0.24)',
    ambientSpaceShadow: 'rgba(4, 28, 35, 0.42)',
    dropShadowRgba: 'rgba(3, 26, 33, 0.42)',
    ribbon: {
      stop0: '#BCEEF4',
      stop1: '#65C4CF',
      stop2: '#16899B',
      stop3: '#073D49',
      highlightEdge: 'rgba(235, 250, 252, 0.72)',
      rearOpacity: 0.78,
      frontOpacity: 0.94,
      filamentStroke: 'rgba(188, 238, 244, 0.46)',
      glowColor: 'rgba(101, 196, 207, 0.34)',
    },
  },
  fig: {
    id: 'period',
    decorativeWord: 'Period',
    sectionBg: HAPPIME_BRAND_PALETTE.period.primary, // #F7B5AD
    sectionGradient:
      'linear-gradient(135deg, #FCD5CE 0%, #F7B5AD 44%, #EC9D94 86%, #DF8980 100%)',
    darkSupport: HAPPIME_BRAND_PALETTE.period.deepRose, // #632E36
    deepestEnv: HAPPIME_BRAND_PALETTE.period.darkRose, // #482128
    accent: HAPPIME_BRAND_PALETTE.period.secondaryAccent, // #D9827D
    lightAccent: HAPPIME_BRAND_PALETTE.period.lightTint, // #FAD5CF
    primaryInk: '#482128',
    mutedInk: '#632E36',
    accentInk: '#632E36',
    hairline: 'rgba(99, 46, 54, 0.22)',
    strongHairline: 'rgba(72, 33, 40, 0.52)',
    switcherBg: 'rgba(255, 242, 238, 0.58)',
    switcherBorder: 'rgba(99, 46, 54, 0.24)',
    switcherActiveBg: '#482128',
    switcherActiveFg: '#FFFFFF',
    switcherInactiveInk: '#482128',
    controlBg: 'rgba(255, 242, 238, 0.42)',
    controlBorder: 'rgba(99, 46, 54, 0.20)',
    controlActiveBg: 'rgba(99, 46, 54, 0.14)',
    controlActiveBorder: 'rgba(72, 33, 40, 0.62)',
    controlActiveInk: '#482128',
    controlInactiveInk: 'rgba(72, 33, 40, 0.82)',
    ctaBg: '#482128',
    ctaFg: '#FFFFFF',
    ctaShadow: '0 16px 30px -12px rgba(72, 33, 40, 0.42)',
    focusRing: '#482128',
    decorativeWordColor: 'rgba(99, 46, 54, 0.12)',
    studioLighting:
      'radial-gradient(58% 64% at 66% 42%, rgba(255, 248, 245, 0.54) 0%, rgba(250, 213, 207, 0.18) 46%, rgba(164, 88, 86, 0.18) 100%)',
    diagonalLightRays:
      'linear-gradient(124deg, rgba(255, 248, 245, 0.30) 0%, rgba(255, 240, 235, 0.08) 28%, transparent 48%, rgba(255, 245, 240, 0.18) 64%, transparent 82%)',
    ambientHaloColor: 'rgba(255, 244, 240, 0.50)',
    ambientSpaceShadow: 'rgba(72, 33, 40, 0.24)',
    dropShadowRgba: 'rgba(72, 33, 40, 0.28)',
    ribbon: {
      stop0: '#FFF4F1',
      stop1: '#FAD5CF',
      stop2: '#D9827D',
      stop3: '#8B424B',
      highlightEdge: 'rgba(255, 250, 248, 0.84)',
      rearOpacity: 0.78,
      frontOpacity: 0.94,
      filamentStroke: 'rgba(255, 246, 243, 0.62)',
      glowColor: 'rgba(250, 213, 207, 0.48)',
    },
  },
};

export function getProductFamilyPalette(flavourId: FlavourId): ProductFamilyPalette {
  return PRODUCT_FAMILY_PALETTES[flavourId];
}

export interface PackagingFormatItem {
  readonly id: PackagingFormatId;
  readonly label: string;
  readonly fullName: string;
  readonly caption: string;
}

export interface ProductFamilyCopy {
  readonly sectionAriaLabel: string;
  readonly eyebrow: string;
  readonly switcherAriaLabel: string;
  readonly switcherOptions: readonly [
    { readonly id: 'bergamot'; readonly label: string },
    { readonly id: 'fig'; readonly label: string },
  ];
  readonly headlineLine1: string;
  readonly headlineLine2: string;
  readonly supportingCopy: string;
  readonly closingLine: string;
  readonly formatsAriaLabel: string;
  readonly formats: readonly PackagingFormatItem[];
  readonly ctaLabel: string;
  readonly liveAnnouncement: string;
  readonly altText: {
    readonly jar: string;
    readonly pouch: string;
    readonly biteFront: string;
    readonly biteAlt: string;
    readonly chocolatePiece: string;
  };
}

export function getProductFamilyCopy(
  lang: LanguageCode,
  flavourId: FlavourId,
): ProductFamilyCopy {
  const isCalm = flavourId === 'bergamot';

  if (lang === 'hi') {
    return {
      sectionAriaLabel: 'HappiMe प्रोडक्ट कलेक्शन',
      eyebrow: `THE ${BRAND_NAME} COLLECTION`,
      switcherAriaLabel: 'HappiMe प्रोडक्ट चुनें',
      switcherOptions: [
        { id: 'bergamot', label: 'Calm Bites' },
        { id: 'fig', label: 'Period Bites' },
      ],
      headlineLine1: 'छोटे पल।',
      headlineLine2: 'उन्हें अपना बनाने के कई अंदाज़।',
      supportingCopy: isCalm
        ? 'घर पर हों, काम के बीच हों या अपने किसी शांत पल में — दिन आपको जहाँ भी ले जाए, अपना छोटा सा चॉकलेट पल साथ रखें।'
        : 'रोज़ की आदतों से लेकर उन दिनों तक जब आप थोड़ी धीमी रफ़्तार चुनती हैं, एक मीठा चॉकलेट पल हमेशा अपने पास रखें।',
      closingLine: isCalm
        ? 'एक पल निकालें। इसे अपना बनाएँ।'
        : 'अपने लिए थोड़े ज़्यादा प्यार का छोटा सा पल।',
      formatsAriaLabel: 'पैकेजिंग फॉर्मेट देखें',
      formats: [
        {
          id: 'jar',
          label: 'Jar',
          fullName: 'सिग्नेचर जार',
          caption: 'पारदर्शी थ्रेडेड जार में फॉइल से लिपटी डार्क चॉकलेट बाइट्स।',
        },
        {
          id: 'pouch',
          label: 'Pouch',
          fullName: 'एवरीडे पाउच',
          caption: 'मूल HappiMe लेबल के साथ आसान रीसीलेबल पाउच फॉर्मेट।',
        },
        {
          id: 'bites',
          label: 'Bite',
          fullName: 'इंडिविजुअल बाइट्स',
          caption: 'सिल्वर फॉइल और मूल पेपर बैंड में सील की गई हर बाइट।',
        },
      ],
      ctaLabel: isCalm ? 'Explore Calm Bites' : 'Explore Period Bites',
      liveAnnouncement: isCalm
        ? 'Happy Calm Bites कलेक्शन दिखाया जा रहा है'
        : 'Happy Period Bites कलेक्शन दिखाया जा रहा है',
      altText: {
        jar: isCalm
          ? 'Happy Calm Bites पारदर्शी जार जिसमें सिल्वर फॉइल में लिपटी डार्क चॉकलेट बाइट्स हैं'
          : 'Happy Period Bites पारदर्शी जार जिसमें सिल्वर फॉइल में लिपटी डार्क चॉकलेट बाइट्स हैं',
        pouch: isCalm
          ? 'Happy Calm Bites रीसीलेबल पाउच'
          : 'Happy Period Bites रीसीलेबल पाउच',
        biteFront: isCalm
          ? 'Happy Calm Bites की सिल्वर फॉइल बाइट का सामने वाला HappiMe लोगो साइड'
          : 'Happy Period Bites की सिल्वर फॉइल बाइट का सामने वाला HappiMe लोगो साइड',
        biteAlt: isCalm
          ? 'Happy Calm Bites की सिल्वर फॉइल बाइट का Calm Bite पेपर बैंड साइड'
          : 'Happy Period Bites की सिल्वर फॉइल बाइट का Love Your Period Days पेपर बैंड साइड',
        chocolatePiece: 'फ्लोटिंग डार्क चॉकलेट के टुकड़े',
      },
    };
  }

  return {
    sectionAriaLabel: 'The HappiMe Collection — Floating Product Family Showcase',
    eyebrow: `THE ${BRAND_NAME} COLLECTION`,
    switcherAriaLabel: 'Switch HappiMe product category',
    switcherOptions: [
      { id: 'bergamot', label: 'Calm Bites' },
      { id: 'fig', label: 'Period Bites' },
    ],
    headlineLine1: 'Little moments.',
    headlineLine2: 'Many ways to make them yours.',
    supportingCopy: isCalm
      ? 'At home, between plans or during a quiet moment of your own — enjoy your little bite wherever the day takes you.'
      : 'From familiar routines to the days you take a little slower, keep a little chocolate moment close to you.',
    closingLine: isCalm
      ? 'Take a moment. Make it yours.'
      : 'Your little moment of extra love.',
    formatsAriaLabel: 'Explore packaging formats',
    formats: [
      {
        id: 'jar',
        label: 'Jar',
        fullName: 'Signature Jar',
        caption: 'Transparent threaded jar filled with foil-sealed dark chocolate bites.',
      },
      {
        id: 'pouch',
        label: 'Pouch',
        fullName: 'Everyday Pouch',
        caption: 'Compact resealable pouch finished with the circular HappiMe label.',
      },
      {
        id: 'bites',
        label: 'Bite',
        fullName: 'Individual Bites',
        caption: isCalm
          ? 'Silver foil wrappers showing both the HappiMe front seal and Calm Bite band.'
          : 'Silver foil wrappers showing both the HappiMe front seal and Love Your Period Days band.',
      },
    ],
    ctaLabel: isCalm ? 'Explore Calm Bites' : 'Explore Period Bites',
    liveAnnouncement: isCalm
      ? 'Now showing the Happy Calm Bites floating collection'
      : 'Now showing the Happy Period Bites floating collection',
    altText: {
      jar: isCalm
        ? 'Happy Calm Bites transparent jar floating at a refined tilt'
        : 'Happy Period Bites transparent jar floating at a refined tilt',
      pouch: isCalm
        ? 'Happy Calm Bites resealable pouch with circular Deep Teal HappiMe label'
        : 'Happy Period Bites resealable pouch with circular pink HappiMe label',
      biteFront: isCalm
        ? 'Happy Calm Bites silver foil pack showing the front HappiMe logo seal'
        : 'Happy Period Bites silver foil pack showing the front HappiMe logo seal',
      biteAlt: isCalm
        ? 'Happy Calm Bites silver foil pack showing the alternate Calm Bite branded band'
        : 'Happy Period Bites silver foil pack showing the alternate Love Your Period Days branded band',
      chocolatePiece: 'Floating dark chocolate square piece',
    },
  };
}

/**
 * 5-Phase Floating Cinematic Choreography timeline (non-blocking, cancels cleanly on interaction).
 */
export const CINEMATIC_TIMELINE_MS = {
  assemblyReady: 180,
  jarStart: 2500,
  pouchStart: 4200,
  bitesStart: 5900,
  restingStart: 7600,
} as const;

export function getAutoHighlightFromPhase(
  phase: CinematicShowcasePhase,
): PackagingFormatId | null {
  if (phase === 'jar' || phase === 'pouch' || phase === 'bites') {
    return phase;
  }
  return null;
}

export const WORLD_SWITCH_TIMING_MS = {
  outgoingDuration: 150,
  incomingSettle: 420,
  complete: 620,
} as const;

export interface FamilySlotAnchor {
  x: number;
  y: number;
  heightRatio: number;
  bottomEdgeNdc: number;
  visible: boolean;
}

export interface FamilyJarPlacement {
  x: number;
  y: number;
  scale: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export type CompositionStageMode = 'desktop' | 'compact';

export interface AssetVisibleMetrics {
  readonly naturalWidth: number;
  readonly naturalHeight: number;
  /** Visible (alpha > 24) aspect ratio width / height */
  readonly visibleAspect: number;
}

/**
 * Measured aspect ratios of every floating transparent WebP asset.
 */
export const PRODUCT_FAMILY_ASSET_METRICS: Record<
  FlavourId,
  {
    readonly pouch: AssetVisibleMetrics;
    readonly jarFallback: AssetVisibleMetrics;
    readonly biteFront: AssetVisibleMetrics;
    readonly biteAlt: AssetVisibleMetrics;
    readonly chocolateHeroLeft: AssetVisibleMetrics;
    readonly chocolateRearUpper: AssetVisibleMetrics;
    readonly chocolateFrontRight: AssetVisibleMetrics;
  }
> = {
  bergamot: {
    pouch: { naturalWidth: 507, naturalHeight: 840, visibleAspect: 0.601 },
    jarFallback: { naturalWidth: 615, naturalHeight: 860, visibleAspect: 0.713 },
    biteFront: { naturalWidth: 218, naturalHeight: 209, visibleAspect: 1.043 },
    biteAlt: { naturalWidth: 293, naturalHeight: 226, visibleAspect: 1.296 },
    chocolateHeroLeft: { naturalWidth: 380, naturalHeight: 304, visibleAspect: 1.25 },
    chocolateRearUpper: { naturalWidth: 312, naturalHeight: 340, visibleAspect: 0.918 },
    chocolateFrontRight: { naturalWidth: 380, naturalHeight: 306, visibleAspect: 1.242 },
  },
  fig: {
    pouch: { naturalWidth: 508, naturalHeight: 840, visibleAspect: 0.6 },
    jarFallback: { naturalWidth: 615, naturalHeight: 860, visibleAspect: 0.713 },
    biteFront: { naturalWidth: 218, naturalHeight: 209, visibleAspect: 1.043 },
    biteAlt: { naturalWidth: 293, naturalHeight: 226, visibleAspect: 1.296 },
    chocolateHeroLeft: { naturalWidth: 380, naturalHeight: 304, visibleAspect: 1.25 },
    chocolateRearUpper: { naturalWidth: 312, naturalHeight: 340, visibleAspect: 0.918 },
    chocolateFrontRight: { naturalWidth: 380, naturalHeight: 306, visibleAspect: 1.242 },
  },
};

export interface StageBoxRect {
  /** Left edge in normalized rig space [0..1] */
  readonly left: number;
  /** Bottom edge in normalized rig space [0..1] (0 = bottom of rig, 1 = top) */
  readonly bottom: number;
  /** Width in normalized rig space [0..1] */
  readonly width: number;
  /** Height in normalized rig space [0..1] */
  readonly height: number;
  /** Horizontal center (left + width / 2) */
  readonly centerX: number;
  /** Top edge (bottom + height) */
  readonly top: number;
  /** Intentional sculptural resting tilt in degrees */
  readonly tiltDeg: number;
}

export interface StageShadowEllipse {
  readonly left: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

export interface UnifiedFamilyComposition {
  readonly flavourId: FlavourId;
  readonly mode: CompositionStageMode;
  /** Locked aspect ratio (width / height) of the unified floating product-stage coordinate rig */
  readonly rigAspect: number;
  readonly pouch: StageBoxRect;
  readonly jar: StageBoxRect;
  readonly biteFront: StageBoxRect;
  readonly biteAlt: StageBoxRect;
  readonly chocolates: {
    readonly rearUpper: StageBoxRect;
    readonly midLeft: StageBoxRect;
    readonly frontRight: StageBoxRect;
  };
  /** Soft atmospheric space shadows floating subtly below the suspended cluster (zero stone platform) */
  readonly shadows: {
    readonly ambientCluster: StageShadowEllipse;
    readonly jarAmbient: StageShadowEllipse;
  };
  /**
   * Soft elliptical exclusion mask aligned to the translucent 3D jar lid/shoulder so
   * background serif lettering fades behind the cap without making the jar opaque.
   */
  readonly serifExclusionMask: {
    readonly centerXPercent: number;
    readonly centerYFromTopPercent: number;
    readonly radiusXPercent: number;
    readonly radiusYPercent: number;
  };
  /** Union visible horizontal bounds [minX, maxX] of the complete floating product arrangement */
  readonly unionBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly centerX: number;
  };
}

function makeBox(
  left: number,
  bottom: number,
  width: number,
  height: number,
  tiltDeg = 0,
): StageBoxRect {
  const r = (n: number) => Number(n.toFixed(4));
  return {
    left: r(left),
    bottom: r(bottom),
    width: r(width),
    height: r(height),
    centerX: r(left + width * 0.5),
    top: r(bottom + height),
    tiltDeg,
  };
}

function makeShadow(
  centerX: number,
  bottom: number,
  width: number,
  height: number,
): StageShadowEllipse {
  const r = (n: number) => Number(n.toFixed(4));
  return {
    left: r(centerX - width * 0.5),
    bottom: r(bottom),
    width: r(width),
    height: r(height),
  };
}

/**
 * Single authoritative responsive floating-composition coordinate solver.
 * Arranges the tilted Hero 3D Jar, counter-tilted Supporting Pouch, independent
 * Front & Alternate Silver Foil Bites, sculptural Floating Dark Chocolates,
 * ambient space shadows, and serif exclusion halo inside a locked-aspect [0..1]×[0..1] rig.
 *
 * ZERO stone platforms or floor blocks — purely sculptural zero-gravity commercial styling.
 */
export function computeUnifiedFamilyComposition(
  flavourId: FlavourId,
  mode: CompositionStageMode,
): UnifiedFamilyComposition {
  const metrics = PRODUCT_FAMILY_ASSET_METRICS[flavourId];
  const isCompact = mode === 'compact';
  const rigAspect = isCompact ? 1.04 : 1.24;

  // 1. Dominant Hero 3D Jar — slightly right of center, hovering at an intentional luxury tilt
  const jarCenterX = isCompact ? 0.56 : 0.565;
  const jarHeight = isCompact ? 0.625 : 0.645;
  const jarWidth = (jarHeight * metrics.jarFallback.visibleAspect) / rigAspect;
  const jarBottom = isCompact ? 0.215 : 0.195;
  const jarTiltDeg = isCompact ? -4.2 : -5.4;

  // 2. Supporting Resealable Pouch — floating behind-left at a sculptural counter-tilt
  const pouchCenterX = isCompact ? 0.258 : 0.278;
  const pouchHeight = isCompact ? 0.495 : 0.52;
  const pouchWidth = (pouchHeight * metrics.pouch.visibleAspect) / rigAspect;
  const pouchBottom = isCompact ? 0.265 : 0.245;
  const pouchTiltDeg = isCompact ? -6.2 : -7.2;

  // 3. Silver Foil Bite — FRONT (HappiMe circular logo face), floating foreground lower-left
  const biteFrontCenterX = isCompact ? 0.285 : 0.325;
  const biteFrontWidth = isCompact ? 0.215 : 0.175;
  const biteFrontHeight =
    (biteFrontWidth * rigAspect) / metrics.biteFront.visibleAspect;
  const biteFrontBottom = isCompact ? 0.068 : 0.082;
  const biteFrontTiltDeg = isCompact ? -8.5 : -10.0;

  // 4. Silver Foil Bite — ALTERNATE / BACK FACE (Calm Bite / Love Your Period Days), floating lower-center-right
  const biteAltCenterX = isCompact ? 0.575 : 0.565;
  const biteAltWidth = isCompact ? 0.255 : 0.21;
  const biteAltHeight = (biteAltWidth * rigAspect) / metrics.biteAlt.visibleAspect;
  const biteAltBottom = isCompact ? 0.048 : 0.056;
  const biteAltTiltDeg = isCompact ? 6.0 : 7.0;

  // 5. Sculptural Floating Dark Chocolate Pieces across 3 controlled depth planes
  const rearUpperWidth = isCompact ? 0.138 : 0.12;
  const rearUpperHeight =
    (rearUpperWidth * rigAspect) / metrics.chocolateRearUpper.visibleAspect;
  const rearUpperCenterX = isCompact ? 0.845 : 0.825;
  const rearUpperBottom = isCompact ? 0.645 : 0.615;

  const midLeftWidth = isCompact ? 0.135 : 0.122;
  const midLeftHeight =
    (midLeftWidth * rigAspect) / metrics.chocolateHeroLeft.visibleAspect;
  const midLeftCenterX = isCompact ? 0.112 : 0.135;
  const midLeftBottom = isCompact ? 0.545 : 0.505;

  const frontRightWidth = isCompact ? 0.185 : 0.165;
  const frontRightHeight =
    (frontRightWidth * rigAspect) / metrics.chocolateFrontRight.visibleAspect;
  const frontRightCenterX = isCompact ? 0.84 : 0.815;
  const frontRightBottom = isCompact ? 0.185 : 0.168;

  // 6. Auto-center the entire floating union horizontally at exact 0.500 inside the rig
  const rawMinX = Math.min(
    pouchCenterX - pouchWidth * 0.5,
    biteFrontCenterX - biteFrontWidth * 0.5,
    midLeftCenterX - midLeftWidth * 0.5,
  );
  const rawMaxX = Math.max(
    jarCenterX + jarWidth * 0.5,
    rearUpperCenterX + rearUpperWidth * 0.5,
    frontRightCenterX + frontRightWidth * 0.5,
  );
  const shiftX = 0.5 - (rawMinX + rawMaxX) * 0.5;

  const pouch = makeBox(
    pouchCenterX + shiftX - pouchWidth * 0.5,
    pouchBottom,
    pouchWidth,
    pouchHeight,
    pouchTiltDeg,
  );
  const jar = makeBox(
    jarCenterX + shiftX - jarWidth * 0.5,
    jarBottom,
    jarWidth,
    jarHeight,
    jarTiltDeg,
  );
  const biteFront = makeBox(
    biteFrontCenterX + shiftX - biteFrontWidth * 0.5,
    biteFrontBottom,
    biteFrontWidth,
    biteFrontHeight,
    biteFrontTiltDeg,
  );
  const biteAlt = makeBox(
    biteAltCenterX + shiftX - biteAltWidth * 0.5,
    biteAltBottom,
    biteAltWidth,
    biteAltHeight,
    biteAltTiltDeg,
  );
  const rearUpper = makeBox(
    rearUpperCenterX + shiftX - rearUpperWidth * 0.5,
    rearUpperBottom,
    rearUpperWidth,
    rearUpperHeight,
    isCompact ? 12 : 15,
  );
  const midLeft = makeBox(
    midLeftCenterX + shiftX - midLeftWidth * 0.5,
    midLeftBottom,
    midLeftWidth,
    midLeftHeight,
    isCompact ? -14 : -18,
  );
  const frontRight = makeBox(
    frontRightCenterX + shiftX - frontRightWidth * 0.5,
    frontRightBottom,
    frontRightWidth,
    frontRightHeight,
    isCompact ? 7 : 10,
  );

  const minX = Number((rawMinX + shiftX).toFixed(4));
  const maxX = Number((rawMaxX + shiftX).toFixed(4));

  // 7. Delicate ambient floating-space depth cues (far below cluster, zero solid podium shadow)
  const shadows = {
    ambientCluster: makeShadow(0.5, 0.008, 0.72, 0.056),
    jarAmbient: makeShadow(jar.centerX, 0.022, jar.width * 0.88, 0.042),
  };

  // 8. Soft feathered serif exclusion halo aligned to the translucent upper 3D jar cap/shoulder
  const jarUpperMidYFromBottom = jar.bottom + jar.height * 0.72;
  const serifExclusionMask = {
    centerXPercent: Number((jar.centerX * 100).toFixed(2)),
    centerYFromTopPercent: Number(((1 - jarUpperMidYFromBottom) * 100).toFixed(2)),
    radiusXPercent: Number((jar.width * 62).toFixed(2)),
    radiusYPercent: Number((jar.height * 46).toFixed(2)),
  };

  return {
    flavourId,
    mode,
    rigAspect,
    pouch,
    jar,
    biteFront,
    biteAlt,
    chocolates: {
      rearUpper,
      midLeft,
      frontRight,
    },
    shadows,
    serifExclusionMask,
    unionBounds: {
      minX,
      maxX,
      centerX: Number(((minX + maxX) * 0.5).toFixed(4)),
    },
  };
}

/**
 * Computes exact world-space placement & scale for the travelling 3D GLB jar so it
 * centers cleanly inside [data-family-jar-slot] (desktop) or [data-family-jar-slot-mobile]
 * using the exact ProductStage PerspectiveCamera (fov = 30°, cameraZ = 8.6).
 */
export function computeProductFamilyJarPlacement(params: {
  slot: FamilySlotAnchor;
  jarWorldHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  isMobile: boolean;
  cameraFovDeg?: number;
  cameraZ?: number;
  jarZ?: number;
}): FamilyJarPlacement {
  const {
    slot,
    jarWorldHeight,
    viewportWidth,
    viewportHeight,
    isMobile,
    cameraFovDeg = 30,
    cameraZ = 8.6,
    jarZ = isMobile ? 0.18 : 0.2,
  } = params;

  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(480, viewportHeight);
  const aspect = safeW / safeH;
  const dist = Math.max(2, cameraZ - jarZ);
  const visibleWorldHeight =
    2 * Math.tan(((cameraFovDeg * Math.PI) / 180) * 0.5) * dist;
  const visibleWorldWidth = visibleWorldHeight * aspect;
  const jarWorldWidth = jarWorldHeight * 0.715;

  const targetHeightFill = 0.96;
  const desiredFractionOfCanvas =
    clamp(slot.heightRatio, 0.18, 0.82) * targetHeightFill;
  const scaleByHeight =
    (desiredFractionOfCanvas * visibleWorldHeight) /
    Math.max(0.5, jarWorldHeight);

  const maxWidthFraction = isMobile ? 0.48 : 0.34;
  const scaleByWidth =
    (maxWidthFraction * visibleWorldWidth) / Math.max(0.4, jarWorldWidth);

  const scale = Number(
    clamp(
      Math.min(scaleByHeight, scaleByWidth),
      isMobile ? 0.34 : 0.44,
      isMobile ? 0.64 : 0.88,
    ).toFixed(4),
  );

  // Align jar bottom edge directly to slot.bottomEdgeNdc for crisp multi-plane lock
  const projectedHalfHeightNdc = (jarWorldHeight * scale) / visibleWorldHeight;
  const seatedY = slot.bottomEdgeNdc + projectedHalfHeightNdc;
  const y = Number(clamp(seatedY, -1.65, 2.1).toFixed(4));

  return {
    x: Number(slot.x.toFixed(4)),
    y,
    scale,
  };
}

export interface FamilyEmphasisStyle {
  readonly jarScale: number;
  readonly jarOffsetZ: number;
  readonly jarRotYDelta: number;
  readonly jarRotZDelta: number;
  readonly pouchScale: number;
  readonly pouchLiftY: number;
  readonly pouchTiltDelta: number;
  readonly pouchOpacity: number;
  readonly bitesScale: number;
  readonly bitesLiftY: number;
  readonly biteFrontTiltDelta: number;
  readonly biteAltTiltDelta: number;
  readonly bitesOpacity: number;
  readonly chocolateScale: number;
  readonly chocolateOpacity: number;
  readonly ribbonOpacity: number;
  readonly foilGlintActive: boolean;
}

/**
 * Computes sculptural floating emphasis for Jar, Pouch, or Bite focus without breaking
 * the unified floating composition or hiding supporting objects.
 */
export function computeFamilyFocusEmphasis(
  focusedFormat: PackagingFormatId | null,
  reducedMotion = false,
): FamilyEmphasisStyle {
  if (!focusedFormat) {
    return {
      jarScale: 1,
      jarOffsetZ: 0,
      jarRotYDelta: 0,
      jarRotZDelta: 0,
      pouchScale: 1,
      pouchLiftY: 0,
      pouchTiltDelta: 0,
      pouchOpacity: 1,
      bitesScale: 1,
      bitesLiftY: 0,
      biteFrontTiltDelta: 0,
      biteAltTiltDelta: 0,
      bitesOpacity: 1,
      chocolateScale: 1,
      chocolateOpacity: 1,
      ribbonOpacity: 1,
      foilGlintActive: false,
    };
  }

  if (focusedFormat === 'jar') {
    return {
      jarScale: reducedMotion ? 1 : 1.055,
      jarOffsetZ: reducedMotion ? 0 : 0.28,
      jarRotYDelta: reducedMotion ? 0 : -0.1,
      jarRotZDelta: reducedMotion ? 0 : 0.032,
      pouchScale: reducedMotion ? 1 : 0.96,
      pouchLiftY: reducedMotion ? 0 : 4,
      pouchTiltDelta: reducedMotion ? 0 : -1.5,
      pouchOpacity: 0.76,
      bitesScale: reducedMotion ? 1 : 0.97,
      bitesLiftY: reducedMotion ? 0 : 3,
      biteFrontTiltDelta: 0,
      biteAltTiltDelta: 0,
      bitesOpacity: 0.8,
      chocolateScale: 1,
      chocolateOpacity: 0.86,
      ribbonOpacity: 1,
      foilGlintActive: false,
    };
  }

  if (focusedFormat === 'pouch') {
    return {
      jarScale: reducedMotion ? 1 : 0.96,
      jarOffsetZ: reducedMotion ? 0 : -0.1,
      jarRotYDelta: reducedMotion ? 0 : 0.09,
      jarRotZDelta: reducedMotion ? 0 : -0.024,
      pouchScale: reducedMotion ? 1 : 1.065,
      pouchLiftY: reducedMotion ? 0 : -10,
      pouchTiltDelta: reducedMotion ? 0 : 2.8,
      pouchOpacity: 1,
      bitesScale: reducedMotion ? 1 : 0.96,
      bitesLiftY: reducedMotion ? 0 : 4,
      biteFrontTiltDelta: 0,
      biteAltTiltDelta: 0,
      bitesOpacity: 0.76,
      chocolateScale: 0.98,
      chocolateOpacity: 0.78,
      ribbonOpacity: 0.9,
      foilGlintActive: false,
    };
  }

  // focusedFormat === 'bites' — spotlight BOTH front & alternate silver foil faces
  return {
    jarScale: reducedMotion ? 1 : 0.96,
    jarOffsetZ: reducedMotion ? 0 : -0.08,
    jarRotYDelta: reducedMotion ? 0 : -0.05,
    jarRotZDelta: reducedMotion ? 0 : -0.015,
    pouchScale: reducedMotion ? 1 : 0.96,
    pouchLiftY: reducedMotion ? 0 : 4,
    pouchTiltDelta: 0,
    pouchOpacity: 0.74,
    bitesScale: reducedMotion ? 1 : 1.095,
    bitesLiftY: reducedMotion ? 0 : -10,
    biteFrontTiltDelta: reducedMotion ? 0 : 4.0,
    biteAltTiltDelta: reducedMotion ? 0 : -3.0,
    bitesOpacity: 1,
    chocolateScale: reducedMotion ? 1 : 1.03,
    chocolateOpacity: 0.96,
    ribbonOpacity: 0.96,
    foilGlintActive: !reducedMotion,
  };
}

export interface FamilyParallaxOffsets {
  readonly wordX: number;
  readonly wordY: number;
  readonly ribbonX: number;
  readonly ribbonY: number;
  readonly pouchX: number;
  readonly pouchY: number;
  readonly biteFrontX: number;
  readonly biteFrontY: number;
  readonly biteAltX: number;
  readonly biteAltY: number;
  readonly chocoRearX: number;
  readonly chocoRearY: number;
  readonly chocoFrontX: number;
  readonly chocoFrontY: number;
}

/**
 * Restrained multi-plane floating depth parallax strictly for pointer-capable desktop screens.
 * Returns exact zeroes on compact/mobile viewports or reduced-motion mode.
 */
export function computeFamilyParallaxOffsets(params: {
  pointerX: number;
  pointerY: number;
  scrollOffset: number;
  isCompact: boolean;
  reducedMotion: boolean;
}): FamilyParallaxOffsets {
  const { pointerX, pointerY, scrollOffset, isCompact, reducedMotion } = params;
  if (isCompact || reducedMotion) {
    return {
      wordX: 0,
      wordY: 0,
      ribbonX: 0,
      ribbonY: 0,
      pouchX: 0,
      pouchY: 0,
      biteFrontX: 0,
      biteFrontY: 0,
      biteAltX: 0,
      biteAltY: 0,
      chocoRearX: 0,
      chocoRearY: 0,
      chocoFrontX: 0,
      chocoFrontY: 0,
    };
  }

  const px = clamp(pointerX, -1, 1);
  const py = clamp(pointerY, -1, 1);
  const s = clamp(scrollOffset, -1, 1);

  return {
    wordX: Number((-px * 11).toFixed(2)),
    wordY: Number((-py * 6 + s * 14).toFixed(2)),
    ribbonX: Number((px * 4).toFixed(2)),
    ribbonY: Number((py * 2.5 - s * 6).toFixed(2)),
    pouchX: Number((px * 5.5).toFixed(2)),
    pouchY: Number((py * 3.5 - s * 8).toFixed(2)),
    biteFrontX: Number((px * 9.5).toFixed(2)),
    biteFrontY: Number((py * 5.5 - s * 11).toFixed(2)),
    biteAltX: Number((px * 11).toFixed(2)),
    biteAltY: Number((py * 6.2 - s * 12).toFixed(2)),
    chocoRearX: Number((-px * 5).toFixed(2)),
    chocoRearY: Number((-py * 3.5 - s * 5).toFixed(2)),
    chocoFrontX: Number((px * 8.5).toFixed(2)),
    chocoFrontY: Number((py * 5 - s * 10).toFixed(2)),
  };
}

/**
 * Lightweight zero-allocation pub/sub bridge from ProductFamilyShowcase to ProductStage
 * so hovering/selecting Jar, Pouch, or Bite smoothly animates the live 3D GLB jar's poise
 * without triggering React re-renders on the Three.js canvas tree.
 */
export interface FamilyJarPoiseSignal {
  focusedFormat: PackagingFormatId | null;
}

type FamilyJarPoiseListener = (signal: FamilyJarPoiseSignal) => void;

let latestJarPoise: FamilyJarPoiseSignal = { focusedFormat: null };
const jarPoiseListeners = new Set<FamilyJarPoiseListener>();

export function publishFamilyJarPoise(signal: FamilyJarPoiseSignal): void {
  if (latestJarPoise.focusedFormat === signal.focusedFormat) return;
  latestJarPoise = { focusedFormat: signal.focusedFormat };
  jarPoiseListeners.forEach((listener) => listener(latestJarPoise));
}

export function getLatestFamilyJarPoise(): FamilyJarPoiseSignal {
  return latestJarPoise;
}

export function subscribeFamilyJarPoise(
  listener: FamilyJarPoiseListener,
): () => void {
  jarPoiseListeners.add(listener);
  listener(latestJarPoise);
  return () => {
    jarPoiseListeners.delete(listener);
  };
}

import type { LanguageCode } from '../data/happimeContent';

export const ABOUT_LETTER_PALETTE = {
  deepTeal: '#0B6477',
  darkTeal: '#073D49',
  deepestTeal: '#052D36',
  peachPink: '#F7B5AD',
  darkRose: '#632E36',
  paperCanvas: '#F7F5EF',
  letterSurface: '#FFFEFA',
  softTeal: '#E5F3F5',
  softPeach: '#FBE5DE',
  mistTeal: '#EEF6F7',
  hairline: 'rgba(7, 61, 73, 0.14)',
  hairlineSoft: 'rgba(7, 61, 73, 0.08)',
  inkMuted: '#465D63',
} as const;

/**
 * Single authentic dark chocolate square cutout used strictly as a refined
 * editorial visual detail inside Point 02 ("Rich Dark Chocolate").
 */
export const ABOUT_DARK_CHOCOLATE_ASSET =
  '/assets/chocolate/piece-hero-left.webp';

export type ThoughtfulDetailId =
  | 'little-moment'
  | 'rich-dark-chocolate'
  | 'different-days'
  | 'thoughtful-transparency';

export type ThoughtfulDetailSurfaceTone =
  | 'soft-teal'
  | 'soft-peach'
  | 'dual-ivory'
  | 'mist-teal';

export type ThoughtfulDetailVisualKind =
  | 'moment-heart-lines'
  | 'dark-chocolate-detail'
  | 'dual-rhythm-paths'
  | 'transparency-label-frame';

export interface ThoughtfulDetailItem {
  readonly id: ThoughtfulDetailId;
  readonly number: '01' | '02' | '03' | '04';
  readonly title: string;
  readonly description: string;
  readonly surfaceTone: ThoughtfulDetailSurfaceTone;
  readonly visualKind: ThoughtfulDetailVisualKind;
  readonly actionLabel?: string;
}

export interface AboutLetterContent {
  readonly experience01: {
    readonly eyebrow: string;
    readonly noteTag: string;
    readonly headlineLines: readonly [string, string, string, string];
    readonly supportingLine: string;
    readonly readLetterCue: string;
    readonly stationeryHeader: string;
    readonly stationeryFolio: string;
    readonly letterSalutation: string;
    readonly letterParagraphs: readonly [
      string,
      string,
      string,
      string,
      string,
    ];
    readonly letterSignOff: string;
    readonly letterBrandName: string;
    readonly letterTagline: string;
  };
  readonly experience02: {
    readonly eyebrow: string;
    readonly headlineLines: readonly [string, string];
    readonly supportingCopy: string;
    readonly details: readonly [
      ThoughtfulDetailItem,
      ThoughtfulDetailItem,
      ThoughtfulDetailItem,
      ThoughtfulDetailItem,
    ];
  };
  readonly experience03: {
    readonly chapterIndex: string;
    readonly eyebrow: string;
    readonly mainStatementLines: readonly [string, string];
    readonly secondaryPrefix: string;
    readonly secondaryUnderlined: string;
    readonly secondaryPunctuation: string;
    readonly supportingCopy: string;
    readonly brandSignature: string;
    readonly ctaLabel: string;
  };
}

export const ABOUT_LETTER_CONTENT: Record<LanguageCode, AboutLetterContent> = {
  en: {
    experience01: {
      eyebrow: 'ABOUT HappiMe',
      noteTag: 'A LITTLE NOTE / 01',
      headlineLines: ['To the person', 'behind all', 'the things', 'you do.'],
      supportingLine:
        'Not another thing on your to-do list. Just a little something for yourself.',
      readLetterCue: 'Read the letter',
      stationeryHeader: 'A LITTLE LETTER TO YOU',
      stationeryFolio: 'NO. 01',
      letterSalutation: 'Dear you,',
      letterParagraphs: [
        'Somewhere between the plans, the people and the everyday rush, there is still a little moment that belongs entirely to you.',
        "That's the moment we had in mind when creating HappiMe.",
        'Not because every day has to be perfect. Not because every moment has to be productive.',
        'But because the little things you do for yourself matter, too.',
        'Different days. Different feelings. Always a little room for you.',
      ],
      letterSignOff: 'With a little love,',
      letterBrandName: 'HappiMe',
      letterTagline: 'Small Bites. Lasting Happiness.',
    },
    experience02: {
      eyebrow: 'THE LITTLE THOUGHTS BEHIND HappiMe',
      headlineLines: ["It's the little things", 'that make all the difference.'],
      supportingCopy: 'Four thoughtful details. One little reason to smile.',
      details: [
        {
          id: 'little-moment',
          number: '01',
          title: 'A Little Moment For You',
          description:
            "Happiness doesn't always wait for big occasions. HappiMe is made for the quiet pauses and personal moments that belong to you.",
          surfaceTone: 'soft-teal',
          visualKind: 'moment-heart-lines',
        },
        {
          id: 'rich-dark-chocolate',
          number: '02',
          title: 'Rich Dark Chocolate',
          description:
            'Every HappiMe bite begins with smooth, deeply satisfying dark chocolate made for rituals worth slowing down for.',
          surfaceTone: 'soft-peach',
          visualKind: 'dark-chocolate-detail',
        },
        {
          id: 'different-days',
          number: '03',
          title: 'Made For Different Days',
          description:
            'Some moments belong to calm. Some belong to a little extra kindness. Two distinct dark chocolate experiences for how today feels.',
          surfaceTone: 'dual-ivory',
          visualKind: 'dual-rhythm-paths',
        },
        {
          id: 'thoughtful-transparency',
          number: '04',
          title: 'Thoughtful Transparency',
          description:
            'Every little bite has a story. Discover the thoughtfully chosen ingredients and clear product details behind yours.',
          surfaceTone: 'mist-teal',
          visualKind: 'transparency-label-frame',
          actionLabel: 'View Product Information',
        },
      ],
    },
    experience03: {
      chapterIndex: '03 / A LITTLE REMINDER',
      eyebrow: 'A LITTLE REMINDER FROM HappiMe',
      mainStatementLines: ['You are more than', 'the things you get done.'],
      secondaryPrefix: 'Make a little ',
      secondaryUnderlined: 'room for you',
      secondaryPunctuation: '.',
      supportingCopy:
        'However today feels, whatever tomorrow brings, your little moments are yours to keep.',
      brandSignature: 'Small Bites. Lasting Happiness.',
      ctaLabel: 'Find Your Little Moment',
    },
  },
  hi: {
    experience01: {
      eyebrow: 'ABOUT HappiMe',
      noteTag: 'एक छोटा संदेश / 01',
      headlineLines: ['उस इंसान के नाम', 'जो हर काम के', 'पीछे चुपचाप', 'खड़ा रहता है।'],
      supportingLine:
        'आपकी टू-डू लिस्ट का एक और काम नहीं। बस अपने लिए एक छोटी सी चीज़।',
      readLetterCue: 'पत्र पढ़ें',
      stationeryHeader: 'आपके नाम एक छोटा सा पत्र',
      stationeryFolio: 'क्रमांक 01',
      letterSalutation: 'प्रिय आप,',
      letterParagraphs: [
        'योजनाओं, लोगों और रोज़मर्रा की भागदौड़ के बीच, अब भी एक छोटा सा पल है जो पूरी तरह सिर्फ़ आपका है।',
        'HappiMe बनाते समय हमारे मन में वही पल था।',
        'इसलिए नहीं कि हर दिन परफ़ेक्ट होना चाहिए। इसलिए नहीं कि हर पल उत्पादक होना चाहिए।',
        'बल्कि इसलिए कि जो छोटी चीज़ें आप अपने लिए करती हैं, वे भी मायने रखती हैं।',
        'अलग दिन। अलग एहसास। आपके लिए हमेशा थोड़ी सी जगह।',
      ],
      letterSignOff: 'थोड़े से प्यार के साथ,',
      letterBrandName: 'HappiMe',
      letterTagline: 'Small Bites. Lasting Happiness.',
    },
    experience02: {
      eyebrow: 'HappiMe के पीछे के छोटे विचार',
      headlineLines: ['यही छोटी-छोटी बातें', 'हर फ़र्क़ बनाती हैं।'],
      supportingCopy: 'चार सोच-समझकर रचे गए पहलू। मुस्कुराने की एक छोटी सी वजह।',
      details: [
        {
          id: 'little-moment',
          number: '01',
          title: 'एक छोटा पल आपके लिए',
          description:
            'खुशी के लिए हमेशा किसी बड़े मौके की ज़रूरत नहीं होती। HappiMe आपके अपने शांत और निजी पलों के लिए है।',
          surfaceTone: 'soft-teal',
          visualKind: 'moment-heart-lines',
        },
        {
          id: 'rich-dark-chocolate',
          number: '02',
          title: 'भरपूर डार्क चॉकलेट',
          description:
            'कोको के भरपूर स्वाद के साथ स्वादिष्ट डार्क चॉकलेट बाइट्स, उन पलों के लिए जब आप थोड़ा रुकना चाहती हैं।',
          surfaceTone: 'soft-peach',
          visualKind: 'dark-chocolate-detail',
        },
        {
          id: 'different-days',
          number: '03',
          title: 'हर अलग दिन के लिए',
          description:
            'कुछ पल सुकून के होते हैं और कुछ थोड़े ज़्यादा प्यार के। आज जैसा भी दिन हो, उसके लिए एक खास अनुभव।',
          surfaceTone: 'dual-ivory',
          visualKind: 'dual-rhythm-paths',
        },
        {
          id: 'thoughtful-transparency',
          number: '04',
          title: 'स्पष्ट और पारदर्शी जानकारी',
          description:
            'जानिए आपकी HappiMe Bites में क्या शामिल है और हर प्रोडक्ट की जानकारी आसानी से देखें।',
          surfaceTone: 'mist-teal',
          visualKind: 'transparency-label-frame',
          actionLabel: 'प्रोडक्ट की जानकारी देखें',
        },
      ],
    },
    experience03: {
      chapterIndex: '03 / एक छोटा सा रिमाइंडर',
      eyebrow: 'HappiMe की ओर से एक छोटा संदेश',
      mainStatementLines: ['आप केवल अपने किए हुए', 'कामों से कहीं बढ़कर हैं।'],
      secondaryPrefix: 'अपने लिए थोड़ी ',
      secondaryUnderlined: 'जगह बनाएँ',
      secondaryPunctuation: '।',
      supportingCopy:
        'आज जैसा भी महसूस हो, कल जो भी लेकर आए, आपके छोटे पल हमेशा आपके हैं।',
      brandSignature: 'Small Bites. Lasting Happiness.',
      ctaLabel: 'अपना छोटा पल खोजें',
    },
  },
};

export function getAboutLetterContent(lang: LanguageCode): AboutLetterContent {
  return ABOUT_LETTER_CONTENT[lang] ?? ABOUT_LETTER_CONTENT.en;
}

/**
 * Pure responsive column model for the Four Thoughtful Details editorial bento:
 * - Mobile (< 600px): 1 clean readable full-width column
 * - Tablet / Laptop (600px..1279px): 2 × 2 balanced editorial bento grid
 * - Wide Desktop (>= 1280px): 4 equal-importance editorial surfaces in one row
 */
export function getThoughtfulDetailsColumns(viewportWidth: number): 1 | 2 | 4 {
  if (!Number.isFinite(viewportWidth) || viewportWidth < 600) return 1;
  if (viewportWidth < 1280) return 2;
  return 4;
}

export interface LetterUnfoldInput {
  /** Normalized scroll progress [0..1] as letter enters viewport (0 = entering bottom, 1 = past center). */
  viewportProgress: number;
  /** Current viewport width in CSS px. */
  viewportWidth: number;
  /** Accessibility reduced-motion flag. */
  reducedMotion: boolean;
}

export interface LetterUnfoldState {
  /** 0 = initial softly folded poise, 1 = completely open resting stationery. */
  unfoldProgress: number;
  /** Top stationery flap fold angle in degrees (-16deg -> 0deg). */
  foldRotateXDeg: number;
  /** Subtle crease shadow opacity (0.14 -> 0.03) so settled paper looks natural and clean. */
  creaseShadowOpacity: number;
  /** Restrained desk angle (-0.75deg on wide desktop >= 1120px; 0deg on tablet/mobile to prevent clipping). */
  deskTiltDeg: number;
  /** Gentle arrival lift in px (14px -> 0px). */
  arrivalTranslateYPx: number;
  /** Whether paragraph groups & closing signature are revealed. */
  readingRevealed: boolean;
  /** Whether closing HappiMe signature stroke has finished drawing. */
  signatureRevealed: boolean;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Pure, deterministic paper-unfold kinematics for the interactive HappiMe letter.
 *
 * Design guarantees:
 * - Unfolds smoothly between viewportProgress 0.05 and 0.34 so the letter settles
 *   into a completely flat, 100% readable editorial state well before passing center.
 * - Never hides or locks reading behind slow scroll gates.
 * - Disables decorative tilt below 1120px so narrow/tablet viewports never clip edges.
 * - Immediately rests flat (unfoldProgress = 1) when reducedMotion is active.
 */
export function computeLetterUnfoldState({
  viewportProgress,
  viewportWidth,
  reducedMotion,
}: LetterUnfoldInput): LetterUnfoldState {
  const allowDeskTilt = !reducedMotion && viewportWidth >= 1120;
  const deskTiltDeg = allowDeskTilt ? -0.75 : 0;

  if (reducedMotion) {
    return {
      unfoldProgress: 1,
      foldRotateXDeg: 0,
      creaseShadowOpacity: 0.03,
      deskTiltDeg: 0,
      arrivalTranslateYPx: 0,
      readingRevealed: true,
      signatureRevealed: true,
    };
  }

  const p = clamp01(viewportProgress);
  const rawUnfold = clamp01((p - 0.04) / 0.3);
  const unfoldProgress = Number(easeOutCubic(rawUnfold).toFixed(4));
  const foldRotateXDeg = Number((-(1 - unfoldProgress) * 14).toFixed(2));
  const creaseShadowOpacity = Number((0.03 + (1 - unfoldProgress) * 0.11).toFixed(3));
  const arrivalTranslateYPx = Number(((1 - unfoldProgress) * 14).toFixed(2));

  return {
    unfoldProgress,
    foldRotateXDeg,
    creaseShadowOpacity,
    deskTiltDeg,
    arrivalTranslateYPx,
    readingRevealed: p >= 0.08,
    signatureRevealed: p >= 0.18,
  };
}

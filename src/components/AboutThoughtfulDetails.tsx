import { ArrowRight } from 'lucide-react';
import {
  ABOUT_DARK_CHOCOLATE_ASSET,
  ABOUT_LETTER_PALETTE,
  type AboutLetterContent,
  type ThoughtfulDetailItem,
} from '../utils/aboutLetter';
import { BrandText } from './BrandText';

interface AboutThoughtfulDetailsProps {
  content: AboutLetterContent['experience02'];
  visible: boolean;
  isHindi?: boolean;
  reducedMotion?: boolean;
  onOpenProductInfo?: () => void;
}

const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';

/**
 * Custom editorial visual artwork for each of the four HappiMe brand details.
 * Zero stock icon libraries, zero emojis, zero generic SaaS pictograms.
 */
function DetailEditorialVisual({
  item,
  drawn,
  reducedMotion,
}: {
  item: ThoughtfulDetailItem;
  drawn: boolean;
  reducedMotion: boolean;
}) {
  const strokeStateClass =
    drawn || reducedMotion ? 'about-detail-stroke-drawn' : '';

  if (item.visualKind === 'moment-heart-lines') {
    // 01 — A Little Moment For You:
    // Two calm continuous strokes — Deep Teal & Peach Pink — meeting in a delicate pause heart.
    return (
      <div
        className="w-full h-full flex items-center justify-start"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 216 92"
          fill="none"
          className="w-[196px] sm:w-[210px] h-[84px] sm:h-[90px] overflow-visible"
        >
          {/* Quiet horizon anchor line resting cleanly below the heart curve */}
          <line
            x1="6"
            y1="84"
            x2="206"
            y2="84"
            stroke="#0B6477"
            strokeOpacity="0.16"
            strokeWidth="1"
            strokeLinecap="round"
          />
          {/* Deep Teal sweeping line forming the left embrace & calm pause */}
          <path
            d="M8 62 C36 62, 54 44, 72 34 C86 26, 98 30, 104 42 C108 32, 120 26, 132 33 C144 40, 144 57, 128 65 C116 71, 107 76, 104 80"
            stroke="#0B6477"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={100}
            className={`about-detail-stroke about-detail-stroke-a ${strokeStateClass}`}
          />
          {/* Peach Pink companion gesture completing the heart & trailing into open space */}
          <path
            d="M104 80 C98 75, 86 68, 76 58 C67 49, 69 33, 82 28 C93 24, 102 32, 104 42 C110 29, 125 22, 139 29 C155 37, 166 56, 204 56"
            stroke="#DF8C83"
            strokeWidth="1.95"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={100}
            className={`about-detail-stroke about-detail-stroke-b ${strokeStateClass}`}
          />
          {/* Subtle focal pause dot */}
          <circle
            cx="104"
            cy="18"
            r="3.2"
            fill="#0B6477"
            className={`about-detail-dot ${
              drawn || reducedMotion ? 'about-detail-dot-visible' : ''
            }`}
          />
          <circle
            cx="204"
            cy="56"
            r="2.6"
            fill="#F7B5AD"
            stroke="#632E36"
            strokeOpacity="0.35"
            strokeWidth="1"
            className={`about-detail-dot ${
              drawn || reducedMotion ? 'about-detail-dot-visible' : ''
            }`}
          />
        </svg>
      </div>
    );
  }

  if (item.visualKind === 'dark-chocolate-detail') {
    // 02 — Rich Dark Chocolate:
    // Authentic dark chocolate square framed with clean geometric editorial lines.
    return (
      <div
        className="relative w-full h-full flex items-center justify-start"
        aria-hidden="true"
      >
        <div className="relative w-[178px] h-[92px] flex items-center justify-start">
          {/* Minimal architectural framing lines behind the chocolate detail */}
          <svg
            viewBox="0 0 178 92"
            fill="none"
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            {/* Outer delicate square frame with warm editorial mat tint */}
            <rect
              x="4"
              y="10"
              width="78"
              height="72"
              rx="15"
              fill="#F6D7CD"
              fillOpacity="0.48"
              stroke="#632E36"
              strokeOpacity="0.22"
              strokeWidth="1.25"
              pathLength={100}
              className={`about-detail-stroke about-detail-stroke-a ${strokeStateClass}`}
            />
            {/* Refined horizontal taste-note rule extending right */}
            <line
              x1="92"
              y1="46"
              x2="168"
              y2="46"
              stroke="#632E36"
              strokeOpacity="0.22"
              strokeWidth="1.2"
              strokeLinecap="round"
              pathLength={100}
              className={`about-detail-stroke about-detail-stroke-b ${strokeStateClass}`}
            />
            <line
              x1="92"
              y1="56"
              x2="136"
              y2="56"
              stroke="#0B6477"
              strokeOpacity="0.32"
              strokeWidth="1.2"
              strokeLinecap="round"
              pathLength={100}
              className={`about-detail-stroke about-detail-stroke-c ${strokeStateClass}`}
            />
            {/* Geometric cocoa-square diamond marker */}
            <rect
              x="166"
              y="42.5"
              width="7"
              height="7"
              rx="1.5"
              transform="rotate(45 169.5 46)"
              fill="#632E36"
              fillOpacity="0.72"
              className={`about-detail-dot ${
                drawn || reducedMotion ? 'about-detail-dot-visible' : ''
              }`}
            />
          </svg>

          {/* Small authentic dark chocolate square cutout with restrained depth & hover lift */}
          <div
            className="relative ml-[11px] w-[66px] h-[66px] flex items-center justify-center"
            style={{
              opacity: drawn || reducedMotion ? 1 : 0,
              transform:
                drawn || reducedMotion
                  ? 'translate3d(0, 0, 0) scale(1)'
                  : 'translate3d(0, 10px, 0) scale(0.94)',
              transition: reducedMotion
                ? 'none'
                : `opacity 460ms ${EASE_OUT_EXPO} 160ms, transform 520ms ${EASE_OUT_EXPO} 160ms`,
            }}
          >
            <img
              src={ABOUT_DARK_CHOCOLATE_ASSET}
              alt=""
              loading="lazy"
              decoding="async"
              width={66}
              height={66}
              className="about-detail-chocolate-piece w-[64px] h-[64px] object-contain select-none pointer-events-none"
              style={{
                filter:
                  'drop-shadow(0 10px 14px rgba(59, 28, 22, 0.24)) drop-shadow(0 2px 4px rgba(59, 28, 22, 0.14))',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  if (item.visualKind === 'dual-rhythm-paths') {
    // 03 — Made For Different Days:
    // Two complementary paths — Deep Teal (Calm) & Peach Pink/Dark Rose (Kindness) —
    // moving in distinct rhythms and settling together in quiet balance.
    return (
      <div
        className="w-full h-full flex items-center justify-start"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 216 92"
          fill="none"
          className="w-[196px] sm:w-[210px] h-[84px] sm:h-[90px] overflow-visible"
        >
          {/* Subtle architectural center axis */}
          <line
            x1="4"
            y1="46"
            x2="206"
            y2="46"
            stroke="#073D49"
            strokeOpacity="0.1"
            strokeWidth="1"
            strokeDasharray="2 5"
          />

          {/* Path A — Deep Teal (Calm rhythm) */}
          <path
            d="M8 26 C42 10, 68 52, 106 44 C138 37, 158 40, 198 41"
            stroke="#0B6477"
            strokeWidth="2.35"
            strokeLinecap="round"
            pathLength={100}
            className={`about-detail-stroke about-detail-stroke-a ${strokeStateClass}`}
          />

          {/* Path B — Peach Pink (Gentle warmth rhythm) */}
          <path
            d="M8 68 C46 80, 74 44, 112 52 C142 58, 160 52, 198 51"
            stroke="#E5988E"
            strokeWidth="2.35"
            strokeLinecap="round"
            pathLength={100}
            className={`about-detail-stroke about-detail-stroke-b ${strokeStateClass}`}
          />

          {/* Settled harmony endpoints */}
          <circle
            cx="198"
            cy="41"
            r="4.2"
            fill="#0B6477"
            className={`about-detail-dot ${
              drawn || reducedMotion ? 'about-detail-dot-visible' : ''
            }`}
          />
          <circle
            cx="198"
            cy="51"
            r="4.2"
            fill="#F7B5AD"
            stroke="#632E36"
            strokeWidth="1.25"
            className={`about-detail-dot ${
              drawn || reducedMotion ? 'about-detail-dot-visible' : ''
            }`}
          />
          {/* Origin markers */}
          <circle
            cx="8"
            cy="26"
            r="2.4"
            fill="#0B6477"
            fillOpacity="0.55"
            className={`about-detail-dot ${
              drawn || reducedMotion ? 'about-detail-dot-visible' : ''
            }`}
          />
          <circle
            cx="8"
            cy="68"
            r="2.4"
            fill="#632E36"
            fillOpacity="0.45"
            className={`about-detail-dot ${
              drawn || reducedMotion ? 'about-detail-dot-visible' : ''
            }`}
          />
        </svg>
      </div>
    );
  }

  // 04 — Thoughtful Transparency:
  // Minimal packaging / ingredient specification label frame drawn with crisp editorial strokes.
  return (
    <div
      className="w-full h-full flex items-center justify-start"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 216 92"
        fill="none"
        className="w-[196px] sm:w-[210px] h-[84px] sm:h-[90px] overflow-visible"
      >
        {/* Translucent outer label border */}
        <rect
          x="6"
          y="12"
          width="174"
          height="68"
          rx="13"
          fill="#FFFEFA"
          fillOpacity="0.62"
          stroke="#0B6477"
          strokeOpacity="0.48"
          strokeWidth="1.5"
          pathLength={100}
          className={`about-detail-stroke about-detail-stroke-a ${strokeStateClass}`}
        />
        {/* Label header hairline */}
        <line
          x1="20"
          y1="30"
          x2="112"
          y2="30"
          stroke="#0B6477"
          strokeWidth="2"
          strokeLinecap="round"
          pathLength={100}
          className={`about-detail-stroke about-detail-stroke-b ${strokeStateClass}`}
        />
        {/* Specification detail rows */}
        <line
          x1="20"
          y1="44"
          x2="96"
          y2="44"
          stroke="#073D49"
          strokeOpacity="0.4"
          strokeWidth="1.4"
          strokeLinecap="round"
          pathLength={100}
          className={`about-detail-stroke about-detail-stroke-b ${strokeStateClass}`}
        />
        <line
          x1="20"
          y1="54"
          x2="116"
          y2="54"
          stroke="#073D49"
          strokeOpacity="0.28"
          strokeWidth="1.4"
          strokeLinecap="round"
          pathLength={100}
          className={`about-detail-stroke about-detail-stroke-c ${strokeStateClass}`}
        />
        <line
          x1="20"
          y1="64"
          x2="78"
          y2="64"
          stroke="#DF8C83"
          strokeWidth="1.8"
          strokeLinecap="round"
          pathLength={100}
          className={`about-detail-stroke about-detail-stroke-c ${strokeStateClass}`}
        />
        {/* Clean circular brand-clarity seal ring */}
        <circle
          cx="150"
          cy="46"
          r="16.5"
          stroke="#0B6477"
          strokeWidth="1.6"
          pathLength={100}
          className={`about-detail-stroke about-detail-stroke-b ${strokeStateClass}`}
        />
        <circle
          cx="150"
          cy="46"
          r="9.5"
          stroke="#F7B5AD"
          strokeWidth="1.6"
          pathLength={100}
          className={`about-detail-stroke about-detail-stroke-c ${strokeStateClass}`}
        />
        <circle
          cx="150"
          cy="46"
          r="2.8"
          fill="#0B6477"
          className={`about-detail-dot ${
            drawn || reducedMotion ? 'about-detail-dot-visible' : ''
          }`}
        />
      </svg>
    </div>
  );
}

const SURFACE_THEME: Record<
  ThoughtfulDetailItem['surfaceTone'],
  {
    cardClass: string;
    numberColor: string;
    ruleTrackColor: string;
    ruleAccentColor: string;
    titleColor: string;
    bodyColor: string;
  }
> = {
  'soft-teal': {
    cardClass: 'about-detail-surface-soft-teal',
    numberColor: ABOUT_LETTER_PALETTE.deepTeal,
    ruleTrackColor: 'rgba(11, 100, 119, 0.15)',
    ruleAccentColor: ABOUT_LETTER_PALETTE.deepTeal,
    titleColor: ABOUT_LETTER_PALETTE.deepestTeal,
    bodyColor: '#24454D',
  },
  'soft-peach': {
    cardClass: 'about-detail-surface-soft-peach',
    numberColor: ABOUT_LETTER_PALETTE.darkRose,
    ruleTrackColor: 'rgba(99, 46, 54, 0.16)',
    ruleAccentColor: ABOUT_LETTER_PALETTE.darkRose,
    titleColor: '#481F26',
    bodyColor: '#563137',
  },
  'dual-ivory': {
    cardClass: 'about-detail-surface-dual-ivory',
    numberColor: ABOUT_LETTER_PALETTE.deepTeal,
    ruleTrackColor: 'rgba(7, 61, 73, 0.13)',
    ruleAccentColor: ABOUT_LETTER_PALETTE.peachPink,
    titleColor: ABOUT_LETTER_PALETTE.deepestTeal,
    bodyColor: '#364E54',
  },
  'mist-teal': {
    cardClass: 'about-detail-surface-mist-teal',
    numberColor: ABOUT_LETTER_PALETTE.deepTeal,
    ruleTrackColor: 'rgba(11, 100, 119, 0.16)',
    ruleAccentColor: ABOUT_LETTER_PALETTE.deepTeal,
    titleColor: ABOUT_LETTER_PALETTE.deepestTeal,
    bodyColor: '#264750',
  },
};

/**
 * EXPERIENCE 02 — FOUR THOUGHTFUL DETAILS ("THE LITTLE DETAILS")
 *
 * Premium editorial bento composition restoring the four exact original
 * HappiMe brand philosophy points with distinct visual craft, restrained
 * GPU-composited motion, and the functional Product Information destination.
 */
export function AboutThoughtfulDetails({
  content,
  visible,
  isHindi = false,
  reducedMotion = false,
  onOpenProductInfo,
}: AboutThoughtfulDetailsProps) {
  const isRevealed = visible || reducedMotion;

  return (
    <div
      data-testid="about-thoughtful-details"
      className="space-y-9 sm:space-y-11 lg:space-y-12"
    >
      {/* Editorial Subsection Header — Compact, Warm & Balanced */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-8 lg:items-end"
        style={{
          opacity: isRevealed ? 1 : 0,
          transform: isRevealed
            ? 'translate3d(0, 0, 0)'
            : 'translate3d(0, 10px, 0)',
          transition: reducedMotion
            ? 'none'
            : `opacity 420ms ${EASE_OUT_EXPO}, transform 440ms ${EASE_OUT_EXPO}`,
        }}
      >
        <div className="lg:col-span-8 space-y-3 sm:space-y-3.5">
          {/* Clean Unboxed Eyebrow — Zero Pills */}
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="block w-7 h-[1.5px] shrink-0"
              style={{ backgroundColor: ABOUT_LETTER_PALETTE.deepTeal }}
            />
            <p
              data-testid="about-details-eyebrow"
              className="text-[11px] sm:text-[12px] font-extrabold tracking-[0.18em] uppercase"
              style={{ color: ABOUT_LETTER_PALETTE.deepTeal }}
            >
              <BrandText text={content.eyebrow} />
            </p>
          </div>

          {/* Two-Line Editorial Headline */}
          <h3
            data-testid="about-details-heading"
            className={`font-display font-extrabold tracking-[-0.036em] ${
              isHindi
                ? 'text-[clamp(1.85rem,7.2vw,2.55rem)] sm:text-[clamp(2.25rem,4.4vw,2.95rem)] lg:text-[clamp(2.55rem,3.1vw,3.25rem)] leading-[1.12]'
                : 'text-[clamp(1.9rem,7.8vw,2.55rem)] sm:text-[clamp(2.35rem,4.6vw,3.05rem)] lg:text-[clamp(2.7rem,3.3vw,3.45rem)] leading-[1.03]'
            }`}
          >
            <span
              className="block"
              style={{ color: ABOUT_LETTER_PALETTE.deepestTeal }}
            >
              {content.headlineLines[0]}
            </span>
            <span
              className="block"
              style={{ color: ABOUT_LETTER_PALETTE.deepTeal }}
            >
              {content.headlineLines[1]}
            </span>
          </h3>
        </div>

        {/* Supporting Line — balanced rhythm without single-word orphans */}
        <p
          data-testid="about-details-supporting"
          className="lg:col-span-4 lg:text-right lg:pb-1 text-[15px] sm:text-[16px] leading-[1.58] font-medium max-w-[30ch] lg:ml-auto [text-wrap:balance]"
          style={{ color: ABOUT_LETTER_PALETTE.inkMuted }}
        >
          {content.supportingCopy}
        </p>
      </div>

      {/* 4-Surface Editorial Bento Grid:
          Mobile (<600px): 1 clean column
          Tablet & Laptop (600px..1279px): 2 × 2 editorial bento
          Wide Desktop (>=1280px): 4 equal-importance editorial surfaces in one row */}
      <div
        data-testid="about-details-grid"
        className="grid grid-cols-1 min-[600px]:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 items-stretch"
      >
        {content.details.map((detail, index) => {
          const theme = SURFACE_THEME[detail.surfaceTone];
          const delayMs = reducedMotion ? 0 : 70 + index * 75;
          const isInteractiveLinkCard = Boolean(detail.actionLabel);

          return (
            <article
              key={detail.id}
              data-testid={`about-detail-card-${detail.number}`}
              data-detail-id={detail.id}
              className={`about-detail-card ${theme.cardClass} group relative flex flex-col justify-between rounded-[22px] sm:rounded-[24px] p-6 sm:p-7 xl:p-6 2xl:p-7 border cursor-default`}
              style={{
                opacity: isRevealed ? 1 : 0,
                transform: isRevealed
                  ? 'translate3d(0, 0, 0)'
                  : 'translate3d(0, 12px, 0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 440ms ${EASE_OUT_EXPO} ${delayMs}ms, transform 480ms ${EASE_OUT_EXPO} ${delayMs}ms, background-color 220ms ease, border-color 220ms ease`,
              }}
            >
              <div>
                {/* Top Editorial Folio Row: Number + Subtle Extending Accent Rule */}
                <div className="flex items-center gap-3.5">
                  <span
                    className="font-display text-[13px] font-extrabold tracking-[0.16em] tabular-nums shrink-0"
                    style={{ color: theme.numberColor }}
                  >
                    {detail.number}
                  </span>
                  <div
                    aria-hidden="true"
                    className="relative h-[1.5px] flex-1 overflow-hidden rounded-full"
                    style={{ backgroundColor: theme.ruleTrackColor }}
                  >
                    <span
                      className="about-detail-rule-bar block h-full w-full origin-left rounded-full"
                      style={{ backgroundColor: theme.ruleAccentColor }}
                    />
                  </div>
                </div>

                {/* Bespoke Editorial Illustration Stage */}
                <div className="h-[92px] sm:h-[98px] my-5 sm:my-6 flex items-center">
                  <DetailEditorialVisual
                    item={detail}
                    drawn={isRevealed}
                    reducedMotion={reducedMotion}
                  />
                </div>

                {/* Aligned Editorial Title + Complete Original Supporting Description */}
                <div
                  className="space-y-2.5 sm:space-y-3"
                  style={{
                    opacity: isRevealed ? 1 : 0,
                    transform: isRevealed
                      ? 'translate3d(0, 0, 0)'
                      : 'translate3d(0, 6px, 0)',
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 320ms ${EASE_OUT_EXPO} ${delayMs + 110}ms, transform 340ms ${EASE_OUT_EXPO} ${delayMs + 110}ms`,
                  }}
                >
                  <h4
                    className={`font-display font-extrabold tracking-[-0.024em] [text-wrap:balance] ${
                      isHindi
                        ? 'text-[19px] sm:text-[20px] leading-[1.3]'
                        : 'text-[19.5px] sm:text-[21px] xl:text-[19.5px] 2xl:text-[21px] leading-[1.2]'
                    }`}
                    style={{ color: theme.titleColor }}
                  >
                    {detail.title}
                  </h4>

                  <p
                    className={`text-[14.5px] sm:text-[15px] leading-[1.64] font-normal ${
                      isHindi ? 'leading-[1.72]' : ''
                    }`}
                    style={{ color: theme.bodyColor }}
                  >
                    <BrandText text={detail.description} />
                  </p>
                </div>
              </div>

              {/* Point 04 Functional Product Information Link */}
              {isInteractiveLinkCard && detail.actionLabel && (
                <div
                  className="mt-6 pt-4 border-t"
                  style={{ borderColor: 'rgba(11, 100, 119, 0.14)' }}
                >
                  <button
                    type="button"
                    onClick={onOpenProductInfo}
                    data-testid="about-view-product-info-btn"
                    className="about-detail-info-link inline-flex items-center gap-2 min-h-[40px] py-1 text-[13.5px] font-extrabold tracking-[0.01em] cursor-pointer transition-colors duration-200 focus-visible:rounded-md"
                    style={{ color: ABOUT_LETTER_PALETTE.deepTeal }}
                  >
                    <span className="relative pb-0.5">
                      <span>{detail.actionLabel}</span>
                      <span
                        aria-hidden="true"
                        className="about-detail-info-underline block h-[1.5px] w-full origin-left rounded-full mt-0.5"
                        style={{ backgroundColor: ABOUT_LETTER_PALETTE.deepTeal }}
                      />
                    </span>
                    <ArrowRight
                      className="about-detail-info-arrow w-4 h-4 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

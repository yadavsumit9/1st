import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import type { FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import {
  ABOUT_LETTER_PALETTE,
  getAboutLetterContent,
} from '../utils/aboutLetter';
import { AboutLetterStationery } from './AboutLetterStationery';
import { AboutThoughtfulDetails } from './AboutThoughtfulDetails';
import { BrandText } from './BrandText';

interface ProductBenefitsProps {
  activeFlavour: FlavourId;
  snapshots?: Record<FlavourId, string> | null;
  reducedMotion?: boolean;
  onSelectFlavour?: (id: FlavourId) => void;
  onDiscoverBites?: () => void;
  onOpenProductInfo?: () => void;
}

const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';

function useOneShotReveal(
  ref: React.RefObject<HTMLElement | null>,
  reducedMotion: boolean,
  threshold = 0.01,
): boolean {
  const [revealed, setRevealed] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setRevealed(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    let done = false;
    const reveal = () => {
      if (done) return;
      done = true;
      setRevealed(true);
    };

    const checkRect = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      if (rect.top < vh * 1.05 && rect.bottom > -40) {
        reveal();
      }
    };

    checkRect();
    if (done) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          reveal();
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '80px 0px 80px 0px' },
    );

    observer.observe(el);
    window.addEventListener('scroll', checkRect, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', checkRect);
    };
  }, [ref, reducedMotion, threshold]);

  return revealed;
}

/**
 * ABOUT HappiMe — A LITTLE LETTER TO YOU
 *
 * Original three-chapter editorial storytelling experience:
 *   01 — A Letter to You (Editorial Cover + Interactive Warm Ivory Stationery)
 *   02 — The Moments We Make Room For (Three Interactive Editorial Strips)
 *   03 — A Little Reminder (Deep Teal Typographic Signature + Hand-Drawn SVG Underline + CTA)
 *
 * Preserves `#craftsmanship` & `data-stage-scene="craft"` so existing global
 * navigation links, scroll choreography, and surrounding sections stay intact.
 */
export function ProductBenefits({
  reducedMotion = false,
  onDiscoverBites,
  onOpenProductInfo,
}: ProductBenefitsProps) {
  const { language } = useHappiMeLocale();
  const isHindi = language === 'hi';
  const content = getAboutLetterContent(language);

  const coverRef = useRef<HTMLDivElement>(null);
  const momentsRef = useRef<HTMLDivElement>(null);
  const reminderRef = useRef<HTMLDivElement>(null);

  const coverVisible = useOneShotReveal(coverRef, reducedMotion, 0.08);
  const momentsVisible = useOneShotReveal(momentsRef, reducedMotion, 0.08);
  const reminderVisible = useOneShotReveal(reminderRef, reducedMotion, 0.12);

  const handleGoToCollection = () => {
    if (onDiscoverBites) {
      onDiscoverBites();
      return;
    }
    document.getElementById('collection')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const handleScrollToLetter = () => {
    document.getElementById('about-personal-letter')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
  };

  return (
    <section
      id="craftsmanship"
      data-stage-scene="craft"
      data-testid="about-happime-letter-section"
      aria-labelledby="about-letter-cover-heading"
      className="relative z-10 scroll-mt-[56px] sm:scroll-mt-[62px] overflow-x-clip"
      style={{
        backgroundColor: ABOUT_LETTER_PALETTE.paperCanvas,
        color: ABOUT_LETTER_PALETTE.darkTeal,
      }}
    >
      {/* ====================================================================
          EXPERIENCE 01 — A LETTER TO YOU (Warm Ivory Editorial Cover + Letter)
         ==================================================================== */}
      <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 pt-16 sm:pt-22 lg:pt-28 pb-16 sm:pb-24 lg:pb-28">
        <div
          ref={coverRef}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-12 lg:gap-12 xl:gap-16 items-start"
        >
          {/* Left Editorial Cover Composition */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-6 sm:space-y-8">
            {/* Editorial Metadata Line (Clean Unboxed Typography — Zero Pills) */}
            <div
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pb-4 border-b"
              style={{
                borderColor: ABOUT_LETTER_PALETTE.hairline,
                opacity: coverVisible || reducedMotion ? 1 : 0,
                transform:
                  coverVisible || reducedMotion
                    ? 'translate3d(0, 0, 0)'
                    : 'translate3d(0, 10px, 0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 460ms ${EASE_OUT_EXPO}, transform 480ms ${EASE_OUT_EXPO}`,
              }}
            >
              <p
                data-testid="about-eyebrow"
                className="text-[11px] sm:text-[12px] font-extrabold tracking-[0.18em] uppercase"
                style={{ color: ABOUT_LETTER_PALETTE.deepTeal }}
              >
                <BrandText text={content.experience01.eyebrow} />
              </p>
              <span
                className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.18em] uppercase tabular-nums"
                style={{ color: ABOUT_LETTER_PALETTE.inkMuted }}
              >
                {content.experience01.noteTag}
              </span>
            </div>

            {/* Oversized Editorial Cover Headline (36–52px Mobile / 64–98px Desktop) */}
            <h2
              id="about-letter-cover-heading"
              className={`font-display font-extrabold tracking-[-0.04em] ${
                isHindi
                  ? 'text-[clamp(2.25rem,9vw,3.15rem)] sm:text-[clamp(3rem,6vw,4.2rem)] lg:text-[clamp(3.6rem,4.4vw,4.9rem)] leading-[1.08]'
                  : 'text-[clamp(2.45rem,10.2vw,3.25rem)] sm:text-[clamp(3.4rem,7vw,4.6rem)] lg:text-[clamp(4rem,5.2vw,6.15rem)] leading-[0.94]'
              }`}
            >
              {content.experience01.headlineLines.map((line, index) => {
                const isTealLine = index >= 2;
                const isFinalLine = index === 3;
                const delayMs = reducedMotion ? 0 : 75 + index * 85;

                return (
                  <span
                    key={index}
                    className="block overflow-hidden pb-[0.07em]"
                  >
                    <span
                      className="inline-block relative"
                      style={{
                        color: isTealLine
                          ? ABOUT_LETTER_PALETTE.deepTeal
                          : ABOUT_LETTER_PALETTE.deepestTeal,
                        opacity: coverVisible || reducedMotion ? 1 : 0,
                        transform:
                          coverVisible || reducedMotion
                            ? 'translate3d(0, 0, 0)'
                            : 'translate3d(0, 102%, 0)',
                        transition: reducedMotion
                          ? 'none'
                          : `opacity 540ms ${EASE_OUT_EXPO} ${delayMs}ms, transform 620ms ${EASE_OUT_EXPO} ${delayMs}ms`,
                      }}
                    >
                      {line}

                      {/* Restrained Animated Peach Pink Underline Beneath Final Phrase */}
                      {isFinalLine && (
                        <span
                          aria-hidden="true"
                          data-testid="about-headline-underline"
                          className="block h-[4px] sm:h-[5px] w-full mt-1.5 sm:mt-2 rounded-full origin-left"
                          style={{
                            backgroundColor: ABOUT_LETTER_PALETTE.peachPink,
                            transform:
                              coverVisible || reducedMotion
                                ? 'scaleX(1)'
                                : 'scaleX(0)',
                            transition: reducedMotion
                              ? 'none'
                              : `transform 580ms ${EASE_OUT_EXPO} 440ms`,
                          }}
                        />
                      )}
                    </span>
                  </span>
                );
              })}
            </h2>

            {/* Concise Supporting Editorial Line + Functional Jump to Letter */}
            <div
              className="space-y-5 pt-1 max-w-[44ch]"
              style={{
                opacity: coverVisible || reducedMotion ? 1 : 0,
                transform:
                  coverVisible || reducedMotion
                    ? 'translate3d(0, 0, 0)'
                    : 'translate3d(0, 14px, 0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 560ms ${EASE_OUT_EXPO} 380ms, transform 580ms ${EASE_OUT_EXPO} 380ms`,
              }}
            >
              <p
                data-testid="about-supporting-line"
                className="text-[16px] sm:text-[18px] lg:text-[19px] leading-[1.58] font-medium"
                style={{ color: ABOUT_LETTER_PALETTE.inkMuted }}
              >
                {content.experience01.supportingLine}
              </p>

              <button
                type="button"
                onClick={handleScrollToLetter}
                data-testid="about-read-letter-btn"
                className="lg:hidden group inline-flex items-center gap-2 min-h-[44px] text-[12px] font-extrabold tracking-[0.14em] uppercase border-b pb-1 transition-colors duration-200 cursor-pointer"
                style={{
                  color: ABOUT_LETTER_PALETTE.deepTeal,
                  borderColor: 'rgba(11, 100, 119, 0.38)',
                }}
              >
                <span>{content.experience01.readLetterCue}</span>
                <ArrowDown
                  className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Right Interactive Stationery Letter */}
          <div className="lg:col-span-6 lg:pt-3">
            <AboutLetterStationery
              content={content.experience01}
              isHindi={isHindi}
              reducedMotion={reducedMotion}
            />
          </div>
        </div>
      </div>

      {/* ====================================================================
          EXPERIENCE 02 — FOUR THOUGHTFUL DETAILS (Editorial Bento Composition)
         ==================================================================== */}
      <div
        ref={momentsRef}
        className="border-t"
        style={{ borderColor: ABOUT_LETTER_PALETTE.hairline }}
      >
        <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 py-16 sm:py-22 lg:py-26">
          <AboutThoughtfulDetails
            content={content.experience02}
            visible={momentsVisible}
            isHindi={isHindi}
            reducedMotion={reducedMotion}
            onOpenProductInfo={onOpenProductInfo}
          />
        </div>
      </div>

      {/* ====================================================================
          EXPERIENCE 03 — A LITTLE REMINDER (Deep Teal Typographic Signature)
         ==================================================================== */}
      <div
        ref={reminderRef}
        data-testid="about-reminder-experience"
        className="relative overflow-hidden"
        style={{
          backgroundColor: ABOUT_LETTER_PALETTE.deepTeal,
          color: '#FFFFFF',
        }}
      >
        <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 py-20 sm:py-26 lg:py-32">
          <div className="space-y-8 sm:space-y-10 lg:space-y-11">
            {/* Editorial Label + Oversized Statement Constrained to Optimal Editorial Measure */}
            <div className="max-w-[980px] space-y-6 sm:space-y-8">
              <div
                className="flex flex-wrap items-center gap-x-4 gap-y-1"
                style={{
                  opacity: reminderVisible || reducedMotion ? 1 : 0,
                  transform:
                    reminderVisible || reducedMotion
                      ? 'translate3d(0, 0, 0)'
                      : 'translate3d(0, 10px, 0)',
                  transition: reducedMotion
                    ? 'none'
                    : `opacity 480ms ${EASE_OUT_EXPO}, transform 500ms ${EASE_OUT_EXPO}`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="block w-8 h-[2px]"
                  style={{ backgroundColor: ABOUT_LETTER_PALETTE.peachPink }}
                />
                <p
                  data-testid="about-reminder-eyebrow"
                  className="text-[11px] sm:text-[12px] font-extrabold tracking-[0.18em] uppercase text-[#F7F5EF]/90"
                >
                  <BrandText text={content.experience03.eyebrow} />
                </p>
              </div>

              {/* Oversized Directional-Masked Main Statement */}
              <div className="space-y-4 sm:space-y-5">
                <h3
                  data-testid="about-reminder-heading"
                  className={`font-display font-extrabold tracking-[-0.038em] text-[#FFFFFF] ${
                    isHindi
                      ? 'text-[clamp(2.15rem,8.4vw,3.1rem)] sm:text-[clamp(2.85rem,5.5vw,4.1rem)] lg:text-[clamp(3.4rem,4.5vw,4.9rem)] leading-[1.1]'
                      : 'text-[clamp(2.3rem,9.2vw,3.2rem)] sm:text-[clamp(3.2rem,6.4vw,4.6rem)] lg:text-[clamp(3.85rem,5.2vw,5.75rem)] leading-[0.98]'
                  }`}
                >
                  {content.experience03.mainStatementLines.map((line, index) => {
                    const delayMs = reducedMotion ? 0 : 70 + index * 100;
                    return (
                      <span
                        key={index}
                        className="block overflow-hidden pb-[0.07em]"
                      >
                        <span
                          className="block"
                          style={{
                            opacity: reminderVisible || reducedMotion ? 1 : 0,
                            transform:
                              reminderVisible || reducedMotion
                                ? 'translate3d(0, 0, 0)'
                                : 'translate3d(0, 102%, 0)',
                            transition: reducedMotion
                              ? 'none'
                              : `opacity 560ms ${EASE_OUT_EXPO} ${delayMs}ms, transform 640ms ${EASE_OUT_EXPO} ${delayMs}ms`,
                          }}
                        >
                          {line}
                        </span>
                      </span>
                    );
                  })}
                </h3>

                {/* Secondary Peach Pink Statement + Hand-Drawn SVG Underline Beneath "room for you" */}
                <p
                  data-testid="about-reminder-secondary"
                  className="font-display font-bold text-[clamp(1.5rem,6vw,2.1rem)] sm:text-[clamp(1.9rem,3.6vw,2.65rem)] leading-[1.2] tracking-[-0.02em]"
                  style={{
                    color: ABOUT_LETTER_PALETTE.peachPink,
                    opacity: reminderVisible || reducedMotion ? 1 : 0,
                    transform:
                      reminderVisible || reducedMotion
                        ? 'translate3d(0, 0, 0)'
                        : 'translate3d(0, 12px, 0)',
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 540ms ${EASE_OUT_EXPO} 200ms, transform 560ms ${EASE_OUT_EXPO} 200ms`,
                  }}
                >
                  <span>{content.experience03.secondaryPrefix}</span>
                  <span className="relative inline-block pb-1.5">
                    <span>{content.experience03.secondaryUnderlined}</span>
                    {/* Hand-Drawn Style SVG Underline Animating Left-to-Right */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 280 18"
                      fill="none"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute left-0 right-0 -bottom-0.5 w-full h-[11px] sm:h-[14px] overflow-visible"
                    >
                      <path
                        d="M3 12.5C62 5.2 184 3.4 277 9.8"
                        stroke={ABOUT_LETTER_PALETTE.peachPink}
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        className={`about-reminder-underline ${
                          reminderVisible || reducedMotion
                            ? 'about-reminder-underline-drawn'
                            : ''
                        }`}
                      />
                    </svg>
                  </span>
                  <span>{content.experience03.secondaryPunctuation}</span>
                </p>
              </div>
            </div>

            {/* Supporting Copy + Brand Signature + Single Prominent Capsule CTA (Full Container Grid Alignment) */}
            <div
              className="pt-6 sm:pt-7 border-t border-white/18 flex flex-col md:flex-row md:items-end justify-between gap-7 sm:gap-8"
              style={{
                opacity: reminderVisible || reducedMotion ? 1 : 0,
                transform:
                  reminderVisible || reducedMotion
                    ? 'translate3d(0, 0, 0)'
                    : 'translate3d(0, 14px, 0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 560ms ${EASE_OUT_EXPO} 300ms, transform 580ms ${EASE_OUT_EXPO} 300ms`,
              }}
            >
              <div className="space-y-3 max-w-[48ch]">
                <p className="text-[16px] sm:text-[17.5px] leading-[1.64] text-[#F7F5EF]/92">
                  {content.experience03.supportingCopy}
                </p>
                <p
                  data-testid="about-brand-signature"
                  className="text-[12px] sm:text-[12.5px] font-extrabold tracking-[0.16em] uppercase"
                  style={{ color: ABOUT_LETTER_PALETTE.peachPink }}
                >
                  {content.experience03.brandSignature}
                </p>
              </div>

              {/* Prominent Capsule CTA (HappiMe Rounded Button System -> Primary Product Boutique) */}
              <button
                type="button"
                onClick={handleGoToCollection}
                data-testid="about-find-moment-cta"
                className="about-cta-btn self-start md:self-auto inline-flex items-center justify-between gap-4 min-h-[54px] pl-6 pr-2.5 py-2 rounded-full text-[12.5px] sm:text-[13px] font-extrabold tracking-[0.09em] uppercase whitespace-nowrap shrink-0 transition-[transform,background-color] duration-200 active:scale-[0.98] cursor-pointer shadow-[0_18px_36px_-16px_rgba(5,45,54,0.48)]"
                style={{
                  backgroundColor: ABOUT_LETTER_PALETTE.letterSurface,
                  color: ABOUT_LETTER_PALETTE.deepestTeal,
                }}
              >
                <span>{content.experience03.ctaLabel}</span>
                <span
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: ABOUT_LETTER_PALETTE.peachPink,
                    color: ABOUT_LETTER_PALETTE.deepestTeal,
                  }}
                >
                  <ArrowRight className="about-cta-arrow w-4 h-4" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BRAND_ASSETS, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import {
  ABOUT_DIFFERENCE_ASSETS,
  computeMacroParallaxTransform,
  computeViewportProgress,
} from '../utils/aboutDifference';
import { BrandText } from './BrandText';

interface ProductBenefitsProps {
  activeFlavour: FlavourId;
  snapshots?: Record<FlavourId, string> | null;
  reducedMotion?: boolean;
  onSelectFlavour?: (id: FlavourId) => void;
  onDiscoverBites?: () => void;
}

const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';

function useOneShotReveal(
  ref: React.RefObject<HTMLElement | null>,
  reducedMotion: boolean,
  threshold = 0.12,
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

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -6% 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, reducedMotion, threshold]);

  return revealed;
}

export function ProductBenefits({
  reducedMotion = false,
  onDiscoverBites,
}: ProductBenefitsProps) {
  const { language, locale } = useHappiMeLocale();
  const copy = locale.brandStory;

  const mastheadRef = useRef<HTMLDivElement>(null);
  const everydayRef = useRef<HTMLDivElement>(null);
  const everydayFrameRef = useRef<HTMLDivElement>(null);
  const everydayParallaxRef = useRef<HTMLDivElement>(null);
  const pillarsRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef<HTMLDivElement>(null);

  const [everydayFailed, setEverydayFailed] = useState(false);

  const mastheadVisible = useOneShotReveal(mastheadRef, reducedMotion, 0.12);
  const everydayVisible = useOneShotReveal(everydayRef, reducedMotion, 0.12);
  const pillarsVisible = useOneShotReveal(pillarsRef, reducedMotion, 0.12);
  const closingVisible = useOneShotReveal(closingRef, reducedMotion, 0.15);

  // Subtle GPU-compositor-only scroll-linked parallax for the 03 / Little Everyday Moments frame
  useEffect(() => {
    const frameEl = everydayFrameRef.current;
    const parallaxEl = everydayParallaxRef.current;
    if (!frameEl || !parallaxEl) return;

    if (reducedMotion) {
      parallaxEl.style.transform = 'translate3d(0, 0px, 0) scale(1)';
      return;
    }

    let rafId: number | null = null;

    const updateParallax = () => {
      rafId = null;
      const rect = frameEl.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const isMobile = window.innerWidth < 768;
      const progress = computeViewportProgress(rect.top, rect.height, vh);
      const { cssTransform } = computeMacroParallaxTransform({
        viewportProgress: progress,
        isMobile,
        reducedMotion: false,
      });
      parallaxEl.style.transform = cssTransform;
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [reducedMotion]);

  const handleGoToCollection = () => {
    if (onDiscoverBites) {
      onDiscoverBites();
      return;
    }
    document.getElementById('collection')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      id="craftsmanship"
      data-stage-scene="craft"
      data-testid="happime-difference-section"
      aria-labelledby="happime-difference-heading"
      className="relative z-10 scroll-mt-[56px] sm:scroll-mt-[62px] bg-[#FCFBF9] text-[#073D49] py-16 sm:py-22 lg:py-24 xl:py-28 overflow-x-clip"
    >
      <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 space-y-12 sm:space-y-16 lg:space-y-20">
        {/* ================================================================
            ZONE A — BRAND MANIFESTO (Signature Animation 01)
           ================================================================ */}
        <header
          ref={mastheadRef}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-end pb-9 sm:pb-11 lg:pb-12 border-b border-[#E2E8F0]"
        >
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            {/* Clean Unboxed Eyebrow with Restrained Dual-Brand Hairline Accent */}
            <div
              className="flex items-center gap-3"
              style={{
                opacity: mastheadVisible ? 1 : 0,
                transform: mastheadVisible ? 'translate3d(0,0,0)' : 'translate3d(0,10px,0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 560ms ${EASE_OUT_EXPO}, transform 560ms ${EASE_OUT_EXPO}`,
              }}
            >
              <span className="inline-flex items-center shrink-0" aria-hidden="true">
                <span className="block w-4 h-[2px] bg-[#0B6477]" />
                <span className="block w-4 h-[2px] bg-[#F7B5AD]" />
              </span>
              <p className="text-[11px] sm:text-[12px] font-bold tracking-[0.14em] uppercase text-[#0B6477]">
                <BrandText text={`${copy.eyebrowPrefix} · ${copy.sectionName}`} />
              </p>
            </div>

            {/* Oversized Editorial Headline (64–92px Desktop / 36–48px Mobile; tuned for 2-line EN & HI silhouette) */}
            <h2
              id="happime-difference-heading"
              className={`font-display font-extrabold tracking-[-0.04em] text-[#073D49] [text-wrap:balance] ${
                language === 'hi'
                  ? 'text-[clamp(2.1rem,8.4vw,2.85rem)] sm:text-[clamp(2.7rem,5.8vw,3.65rem)] lg:text-[clamp(3.1rem,4.05vw,4.45rem)] leading-[1.08]'
                  : 'text-[clamp(2.3rem,9.6vw,3.15rem)] sm:text-[clamp(3rem,6.5vw,4.1rem)] lg:text-[clamp(4rem,5.2vw,5.65rem)] leading-[0.95]'
              }`}
            >
              <span className="block overflow-hidden pb-[0.06em]">
                <span
                  className="block"
                  style={{
                    opacity: mastheadVisible ? 1 : 0,
                    transform: mastheadVisible ? 'translate3d(0,0,0)' : 'translate3d(0,28%,0)',
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 680ms ${EASE_OUT_EXPO} 70ms, transform 680ms ${EASE_OUT_EXPO} 70ms`,
                  }}
                >
                  {copy.headlineLines[0]}
                </span>
              </span>
              <span className="block overflow-hidden pb-[0.08em]">
                <span
                  className="block text-[#0B6477]"
                  style={{
                    opacity: mastheadVisible ? 1 : 0,
                    transform: mastheadVisible ? 'translate3d(0,0,0)' : 'translate3d(0,28%,0)',
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 720ms ${EASE_OUT_EXPO} 160ms, transform 720ms ${EASE_OUT_EXPO} 160ms`,
                  }}
                >
                  {copy.headlineLines[1]}
                </span>
              </span>
            </h2>
          </div>

          <div
            className="lg:col-span-5 space-y-3 sm:space-y-3.5 lg:pb-2"
            style={{
              opacity: mastheadVisible ? 1 : 0,
              transform: mastheadVisible ? 'translate3d(0,0,0)' : 'translate3d(0,14px,0)',
              transition: reducedMotion
                ? 'none'
                : `opacity 700ms ${EASE_OUT_EXPO} 230ms, transform 700ms ${EASE_OUT_EXPO} 230ms`,
            }}
          >
            <p className="font-display font-bold text-[17px] sm:text-[19px] lg:text-[20px] leading-[1.3] tracking-[-0.015em] text-[#073D49]">
              {copy.supportingHeadline}
            </p>
            <div className="space-y-2.5 max-w-[46ch]">
              {copy.storyParagraphs.slice(0, 2).map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-[15px] sm:text-[16px] lg:text-[16px] leading-[1.64] text-[#475569]"
                >
                  <BrandText text={paragraph} />
                </p>
              ))}
            </div>
          </div>
        </header>

        {/* ================================================================
            ZONE B — LITTLE EVERYDAY MOMENTS + CONFIRMED FORMULATION SUMMARY
           ================================================================ */}
        <div className="space-y-8 sm:space-y-10 lg:space-y-12">
          <div
            ref={everydayRef}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-center"
          >
            <figure
              data-testid="difference-everyday-moment"
              className="lg:col-span-7 flex flex-col gap-3 group"
              style={{
                opacity: everydayVisible ? 1 : 0,
                transform: everydayVisible ? 'translate3d(0,0,0)' : 'translate3d(0,16px,0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 740ms ${EASE_OUT_EXPO}, transform 760ms ${EASE_OUT_EXPO}`,
              }}
            >
              <div
                ref={everydayFrameRef}
                data-testid="everyday-moment-frame"
                className="relative overflow-hidden bg-[#ECE6DE] aspect-[3/2]"
                style={{
                  clipPath:
                    reducedMotion || everydayVisible
                      ? 'inset(0% 0% 0% 0%)'
                      : 'inset(7% 0% 0% 0%)',
                  transition: reducedMotion
                    ? 'none'
                    : `clip-path 920ms ${EASE_OUT_EXPO}`,
                }}
              >
                {!everydayFailed ? (
                  <div
                    ref={everydayParallaxRef}
                    data-testid="everyday-moment-parallax"
                    className="w-full h-full will-change-transform"
                  >
                    <img
                      src={ABOUT_DIFFERENCE_ASSETS.everydayMoment}
                      alt={BRAND_ASSETS.everydayAlt}
                      loading="lazy"
                      decoding="async"
                      width={1200}
                      height={800}
                      referrerPolicy="no-referrer"
                      onError={() => setEverydayFailed(true)}
                      className="w-full h-full object-cover object-center [@media(hover:hover)]:transition-transform [@media(hover:hover)]:duration-700 [@media(hover:hover)]:ease-out [@media(hover:hover)]:group-hover:scale-[1.025]"
                      style={{
                        transform:
                          reducedMotion || everydayVisible
                            ? undefined
                            : 'scale(1.06)',
                        transition: reducedMotion
                          ? 'none'
                          : `transform 1050ms ${EASE_OUT_EXPO}`,
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-full h-full flex items-end p-6 bg-gradient-to-br from-[#EAE3D9] to-[#D6CBBF] text-[#073D49]">
                    <p className="font-display font-bold text-lg">{copy.captionThree}</p>
                  </div>
                )}
              </div>

              <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pt-0.5 text-[12px] text-[#475569]">
                <span className="font-bold tracking-[0.11em] uppercase text-[#073D49]">
                  {copy.captionThree}
                </span>
                <span className="text-[11.5px] text-[#64748B]">{copy.captionThreeSub}</span>
              </figcaption>
            </figure>

            {/* Restrained High-Whitespace Editorial Composition Breakdown (No Boxes, No Pills) */}
            <div
              className="lg:col-span-5 space-y-6 lg:pl-2"
              style={{
                opacity: everydayVisible ? 1 : 0,
                transform: everydayVisible ? 'translate3d(0,0,0)' : 'translate3d(0,16px,0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 740ms ${EASE_OUT_EXPO} 120ms, transform 760ms ${EASE_OUT_EXPO} 120ms`,
              }}
            >
              <div className="space-y-2.5">
                <h3 className="font-display font-extrabold text-[22px] sm:text-[26px] lg:text-[28px] leading-[1.12] tracking-[-0.025em] text-[#073D49] [text-wrap:balance]">
                  {copy.everydayHeading}
                </h3>
                <div className="space-y-2 max-w-[44ch]">
                  {copy.storyParagraphs.slice(2).map((paragraph, idx) => (
                    <p
                      key={idx}
                      className="text-[15px] sm:text-[15.5px] leading-[1.64] text-[#475569]"
                    >
                      <BrandText text={paragraph} />
                    </p>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                <div className="py-4 space-y-1">
                  <p className="text-[11.5px] font-bold tracking-[0.12em] uppercase text-[#0B6477]">
                    {copy.calmCompositionLabel}
                  </p>
                  <p className="text-[14px] sm:text-[14.5px] leading-[1.55] font-medium text-[#073D49]">
                    {copy.calmCompositionList}
                  </p>
                </div>
                <div className="py-4 space-y-1">
                  <p className="text-[11.5px] font-bold tracking-[0.12em] uppercase text-[#632E36]">
                    {copy.periodCompositionLabel}
                  </p>
                  <p className="text-[14px] sm:text-[14.5px] leading-[1.55] font-medium text-[#073D49]">
                    {copy.periodCompositionList}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================
            ZONE C — THE FOUR HAPPIME DIFFERENCES (Signature Animation 05)
           ================================================================ */}
        <div
          ref={pillarsRef}
          data-testid="difference-four-points"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-7 gap-y-8 sm:gap-y-10 pt-4 sm:pt-6"
        >
          {copy.pillars.map((pillar, index) => {
            const isTransparencyPoint = pillar.number === '04';
            const accentColor = index % 2 === 0 ? '#0B6477' : '#632E36';
            const delayMs = reducedMotion ? 0 : index * 85;

            return (
              <article
                key={pillar.number}
                data-testid={`difference-point-${pillar.number}`}
                className="flex flex-col justify-between space-y-3"
              >
                <div className="space-y-3.5">
                  {/* Thin Editorial Rule Reveal (compositor-only scaleX) */}
                  <div className="relative h-[1px] w-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 origin-left"
                      style={{
                        backgroundColor: accentColor,
                        transform: pillarsVisible ? 'scaleX(1)' : 'scaleX(0)',
                        transition: reducedMotion
                          ? 'none'
                          : `transform 640ms ${EASE_OUT_EXPO} ${delayMs}ms`,
                      }}
                    />
                  </div>

                  <div
                    className="space-y-2.5 pt-1"
                    style={{
                      opacity: pillarsVisible ? 1 : 0,
                      transform: pillarsVisible ? 'translate3d(0,0,0)' : 'translate3d(0,12px,0)',
                      transition: reducedMotion
                        ? 'none'
                        : `opacity 600ms ${EASE_OUT_EXPO} ${delayMs + 60}ms, transform 620ms ${EASE_OUT_EXPO} ${delayMs + 60}ms`,
                    }}
                  >
                    <p
                      className="text-[12px] font-extrabold tracking-[0.14em] uppercase tabular-nums"
                      style={{ color: accentColor }}
                    >
                      {pillar.number}
                    </p>
                    <h3 className="font-display font-extrabold text-[20px] sm:text-[21px] lg:text-[22px] leading-[1.16] tracking-[-0.02em] text-[#073D49] [text-wrap:balance]">
                      {pillar.title}
                    </h3>
                    <p className="text-[14.5px] sm:text-[15px] leading-[1.62] text-[#475569]">
                      <BrandText text={pillar.detail} />
                    </p>
                  </div>
                </div>

                {isTransparencyPoint && (
                  <div
                    className="pt-1"
                    style={{
                      opacity: pillarsVisible ? 1 : 0,
                      transition: reducedMotion
                        ? 'none'
                        : `opacity 600ms ${EASE_OUT_EXPO} ${delayMs + 140}ms`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={handleGoToCollection}
                      data-testid="difference-view-product-info"
                      className="group/link inline-flex items-center gap-1.5 min-h-[40px] text-[12.5px] font-bold tracking-[0.06em] uppercase text-[#073D49] border-b border-[#073D49]/35 pb-0.5 hover:border-[#0B6477] hover:text-[#0B6477] transition-colors cursor-pointer"
                    >
                      <span>{copy.viewProductInfoCta}</span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 [@media(hover:hover)]:transition-transform [@media(hover:hover)]:duration-200 [@media(hover:hover)]:group-hover/link:translate-x-0.5 [@media(hover:hover)]:group-hover/link:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* ================================================================
            ZONE D — BRAND CLOSING MOMENT (Signature Animation 06)
           ================================================================ */}
        <div
          ref={closingRef}
          data-testid="difference-closing-moment"
          className="pt-10 sm:pt-12 lg:pt-14 border-t border-[#E2E8F0] flex flex-col md:flex-row md:items-end justify-between gap-6 sm:gap-8"
          style={{
            opacity: closingVisible ? 1 : 0,
            transform: closingVisible ? 'translate3d(0,0,0)' : 'translate3d(0,14px,0)',
            transition: reducedMotion
              ? 'none'
              : `opacity 700ms ${EASE_OUT_EXPO}, transform 720ms ${EASE_OUT_EXPO}`,
          }}
        >
          <div className="space-y-3">
            <span className="inline-flex items-center" aria-hidden="true">
              <span className="block w-8 h-[3px] bg-[#0B6477]" />
              <span className="block w-8 h-[3px] bg-[#F7B5AD]" />
            </span>
            <p
              data-testid="difference-closing-statement"
              className="text-[15px] sm:text-[16.5px] font-semibold leading-[1.5] text-[#475569] max-w-[44ch]"
            >
              {copy.closingStatement}
            </p>
            <p className="font-display font-extrabold text-[clamp(1.9rem,7.2vw,2.65rem)] sm:text-[clamp(2.3rem,4.2vw,3.35rem)] leading-[0.98] tracking-[-0.035em] text-[#073D49]">
              <span className="block sm:inline">{copy.closingLineOne} </span>
              <span className="block sm:inline text-[#0B6477]">{copy.closingLineTwo}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoToCollection}
            data-testid="difference-discover-cta"
            className="group/cta inline-flex items-center justify-center gap-2.5 self-start md:self-auto min-h-[48px] px-7 py-3 bg-[#073D49] text-[#FFFFFF] text-[12.5px] font-bold tracking-[0.11em] uppercase whitespace-nowrap shrink-0 hover:bg-[#0B6477] transition-colors duration-200 cursor-pointer"
          >
            <span>
              <BrandText text={copy.closingCta} />
            </span>
            <ArrowUpRight
              className="w-4 h-4 [@media(hover:hover)]:transition-transform [@media(hover:hover)]:duration-200 [@media(hover:hover)]:group-hover/cta:translate-x-0.5 [@media(hover:hover)]:group-hover/cta:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </section>
  );
}

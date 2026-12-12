import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { FLAVOURS, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { getStoryEditorialContent } from '../utils/storyEditorial';
import { buildMarqueeGroupItems } from '../utils/marqueeGeometry';
import { BrandText } from './BrandText';
import { BottleFallbackSvg } from './BottleFallbackSvg';

interface ProductStoryProps {
  activeFlavour: FlavourId;
  reducedMotion?: boolean;
  webglAvailable?: boolean;
  modelsReady?: boolean;
  snapshots?: Record<FlavourId, string> | null;
}

export function ProductStory({
  activeFlavour,
  reducedMotion = false,
  webglAvailable = true,
  modelsReady = true,
  snapshots = null,
}: ProductStoryProps) {
  const { language, locale } = useHappiMeLocale();
  const product = FLAVOURS[activeFlavour];
  const theme = product.theme;
  const content = getStoryEditorialContent(activeFlavour, language);
  const isCalm = activeFlavour === 'bergamot';
  const ribbonItems = locale.brand.marqueeItems;
  const ribbonGroupItems = useMemo(
    () => buildMarqueeGroupItems(ribbonItems, 2),
    [ribbonItems],
  );

  const sectionRef = useRef<HTMLElement>(null);
  const [entered, setEntered] = useState(reducedMotion);

  // Synchronized masked vertical transition when switching CALM <-> PERIOD
  const [wordmarkTransition, setWordmarkTransition] = useState<{
    seq: number;
    outgoing: FlavourId;
    entering: FlavourId;
  } | null>(null);
  const prevFlavourRef = useRef<FlavourId>(activeFlavour);
  const seqRef = useRef(0);

  useEffect(() => {
    if (reducedMotion) {
      setEntered(true);
      return;
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    const previous = prevFlavourRef.current;
    if (previous === activeFlavour) return;
    prevFlavourRef.current = activeFlavour;

    if (reducedMotion) {
      setWordmarkTransition(null);
      return;
    }

    seqRef.current += 1;
    const currentSeq = seqRef.current;
    setWordmarkTransition({
      seq: currentSeq,
      outgoing: previous,
      entering: activeFlavour,
    });

    const timer = window.setTimeout(() => {
      if (seqRef.current === currentSeq) {
        setWordmarkTransition(null);
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [activeFlavour, reducedMotion]);

  const revealStyle = (delayMs: number) =>
    reducedMotion
      ? undefined
      : {
          opacity: entered ? 1 : 0,
          transform: entered ? 'translate3d(0, 0, 0)' : 'translate3d(0, 16px, 0)',
          transitionProperty: 'opacity, transform',
          transitionDuration: '580ms',
          transitionDelay: `${delayMs}ms`,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        };

  const ctaClasses = isCalm
    ? 'bg-[#0B6477] hover:bg-[#073D49] text-[#FFFFFF]'
    : 'bg-[#632E36] hover:bg-[#482128] text-[#FFFFFF]';

  const outgoingContent = wordmarkTransition
    ? getStoryEditorialContent(wordmarkTransition.outgoing, language)
    : null;

  return (
    <>
      {/* Layer 03 (z-10): Seam-Centered Diagonal Marquee Bridge strictly BEHIND Layer 04 (z-20) Travelling 3D Products */}
      <div
        aria-hidden="true"
        data-testid="story-marquee-anchor"
        className="happime-marquee-anchor"
      >
        <div className="happime-marquee-clip">
          <div
            data-testid="story-marquee-ribbon"
            className="happime-marquee-ribbon chromatic-transition"
            style={{
              backgroundColor: theme.ribbonBg,
              color: theme.ribbonFg,
            }}
          >
            <div className="flagship-ribbon-track">
              {[0, 1].map((groupIndex) => (
                <div
                  key={groupIndex}
                  data-testid={
                    groupIndex === 0
                      ? 'story-marquee-group-a'
                      : 'story-marquee-group-b'
                  }
                  className="flagship-ribbon-group"
                  aria-hidden={groupIndex === 1 ? 'true' : undefined}
                >
                  {ribbonGroupItems.map((phrase, index) => (
                    <span
                      key={`${groupIndex}-${index}`}
                      className="flagship-ribbon-item"
                    >
                      <span>
                        <BrandText text={phrase} />
                      </span>
                      <span
                        className="flagship-ribbon-diamond chromatic-transition"
                        style={{
                          backgroundColor:
                            index % 2 === 0
                              ? theme.ribbonAccent
                              : theme.ribbonSecondaryAccent,
                        }}
                      />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="relative overflow-x-clip bg-[#FFFFFF]">
        <section
          ref={sectionRef}
          id="story"
          data-stage-scene="story"
          className="relative scroll-mt-[56px] sm:scroll-mt-[62px] bg-[#FFFFFF] pt-16 pb-12 sm:pt-20 sm:pb-16 lg:min-h-[clamp(620px,calc(100svh-62px),920px)] lg:flex lg:items-center lg:pt-24 lg:pb-14 xl:pt-28 xl:pb-16"
        >
        <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,45fr)_minmax(0,55fr)] lg:grid-rows-[auto_auto] gap-y-6 sm:gap-y-8 lg:gap-y-0 lg:gap-x-10 xl:gap-x-14 items-center">
            {/* Layer 05 (z-30): Editorial Eyebrow & Signature Three-Line Headline */}
            <div
              className="relative z-[15] lg:z-30 lg:col-start-1 lg:row-start-1 lg:self-end lg:pb-5 space-y-3 sm:space-y-4 lg:space-y-3"
              style={revealStyle(60)}
            >
            <p
              data-testid="story-eyebrow"
              className="text-[11px] sm:text-[13px] lg:text-[12px] font-semibold tracking-[0.16em] uppercase transition-colors duration-500"
              style={{ color: content.colors.eyebrow }}
            >
              <BrandText text={content.eyebrow} />
            </p>

            <h2
              data-testid="story-headline"
              className="font-display font-extrabold text-[clamp(2rem,9.2vw,2.85rem)] lg:text-[clamp(2.45rem,min(3.35vw,5.4vh),3.75rem)] leading-[1.03] tracking-[-0.038em]"
            >
              <span
                className="block lg:whitespace-nowrap transition-colors duration-500"
                style={{ color: content.colors.headlinePrimary }}
              >
                {content.headlineLines[0]}
              </span>
              <span
                className="block lg:whitespace-nowrap transition-colors duration-500"
                style={{ color: content.colors.headlineAccent }}
              >
                {content.headlineLines[1]}
              </span>
            </h2>
          </div>

            {/* Layer 02/03 (z-10): Right-Side Coloured Panel BEHIND Layer 04 (z-20) Travelling 3D Product */}
            <div
              className="relative z-10 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-center w-full"
              style={revealStyle(0)}
            >
            <div className="relative w-full pb-7 sm:pb-10 lg:pb-9 xl:pb-11">
              {/* Solid Royal-Blue or Signature-Pink Presentation Panel */}
              <div
                data-story-product-slot
                data-testid="story-panel"
                className="relative w-full h-[clamp(260px,38svh,345px)] sm:h-[400px] lg:h-[clamp(370px,54svh,520px)] rounded-[2px] overflow-hidden select-none transition-[background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  backgroundColor: content.colors.panelBg,
                  containerType: 'inline-size',
                }}
              >
                {/* Minimal Upper-Right Two-Line Product Identifier */}
                <div
                  data-testid="story-panel-identifier"
                  className="absolute top-4 right-4 sm:top-7 sm:right-8 lg:top-5 lg:right-6 z-10 text-right pointer-events-none"
                >
                  <span
                    className="block text-[10px] sm:text-[12px] lg:text-[11px] xl:text-[12px] font-semibold tracking-[0.14em] uppercase leading-[1.45] transition-colors duration-500"
                    style={{ color: content.colors.panelIdLine1 }}
                  >
                    {content.panelIdLine1}
                  </span>
                  <span
                    className="block text-[10px] sm:text-[12px] lg:text-[11px] xl:text-[12px] font-bold tracking-[0.14em] uppercase leading-[1.45] transition-colors duration-500"
                    style={{ color: content.colors.panelIdLine2 }}
                  >
                    {content.panelIdLine2}
                  </span>
                </div>

                {/* Oversized Solid-White Background Typography Behind Foreground Product */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center px-3 sm:px-5 pointer-events-none select-none z-0"
                >
                  <div className="relative w-full overflow-hidden py-[0.06em] flex items-center justify-center">
                    {wordmarkTransition && outgoingContent && !reducedMotion ? (
                      <>
                        <span
                          key={`story-wm-out-${wordmarkTransition.seq}`}
                          className="absolute inset-x-0 top-[0.06em] text-center font-display font-extrabold uppercase text-[#FFFFFF] leading-[0.86] tracking-[-0.04em] whitespace-nowrap hero-wordmark-exit"
                          style={{
                            fontSize: outgoingContent.panelWordmarkFontSize,
                          }}
                        >
                          {outgoingContent.panelWordmark}
                        </span>
                        <span
                          key={`story-wm-in-${wordmarkTransition.seq}`}
                          data-testid="story-panel-wordmark"
                          className="relative block text-center font-display font-extrabold uppercase text-[#FFFFFF] leading-[0.86] tracking-[-0.04em] whitespace-nowrap hero-wordmark-enter"
                          style={{ fontSize: content.panelWordmarkFontSize }}
                        >
                          {content.panelWordmark}
                        </span>
                      </>
                    ) : (
                      <span
                        data-testid="story-panel-wordmark"
                        className="relative block text-center font-display font-extrabold uppercase text-[#FFFFFF] leading-[0.86] tracking-[-0.04em] whitespace-nowrap"
                        style={{ fontSize: content.panelWordmarkFontSize }}
                      >
                        {content.panelWordmark}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Instant / WebGL-Unavailable Fallback Product Overlapping Lower Panel Edge */}
              {(!webglAvailable || !modelsReady) && (
                <div className="absolute inset-x-0 top-6 bottom-2 flex items-end justify-center pointer-events-none z-10">
                  <div className="h-[310px] w-[140px] sm:h-[400px] sm:w-[175px] lg:h-[510px] lg:w-[220px]">
                    {snapshots ? (
                      <img
                        src={snapshots[activeFlavour]}
                        alt={`${product.name} preview`}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <BottleFallbackSvg flavourId={activeFlavour} />
                    )}
                  </div>
                </div>
              )}

              {/* Subtle Grounded Contact Shadow Below Overlapping Product */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-2.5 sm:bottom-3.5 w-[36%] max-w-[220px] h-[18px] sm:h-[22px] rounded-full blur-[13px] transition-colors duration-500"
                style={{ backgroundColor: content.colors.floorShadow }}
              />
            </div>
          </div>

            {/* Layer 05 (z-30): Supporting Description, Rounded Pill CTA & Minimal 3-Column Strip */}
            <div className="relative z-[15] lg:z-30 lg:col-start-1 lg:row-start-2 lg:self-start space-y-5 sm:space-y-7 lg:space-y-5 xl:space-y-6">
            <div className="space-y-3" style={revealStyle(140)}>
              <p
                data-testid="story-description"
                className="text-[14.5px] min-[375px]:text-[15px] sm:text-[16px] lg:text-[15px] xl:text-[16px] leading-[1.56] sm:leading-[1.58] font-normal max-w-[44ch] transition-colors duration-500"
                style={{ color: content.colors.description }}
              >
                {content.description}
              </p>
              <p
                data-testid="story-closing-line"
                className="font-display font-bold text-[15px] sm:text-[16.5px] lg:text-[15.5px] xl:text-[16.5px] leading-[1.36] tracking-[-0.015em] max-w-[40ch] transition-colors duration-500"
                style={{ color: content.colors.headlinePrimary }}
              >
                {content.closingLine}
              </p>
            </div>

            <div style={revealStyle(210)}>
              <a
                href="#collection"
                data-testid="story-discover-cta"
                className={`group inline-flex items-center justify-center gap-3 w-full sm:w-auto min-h-[50px] sm:min-h-[52px] lg:min-h-[48px] xl:min-h-[52px] px-7 sm:px-10 lg:px-7 xl:px-8 rounded-full text-[12.5px] sm:text-[13px] lg:text-[12.5px] font-semibold tracking-[0.12em] uppercase transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1px] active:scale-[0.985] ${ctaClasses}`}
              >
                <span>{content.ctaLabel}</span>
                <ArrowRight
                  className="w-4 h-4 lg:w-3.5 lg:h-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            </div>

            {/* Minimal Three-Column Information Strip with Subtle Horizontal & Vertical Dividers */}
            <div
              data-testid="story-info-strip"
              className="pt-5 sm:pt-6 lg:pt-5 border-t transition-colors duration-500"
              style={{
                borderColor: content.colors.divider,
                ...revealStyle(280),
              }}
            >
              <div className="grid grid-cols-3">
                {content.infoStrip.map((col, idx) => (
                  <div
                    key={`${activeFlavour}-${idx}`}
                    className={`transition-colors duration-500 ${
                      idx === 0
                        ? 'pr-2 min-[375px]:pr-3 sm:pr-5 lg:pr-4'
                        : idx === 1
                          ? 'px-2 min-[375px]:px-3 sm:px-5 lg:px-4 border-l'
                          : 'pl-2 min-[375px]:pl-3 sm:pl-5 lg:pl-4 border-l'
                    }`}
                    style={
                      idx > 0
                        ? { borderColor: content.colors.divider }
                        : undefined
                    }
                  >
                    <p
                      className="text-[10.5px] min-[360px]:text-[11.5px] sm:text-[13px] lg:text-[12px] xl:text-[13px] font-bold uppercase leading-[1.28] tracking-[0.04em] transition-colors duration-500"
                      style={{ color: content.colors.stripInk }}
                    >
                      <span className="block">{col.line1}</span>
                      <span className="block">{col.line2}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>
      </div>
    </>
  );
}

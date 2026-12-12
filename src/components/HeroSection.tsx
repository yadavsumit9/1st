import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  type TouchEvent,
} from 'react';
import { ArrowDownRight, Check } from 'lucide-react';
import {
  FLAVOURS,
  getOtherFlavourId,
  type FlavourId,
} from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { formatUnitPrice } from '../utils/pricing';
import {
  HERO_WORDMARK_CONFIG,
  computeHeroArrowPlacement,
  isHorizontalSwipeGesture,
  type HeroArrowPlacement,
} from '../utils/heroInteraction';
import { FlavourSwitcher } from './FlavourSwitcher';
import { BottleFallbackSvg } from './BottleFallbackSvg';

interface HeroSectionProps {
  activeFlavour: FlavourId;
  reducedMotion: boolean;
  webglAvailable: boolean;
  modelsReady?: boolean;
  snapshots: Record<FlavourId, string> | null;
  onSelectFlavour: (id: FlavourId) => void;
  onQuickAdd: (id: FlavourId) => void;
  onBuyNow?: (id: FlavourId) => void;
  onHeroCtaVisibilityChange?: (visible: boolean) => void;
}

interface WordmarkDisplayProps {
  flavourId: FlavourId;
  className?: string;
  testId?: string;
  desktopSpanRef?: RefObject<HTMLSpanElement | null>;
  mobileSpanRef?: RefObject<HTMLSpanElement | null>;
}

function HeroWordmarkGraphic({
  flavourId,
  className = '',
  testId,
  desktopSpanRef,
  mobileSpanRef,
}: WordmarkDisplayProps) {
  const cfg = HERO_WORDMARK_CONFIG[flavourId];

  return (
    <div
      data-testid={testId}
      className={`w-full flex flex-col items-center justify-center text-center ${className}`}
    >
      {/* Desktop & Tablet: single-line monumental solid-white campaign typography */}
      <span
        ref={desktopSpanRef}
        data-testid={testId ? `${testId}-desktop` : undefined}
        className="hidden sm:block font-display font-extrabold uppercase text-[#FFFFFF] leading-[0.88] tracking-[-0.04em] whitespace-nowrap"
        style={{ fontSize: cfg.desktopFontSize }}
      >
        {cfg.fullText}
      </span>

      {/* Narrow Mobile: crisp single-word solid-white backdrop behind twin 3D jars */}
      <span
        ref={mobileSpanRef}
        data-testid={testId ? `${testId}-mobile` : undefined}
        className="sm:hidden block font-display font-extrabold uppercase text-[#FFFFFF] opacity-[0.88] leading-[0.86] tracking-[-0.04em] whitespace-nowrap"
        style={{ fontSize: cfg.mobileFontSize }}
      >
        {cfg.mobileLines[0]}
      </span>
    </div>
  );
}

/**
 * Refined directional SVG arrow icon (uniform 20×20 viewBox, crisp 1.5px stroke).
 */
function DirectionalArrowSvg({ direction }: { direction: 'prev' | 'next' }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="hero-nav-arrow-icon w-[18px] h-[18px] lg:w-[20px] lg:h-[20px] shrink-0"
      aria-hidden="true"
    >
      {direction === 'prev' ? (
        <>
          <line x1="15.5" y1="10" x2="4.5" y2="10" />
          <polyline points="9.25 5.25 4.5 10 9.25 14.75" />
        </>
      ) : (
        <>
          <line x1="4.5" y1="10" x2="15.5" y2="10" />
          <polyline points="10.75 5.25 15.5 10 10.75 14.75" />
        </>
      )}
    </svg>
  );
}

interface HeroSideArrowsProps {
  placement: HeroArrowPlacement | null;
  isCalm: boolean;
  showDiscovery: boolean;
  reducedMotion: boolean;
  prevAriaLabel: string;
  nextAriaLabel: string;
  variant: 'desktop' | 'compact';
  onSwitch: () => void;
}

/**
 * Minimalist circular previous/next navigation arrows dynamically anchored
 * beside the measured oversized hero wordmark typography.
 */
function HeroSideArrows({
  placement,
  isCalm,
  showDiscovery,
  reducedMotion,
  prevAriaLabel,
  nextAriaLabel,
  variant,
  onSwitch,
}: HeroSideArrowsProps) {
  if (!placement) return null;

  const isDesktop = variant === 'desktop';
  const arrowVars = {
    '--hero-arrow-ink': isCalm ? '#FFFFFF' : '#632E36',
    '--hero-arrow-border': isCalm
      ? 'rgba(255, 255, 255, 0.50)'
      : 'rgba(99, 46, 54, 0.46)',
    '--hero-arrow-border-hover': isCalm
      ? 'rgba(255, 255, 255, 0.92)'
      : 'rgba(99, 46, 54, 0.88)',
    '--hero-arrow-bg-hover': isCalm
      ? 'rgba(255, 255, 255, 0.11)'
      : 'rgba(99, 46, 54, 0.08)',
  } as CSSProperties;

  const positionTransition = reducedMotion
    ? 'none'
    : 'left 420ms cubic-bezier(0.22, 1, 0.36, 1), top 320ms cubic-bezier(0.22, 1, 0.36, 1)';

  return (
    <div
      data-testid={isDesktop ? 'hero-wordmark-arrows' : 'hero-wordmark-arrows-mobile'}
      data-docked={placement.dockedToEdges ? 'true' : 'false'}
      data-discovery-active={showDiscovery ? 'true' : 'false'}
      className={
        isDesktop
          ? 'hidden lg:block absolute inset-0 pointer-events-none z-[25]'
          : 'lg:hidden absolute inset-0 pointer-events-none z-[25]'
      }
      style={arrowVars}
    >
      {/* Left / Previous Circular Arrow */}
      <div
        className="absolute pointer-events-auto"
        style={{
          left: `${placement.leftX}px`,
          top: `${placement.centerY}px`,
          width: `${placement.buttonSize}px`,
          height: `${placement.buttonSize}px`,
          transform: 'translateY(-50%)',
          transition: positionTransition,
        }}
      >
        <button
          type="button"
          onClick={onSwitch}
          aria-label={prevAriaLabel}
          data-testid={isDesktop ? 'hero-arrow-prev' : 'hero-arrow-prev-mobile'}
          className={`hero-nav-arrow hero-nav-arrow-prev w-full h-full rounded-full border-[1.5px] inline-flex items-center justify-center cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-3 ${
            showDiscovery && !reducedMotion ? 'hero-arrow-discover-left' : ''
          }`}
        >
          <DirectionalArrowSvg direction="prev" />
        </button>
      </div>

      {/* Right / Next Circular Arrow */}
      <div
        className="absolute pointer-events-auto"
        style={{
          left: `${placement.rightX}px`,
          top: `${placement.centerY}px`,
          width: `${placement.buttonSize}px`,
          height: `${placement.buttonSize}px`,
          transform: 'translateY(-50%)',
          transition: positionTransition,
        }}
      >
        <button
          type="button"
          onClick={onSwitch}
          aria-label={nextAriaLabel}
          data-testid={isDesktop ? 'flavour-next-btn' : 'hero-arrow-next-mobile'}
          className={`hero-nav-arrow hero-nav-arrow-next w-full h-full rounded-full border-[1.5px] inline-flex items-center justify-center cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-3 ${
            showDiscovery && !reducedMotion ? 'hero-arrow-discover-right' : ''
          }`}
        >
          <DirectionalArrowSvg direction="next" />
        </button>
      </div>
    </div>
  );
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, a, input, select, textarea, label, [role="button"], [role="link"], header, nav',
    ),
  );
}

export function HeroSection({
  activeFlavour,
  reducedMotion,
  webglAvailable,
  modelsReady = true,
  snapshots,
  onSelectFlavour,
  onQuickAdd,
  onBuyNow,
  onHeroCtaVisibilityChange,
}: HeroSectionProps) {
  const { language, locale } = useHappiMeLocale();
  const product = FLAVOURS[activeFlavour];
  const productCopy = locale.products[activeFlavour];
  const otherId = getOtherFlavourId(activeFlavour);
  const otherProduct = FLAVOURS[otherId];
  const theme = product.theme;
  const isCalm = theme.id === 'calm';
  const showFallbackJars = !webglAvailable || !modelsReady;

  // Rapid-switch-safe solid background circular reveal state
  const [settledBg, setSettledBg] = useState(theme.heroBg);
  const [revealState, setRevealState] = useState<{
    seq: number;
    bg: string;
  } | null>(null);

  // Rapid-switch-safe synchronized masked vertical wordmark transition
  const [wordmarkTransition, setWordmarkTransition] = useState<{
    seq: number;
    outgoing: FlavourId;
    entering: FlavourId;
  } | null>(null);

  // Stop the subtle discovery animation permanently once the visitor interacts with either product
  const [hasInteracted, setHasInteracted] = useState(false);

  // Dynamically measured arrow positions flanking the actual rendered wordmark text
  const [desktopArrowPlacement, setDesktopArrowPlacement] =
    useState<HeroArrowPlacement | null>(null);
  const [mobileArrowPlacement, setMobileArrowPlacement] =
    useState<HeroArrowPlacement | null>(null);

  const [addedFeedback, setAddedFeedback] = useState(false);
  const addedTimerRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragStartRef = useRef<{ id: number; x: number; y: number } | null>(null);

  const prevFlavourRef = useRef<FlavourId>(activeFlavour);
  const seqRef = useRef(0);
  const heroSectionRef = useRef<HTMLElement>(null);
  const desktopWordmarkHostRef = useRef<HTMLDivElement>(null);
  const desktopWordmarkSpanRef = useRef<HTMLSpanElement>(null);
  const mobileStageSlotRef = useRef<HTMLDivElement>(null);
  const mobileWordmarkHostRef = useRef<HTMLDivElement>(null);
  const mobileDesktopSpanRef = useRef<HTMLSpanElement>(null);
  const mobileNarrowSpanRef = useRef<HTMLSpanElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const triggerFlavourSwitch = useCallback(
    (nextId: FlavourId) => {
      setHasInteracted(true);
      onSelectFlavour(nextId);
    },
    [onSelectFlavour],
  );

  const handleToggleOtherFlavour = useCallback(() => {
    triggerFlavourSwitch(otherId);
  }, [otherId, triggerFlavourSwitch]);

  // Measure rendered wordmark text dimensions (offsetWidth/offsetHeight are unaffected by CSS slide transforms)
  const measureArrowPositions = useCallback(() => {
    if (typeof window === 'undefined') return;
    const vw = window.innerWidth;

    const heroEl = heroSectionRef.current;
    const desktopHost = desktopWordmarkHostRef.current;
    const desktopSpan = desktopWordmarkSpanRef.current;
    if (heroEl && desktopHost && desktopSpan && vw >= 1024) {
      const heroRect = heroEl.getBoundingClientRect();
      const hostRect = desktopHost.getBoundingClientRect();
      const textWidth = desktopSpan.offsetWidth;
      if (heroRect.width > 0 && hostRect.height > 0 && textWidth > 0) {
        const textCenterX =
          hostRect.left + hostRect.width * 0.5 - heroRect.left;
        const textCenterY =
          hostRect.top + hostRect.height * 0.5 - heroRect.top;
        const next = computeHeroArrowPlacement({
          containerWidth: heroRect.width,
          containerHeight: heroRect.height,
          textLeft: textCenterX - textWidth * 0.5,
          textRight: textCenterX + textWidth * 0.5,
          textCenterY,
          viewportWidth: vw,
          safeTopPx: 74,
          safeBottomPx: 210,
        });
        setDesktopArrowPlacement((prev) =>
          prev &&
          prev.leftX === next.leftX &&
          prev.rightX === next.rightX &&
          prev.centerY === next.centerY &&
          prev.buttonSize === next.buttonSize &&
          prev.dockedToEdges === next.dockedToEdges
            ? prev
            : next,
        );
      }
    }

    const mobileSlot = mobileStageSlotRef.current;
    const mobileHost = mobileWordmarkHostRef.current;
    const activeMobileSpan =
      mobileDesktopSpanRef.current && mobileDesktopSpanRef.current.offsetWidth > 0
        ? mobileDesktopSpanRef.current
        : mobileNarrowSpanRef.current;
    if (mobileSlot && mobileHost && activeMobileSpan && vw < 1024) {
      const slotRect = mobileSlot.getBoundingClientRect();
      const hostRect = mobileHost.getBoundingClientRect();
      const textWidth = activeMobileSpan.offsetWidth;
      if (slotRect.width > 0 && hostRect.height > 0 && textWidth > 0) {
        const textCenterX =
          hostRect.left + hostRect.width * 0.5 - slotRect.left;
        const textCenterY =
          hostRect.top + hostRect.height * 0.5 - slotRect.top;
        const next = computeHeroArrowPlacement({
          containerWidth: slotRect.width,
          containerHeight: slotRect.height,
          textLeft: textCenterX - textWidth * 0.5,
          textRight: textCenterX + textWidth * 0.5,
          textCenterY,
          viewportWidth: vw,
          safeTopPx: 6,
          safeBottomPx: 6,
        });
        setMobileArrowPlacement((prev) =>
          prev &&
          prev.leftX === next.leftX &&
          prev.rightX === next.rightX &&
          prev.centerY === next.centerY &&
          prev.buttonSize === next.buttonSize &&
          prev.dockedToEdges === next.dockedToEdges
            ? prev
            : next,
        );
      }
    }
  }, []);

  // Recompute arrow positions ONLY when active product text, fonts, or container/viewport dimensions change
  useLayoutEffect(() => {
    measureArrowPositions();
  }, [activeFlavour, wordmarkTransition, measureArrowPositions]);

  useEffect(() => {
    let rafId = 0;
    const scheduleMeasure = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measureArrowPositions();
      });
    };

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(scheduleMeasure)
        : null;
    if (observer) {
      if (heroSectionRef.current) observer.observe(heroSectionRef.current);
      if (mobileStageSlotRef.current) observer.observe(mobileStageSlotRef.current);
    }

    window.addEventListener('resize', scheduleMeasure, { passive: true });
    window.addEventListener('orientationchange', scheduleMeasure, { passive: true });

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) scheduleMeasure();
      });
    }

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('orientationchange', scheduleMeasure);
    };
  }, [measureArrowPositions]);

  // Mobile horizontal swipe (single-touch only so native vertical scroll & 2-finger pinch-zoom remain intact)
  const handleHeroStageTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) {
      swipeStartRef.current = null;
      return;
    }
    if (isInteractiveTarget(e.target)) {
      swipeStartRef.current = null;
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleHeroStageTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || e.touches.length > 0) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (isHorizontalSwipeGesture(dx, dy, 44, 1.4)) {
      triggerFlavourSwitch(otherId);
    }
  };

  const handleHeroStageTouchCancel = () => {
    swipeStartRef.current = null;
  };

  // Desktop horizontal mouse drag across the hero stage (never conflicts with <=10px 3D jar taps or UI buttons)
  const handleHeroPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (isInteractiveTarget(e.target)) {
      dragStartRef.current = null;
      return;
    }
    dragStartRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };

  const handleHeroPointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start || e.pointerId !== start.id || e.pointerType !== 'mouse') return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (isHorizontalSwipeGesture(dx, dy, 56, 1.4)) {
      triggerFlavourSwitch(otherId);
    }
  };

  const handleHeroPointerCancel = () => {
    dragStartRef.current = null;
  };

  const handleHeroBuyClick = () => {
    if (onBuyNow) {
      onBuyNow(activeFlavour);
      return;
    }
    onQuickAdd(activeFlavour);
    setAddedFeedback(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
    }, 1500);
  };

  useEffect(() => {
    const ctaEl = heroCtaRef.current;
    if (!ctaEl || !onHeroCtaVisibilityChange || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          onHeroCtaVisibilityChange(entry.isIntersecting);
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(ctaEl);
    return () => observer.disconnect();
  }, [onHeroCtaVisibilityChange]);

  useEffect(() => {
    const previous = prevFlavourRef.current;
    if (previous === activeFlavour) return;
    prevFlavourRef.current = activeFlavour;
    // Any product switch (including direct 3D secondary jar click or bottom tile) halts discovery pulse
    setHasInteracted(true);
    const nextBg = FLAVOURS[activeFlavour].theme.heroBg;

    if (reducedMotion) {
      setSettledBg(nextBg);
      setRevealState(null);
      setWordmarkTransition(null);
      return;
    }

    seqRef.current += 1;
    const currentSeq = seqRef.current;
    setRevealState({ seq: currentSeq, bg: nextBg });
    setWordmarkTransition({
      seq: currentSeq,
      outgoing: previous,
      entering: activeFlavour,
    });

    const bgSettleTimer = window.setTimeout(() => {
      if (seqRef.current === currentSeq) {
        setSettledBg(nextBg);
        setRevealState(null);
      }
    }, 680);

    const wordmarkSettleTimer = window.setTimeout(() => {
      if (seqRef.current === currentSeq) {
        setWordmarkTransition(null);
      }
    }, 520);

    return () => {
      window.clearTimeout(bgSettleTimer);
      window.clearTimeout(wordmarkSettleTimer);
    };
  }, [activeFlavour, reducedMotion]);

  const primaryCtaClasses = isCalm
    ? 'bg-[#FFFFFF] text-[#073D49] hover:bg-[#E5F3F5]'
    : 'bg-[#632E36] text-[#FFFFFF] hover:bg-[#482128]';

  const renderAnimatedWordmark = (
    testId?: string,
    refs?: {
      desktopSpanRef?: RefObject<HTMLSpanElement | null>;
      mobileSpanRef?: RefObject<HTMLSpanElement | null>;
    },
  ) => (
    <div className="relative w-full overflow-hidden py-[0.06em]">
      {wordmarkTransition && !reducedMotion ? (
        <>
          <div
            key={`wm-out-${wordmarkTransition.seq}`}
            className="absolute inset-x-0 top-[0.06em] hero-wordmark-exit"
          >
            <HeroWordmarkGraphic flavourId={wordmarkTransition.outgoing} />
          </div>
          <div
            key={`wm-in-${wordmarkTransition.seq}`}
            className="relative hero-wordmark-enter"
          >
            <HeroWordmarkGraphic
              flavourId={wordmarkTransition.entering}
              testId={testId}
              desktopSpanRef={refs?.desktopSpanRef}
              mobileSpanRef={refs?.mobileSpanRef}
            />
          </div>
        </>
      ) : (
        <HeroWordmarkGraphic
          flavourId={activeFlavour}
          testId={testId}
          desktopSpanRef={refs?.desktopSpanRef}
          mobileSpanRef={refs?.mobileSpanRef}
        />
      )}
    </div>
  );

  const showDiscovery = !hasInteracted && !reducedMotion;

  return (
    <section
      ref={heroSectionRef}
      id="hero"
      data-stage-scene="hero"
      onPointerDown={handleHeroPointerDown}
      onPointerUp={handleHeroPointerUp}
      onPointerCancel={handleHeroPointerCancel}
      className="relative min-h-[100svh] flex flex-col justify-between pt-[60px] sm:pt-[68px] lg:pt-[68px] pb-[calc(var(--mobile-shell-bottom-height,124px)+22px)] sm:pb-[calc(var(--mobile-shell-bottom-height,124px)+28px)] lg:pb-20 xl:pb-[84px] 2xl:pb-[90px] overflow-hidden transition-[color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
      style={{
        backgroundColor: revealState ? settledBg : theme.heroBg,
        color: theme.heroInk,
      }}
    >
      {/* Temporary Circular Solid-Colour Reveal During Product Switch Only */}
      {revealState && !reducedMotion && (
        <div
          key={`reveal-${revealState.seq}`}
          aria-hidden="true"
          className="chromatic-radial-reveal absolute inset-0 pointer-events-none z-0"
          style={{ backgroundColor: revealState.bg }}
          onAnimationEnd={() => {
            if (seqRef.current === revealState.seq) {
              setSettledBg(revealState.bg);
              setRevealState(null);
            }
          }}
        />
      )}

      {/* Desktop Layer 02: Signature Oversized Solid-White Background Typography Behind 3D Products */}
      <div
        ref={desktopWordmarkHostRef}
        aria-hidden="true"
        className="hidden lg:flex absolute inset-x-0 lg:top-[40%] lg:-translate-y-1/2 items-center justify-center pointer-events-none select-none z-0 px-8"
      >
        {renderAnimatedWordmark('hero-wordmark', {
          desktopSpanRef: desktopWordmarkSpanRef,
        })}
      </div>

      {/* Desktop Relocated Minimalist Circular Product-Switching Arrows Flanking the Wordmark */}
      <HeroSideArrows
        placement={desktopArrowPlacement}
        isCalm={isCalm}
        showDiscovery={showDiscovery}
        reducedMotion={reducedMotion}
        prevAriaLabel={locale.hero.prevProductAria}
        nextAriaLabel={locale.hero.nextProductAria}
        variant="desktop"
        onSwitch={handleToggleOtherFlavour}
      />

      {/* Mobile & Tablet Quiet Editorial Brand Eyebrow + Dedicated Unobstructed 3D Product Stage Window */}
      <div className="lg:hidden relative z-10 w-full flex-1 flex flex-col items-center justify-center pt-1.5 sm:pt-3 pb-1">
        <p
          className="text-[10px] min-[375px]:text-[11px] font-bold tracking-[0.18em] uppercase leading-none mb-1.5 sm:mb-2 opacity-90"
          style={{ color: theme.heroMuted }}
        >
          {productCopy.heroEyebrow}
        </p>

        <div
          ref={mobileStageSlotRef}
          data-mobile-hero-slot
          onTouchStart={handleHeroStageTouchStart}
          onTouchEnd={handleHeroStageTouchEnd}
          onTouchCancel={handleHeroStageTouchCancel}
          className="relative w-full flex-1 min-h-[205px] max-h-[345px] min-[375px]:min-h-[245px] min-[375px]:max-h-[385px] sm:min-h-[340px] sm:max-h-[430px] flex items-center justify-center"
          style={{ touchAction: 'pan-y pinch-zoom' }}
        >
          {/* Mobile & Tablet Solid-White Background Wordmark Anchored Directly Inside the Product Stage */}
          <div
            ref={mobileWordmarkHostRef}
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center px-3 sm:px-6 pointer-events-none select-none z-0"
          >
            {renderAnimatedWordmark('hero-wordmark-mobile-stage', {
              desktopSpanRef: mobileDesktopSpanRef,
              mobileSpanRef: mobileNarrowSpanRef,
            })}
          </div>

          {/* Mobile & Tablet Minimalist Circular Product-Switching Arrows Flanking the Wordmark */}
          <HeroSideArrows
            placement={mobileArrowPlacement}
            isCalm={isCalm}
            showDiscovery={showDiscovery}
            reducedMotion={reducedMotion}
            prevAriaLabel={locale.hero.prevProductAria}
            nextAriaLabel={locale.hero.nextProductAria}
            variant="compact"
            onSwitch={handleToggleOtherFlavour}
          />

          {showFallbackJars && (
            <div className="relative z-10 flex items-center justify-center pointer-events-auto">
              <div className="h-[188px] w-[140px] min-[375px]:h-[215px] min-[375px]:w-[160px] sm:h-[295px] sm:w-[215px]">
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
              <button
                type="button"
                onClick={() => triggerFlavourSwitch(otherId)}
                aria-label={`Select ${otherProduct.name}`}
                className="-ml-4 mt-5 h-[136px] w-[100px] min-[375px]:h-[155px] min-[375px]:w-[114px] sm:h-[215px] sm:w-[158px] cursor-pointer transition-transform duration-300 hover:scale-[1.03]"
              >
                {snapshots ? (
                  <img
                    src={snapshots[otherId]}
                    alt={`${otherProduct.name} preview`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <BottleFallbackSvg flavourId={otherId} />
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Instant / WebGL-Fallback Direct-Clickable Products (Visible Until 3D Models Render) */}
      {showFallbackJars && (
        <div className="hidden lg:flex absolute inset-0 items-center justify-center pointer-events-none z-10">
          <div className="relative flex items-center justify-center pointer-events-auto -translate-y-6">
            <div className="h-[345px] w-[255px]">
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
            <button
              type="button"
              onClick={() => triggerFlavourSwitch(otherId)}
              aria-label={`Select ${otherProduct.name}`}
              className="ml-3 mt-6 h-[248px] w-[184px] cursor-pointer transition-transform duration-300 hover:scale-[1.03]"
            >
              {snapshots ? (
                <img
                  src={snapshots[otherId]}
                  alt={`${otherProduct.name} preview`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <BottleFallbackSvg flavourId={otherId} />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Layer 04: Bottom Split Dock — Lower-Left Product Info + Desktop Buy Now | Lower-Right Selector */}
      <div className="relative z-[15] lg:z-30 happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 mt-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 min-[375px]:gap-4 sm:gap-5 lg:gap-8">
          {/* Lower-Left: Emotion-First Hero Copy, Product Identity & Prominent Buy Now CTA (Desktop) */}
          <div className="max-w-[445px] lg:max-w-[405px] xl:max-w-[435px] space-y-2 lg:space-y-2.5">
            <div
              key={activeFlavour}
              className={`space-y-1.5 lg:space-y-2 ${reducedMotion ? '' : 'hero-copy-enter'}`}
            >
              <div className="space-y-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p
                    className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.14em] uppercase opacity-92"
                    style={{ color: theme.heroMuted }}
                  >
                    <span className="hidden lg:inline">{productCopy.heroEyebrow} · </span>
                    <span>{productCopy.name}</span>
                  </p>
                  <span
                    data-testid="hero-mobile-price"
                    className="lg:hidden font-display font-extrabold text-[1.4rem] sm:text-[1.68rem] leading-none tracking-[-0.025em] tabular-nums shrink-0"
                  >
                    {formatUnitPrice(activeFlavour)}
                  </span>
                </div>

                <h1
                  data-testid="hero-flavour-title"
                  className="font-display font-extrabold text-[clamp(1.52rem,6.1vw,2.25rem)] lg:text-[clamp(1.68rem,min(2.15vw,3.3vh),2.22rem)] leading-[1.06] tracking-[-0.03em]"
                >
                  <span className="block">{productCopy.heroHeadlineLines[0]}</span>
                  <span className="block">{productCopy.heroHeadlineLines[1]}</span>
                </h1>
              </div>

              <p
                className="text-[13px] min-[375px]:text-[13.5px] sm:text-[15px] lg:text-[13.5px] xl:text-[14.5px] leading-[1.48] sm:leading-[1.52] font-medium max-w-[38ch]"
                style={{ color: theme.heroMuted }}
              >
                {productCopy.heroDescription}
              </p>

              <p className="font-display text-[13px] min-[375px]:text-[13.5px] sm:text-[15px] lg:text-[14px] xl:text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] opacity-95">
                {productCopy.heroTagline}
              </p>
            </div>

            <div className="flex flex-row flex-wrap items-center gap-4 sm:gap-5 pt-0.5">
              {/* Desktop Hero Buy Now CTA (Mobile uses the permanent native bottom Instant Shopping Bar — zero duplicate CTAs) */}
              <button
                ref={heroCtaRef}
                type="button"
                onClick={handleHeroBuyClick}
                data-testid="hero-quick-add"
                className={`hidden lg:inline-flex items-center justify-center gap-2 lg:min-h-[44px] xl:min-h-[46px] lg:px-6 lg:text-[12.5px] font-extrabold tracking-[0.08em] uppercase tabular-nums transition-[background-color,transform] duration-200 active:scale-[0.985] cursor-pointer ${primaryCtaClasses}`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{language === 'hi' ? 'बैग में जोड़ा गया' : 'Added to Bag'}</span>
                  </>
                ) : (
                  <span>
                    {locale.hero.buyNowPrefix} — {formatUnitPrice(activeFlavour)}
                  </span>
                )}
              </button>

              <a
                href="#collection"
                data-testid="hero-discover-cta"
                className="inline-flex items-center justify-start gap-1.5 min-h-[44px] lg:min-h-[40px] text-[12px] sm:text-[13px] lg:text-[12px] font-bold tracking-[0.08em] uppercase transition-opacity hover:opacity-75"
                style={{ color: theme.heroInk }}
              >
                <span
                  className="pb-0.5"
                  style={{
                    borderBottom: `1.5px solid ${
                      isCalm
                        ? 'rgba(255, 255, 255, 0.55)'
                        : 'rgba(99, 46, 54, 0.55)'
                    }`,
                  }}
                >
                  {productCopy.heroDiscoverCta}
                </span>
                <ArrowDownRight className="w-4 h-4 lg:w-3.5 lg:h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Lower-Right: Minimalist Product Selector (Counter + Calm/Period Tiles only) */}
          <div className="w-full lg:w-auto">
            <FlavourSwitcher
              activeFlavour={activeFlavour}
              onSelect={triggerFlavourSwitch}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

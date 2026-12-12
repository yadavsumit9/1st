import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { FLAVOURS, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { HAPPIME_FALLBACK_RENDERS } from '../three/happimeAssetLoader';
import {
  FINALE_CHOCOLATE_ACCENTS,
  computeFinaleAnimationState,
  computeFinaleScrollProgress,
} from '../utils/grandFinale';
import { BrandText } from './BrandText';

interface BrandFinaleProps {
  snapshots: Record<FlavourId, string> | null;
  reducedMotion?: boolean;
  onSelectFlavour?: (id: FlavourId) => void;
  onShopNow: () => void;
}

export function BrandFinale({
  snapshots,
  reducedMotion = false,
  onSelectFlavour,
  onShopNow,
}: BrandFinaleProps) {
  const { locale } = useHappiMeLocale();
  const sectionRef = useRef<HTMLElement | null>(null);
  const headlineRef = useRef<HTMLDivElement | null>(null);
  const calmWordRef = useRef<HTMLSpanElement | null>(null);
  const periodWordRef = useRef<HTMLSpanElement | null>(null);
  const calmGlowRef = useRef<HTMLDivElement | null>(null);
  const periodGlowRef = useRef<HTMLDivElement | null>(null);
  const calmJarRef = useRef<HTMLDivElement | null>(null);
  const periodJarRef = useRef<HTMLDivElement | null>(null);
  const calmShadowRef = useRef<HTMLDivElement | null>(null);
  const periodShadowRef = useRef<HTMLDivElement | null>(null);
  const signatureRef = useRef<HTMLDivElement | null>(null);
  const accentRefs = useRef<Record<string, HTMLImageElement | null>>({});

  const calmJarSrc = snapshots?.bergamot || HAPPIME_FALLBACK_RENDERS.bergamot;
  const periodJarSrc = snapshots?.fig || HAPPIME_FALLBACK_RENDERS.fig;

  const calmAccents = FINALE_CHOCOLATE_ACCENTS.filter((a) => a.side === 'calm');
  const periodAccents = FINALE_CHOCOLATE_ACCENTS.filter((a) => a.side === 'period');

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    let rafId = 0;
    let isIntersecting = true;

    const applyAnimationFrame = () => {
      rafId = 0;
      const rect = section.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 768;
      const isNarrowMobile = vw < 520;

      const progress = reducedMotion
        ? 1
        : computeFinaleScrollProgress(rect.top, rect.height, vh);

      const state = computeFinaleAnimationState(progress, {
        isMobile,
        isNarrowMobile,
        reducedMotion,
      });

      if (headlineRef.current) {
        headlineRef.current.style.transform = `translate3d(0, ${state.headlineTranslateY.toFixed(2)}px, 0)`;
        headlineRef.current.style.opacity = state.headlineOpacity.toFixed(3);
      }

      if (calmWordRef.current) {
        calmWordRef.current.style.transform = `translate3d(${state.calmWordOffsetX.toFixed(2)}px, 0, 0) scale(${state.wordScale.toFixed(4)})`;
        calmWordRef.current.style.opacity = state.wordOpacity.toFixed(3);
      }

      if (periodWordRef.current) {
        periodWordRef.current.style.transform = `translate3d(${state.periodWordOffsetX.toFixed(2)}px, 0, 0) scale(${state.wordScale.toFixed(4)})`;
        periodWordRef.current.style.opacity = state.wordOpacity.toFixed(3);
      }

      if (calmGlowRef.current) {
        calmGlowRef.current.style.opacity = state.studioGlowOpacity.toFixed(3);
      }

      if (periodGlowRef.current) {
        periodGlowRef.current.style.opacity = state.studioGlowOpacity.toFixed(3);
      }

      if (calmJarRef.current) {
        const j = state.calmJar;
        calmJarRef.current.style.transform = `translate3d(${j.translateX.toFixed(2)}px, ${j.translateY.toFixed(2)}px, 0) scale(${j.scale.toFixed(4)}) rotate(${j.rotateDeg.toFixed(2)}deg)`;
        calmJarRef.current.style.opacity = j.opacity.toFixed(3);
      }

      if (periodJarRef.current) {
        const j = state.periodJar;
        periodJarRef.current.style.transform = `translate3d(${j.translateX.toFixed(2)}px, ${j.translateY.toFixed(2)}px, 0) scale(${j.scale.toFixed(4)}) rotate(${j.rotateDeg.toFixed(2)}deg)`;
        periodJarRef.current.style.opacity = j.opacity.toFixed(3);
      }

      if (calmShadowRef.current) {
        calmShadowRef.current.style.transform = `scale(${state.calmJar.shadowScale.toFixed(4)}, 1)`;
        calmShadowRef.current.style.opacity = state.calmJar.shadowOpacity.toFixed(3);
      }

      if (periodShadowRef.current) {
        periodShadowRef.current.style.transform = `scale(${state.periodJar.shadowScale.toFixed(4)}, 1)`;
        periodShadowRef.current.style.opacity = state.periodJar.shadowOpacity.toFixed(3);
      }

      for (const pose of state.accents) {
        const el = accentRefs.current[pose.id];
        if (!el) continue;
        el.style.transform = `translate3d(${pose.translateX.toFixed(2)}px, ${pose.translateY.toFixed(2)}px, 0) scale(${pose.scale.toFixed(4)}) rotate(${pose.rotateDeg.toFixed(2)}deg)`;
        el.style.opacity = pose.opacity.toFixed(3);
      }

      if (signatureRef.current) {
        signatureRef.current.style.transform = `translate3d(0, ${state.signatureTranslateY.toFixed(2)}px, 0)`;
        signatureRef.current.style.opacity = state.signatureOpacity.toFixed(3);
      }
    };

    const scheduleFrame = () => {
      if (!isIntersecting || rafId !== 0) return;
      rafId = window.requestAnimationFrame(applyAnimationFrame);
    };

    // Paint initial deterministic pose immediately
    applyAnimationFrame();

    if (reducedMotion) {
      return () => {
        if (rafId !== 0) window.cancelAnimationFrame(rafId);
      };
    }

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isIntersecting = entry.isIntersecting;
              if (isIntersecting) {
                scheduleFrame();
              } else if (rafId !== 0) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
              }
            },
            { rootMargin: '260px 0px 260px 0px' },
          )
        : null;

    observer?.observe(section);
    window.addEventListener('scroll', scheduleFrame, { passive: true });
    window.addEventListener('resize', scheduleFrame, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', scheduleFrame);
      window.removeEventListener('resize', scheduleFrame);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const handleSelectWorld = (flavourId: FlavourId) => {
    onSelectFlavour?.(flavourId);
    onShopNow();
  };

  return (
    <section
      ref={sectionRef}
      id="finale"
      data-stage-scene="finale"
      data-testid="brand-finale-section"
      aria-labelledby="finale-heading"
      className="relative z-10 scroll-mt-[56px] sm:scroll-mt-[62px] overflow-x-clip bg-[#073D49] text-[#FFFFFF]"
    >
      {/* ZONE 1 — Editorial Brand Introduction Canopy */}
      <div className="relative z-10 bg-[#073D49] pt-8 pb-6 sm:pt-10 sm:pb-7 lg:pt-7 lg:pb-5 xl:pt-8 xl:pb-6">
        <div
          ref={headlineRef}
          className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 flex flex-col items-center text-center will-change-transform"
        >
          <p className="text-[10.5px] sm:text-[11.5px] font-bold tracking-[0.22em] uppercase text-[#A4E5EC]">
            <BrandText text={locale.finale.eyebrow} />
          </p>
          <h2
            id="finale-heading"
            className="mt-2 font-display font-extrabold text-[clamp(1.9rem,7.8vw,3.1rem)] lg:text-[clamp(2.25rem,3.3vw,3.35rem)] leading-[0.98] tracking-[-0.04em] text-[#FFFFFF] max-w-[22ch]"
          >
            <span className="block">{locale.finale.headlineLines[0]}</span>
            <span className="block">{locale.finale.headlineLines[1]}</span>
            <span className="block text-[#F7B5AD]">{locale.finale.headlineLines[2]}</span>
          </h2>
          <p className="mt-2.5 text-[13px] sm:text-[14.5px] lg:text-[14.5px] leading-[1.54] text-[#E5F3F5] max-w-[50ch]">
            <BrandText text={locale.finale.description} />
          </p>
        </div>

        {/* Razor-Sharp Dual-World Split Rule (Light Teal + Peach Pink) */}
        <div aria-hidden="true" className="absolute bottom-0 inset-x-0 h-[2px] flex">
          <span className="w-1/2 h-full bg-[#65C4CF]" />
          <span className="w-1/2 h-full bg-[#F7B5AD]" />
        </div>
      </div>

      {/* ZONE 2 — Monumental Full-Width Split-Colour Dual-Product Campaign World (Connected Vertical Worlds on Phones < 520px, Side-by-Side Split on >= 520px & Desktop) */}
      <div
        data-testid="finale-split-stage"
        className="relative grid grid-cols-1 min-[520px]:grid-cols-2 w-full overflow-hidden"
      >
        {/* Crisp Vertical Split Hairline Behind Stage (Visible in 2-Column Split Mode) */}
        <div
          aria-hidden="true"
          className="hidden min-[520px]:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] bg-[#FFFFFF]/20 z-[2] pointer-events-none"
        />

        {/* LEFT WORLD — HAPPY CALM BITES (DEEP TEAL #0B6477) */}
        <button
          type="button"
          data-testid="finale-world-calm"
          onClick={() => handleSelectWorld('bergamot')}
          className="group relative flex flex-col items-center justify-between text-center overflow-hidden bg-[#0B6477] text-[#FFFFFF] px-5 min-[520px]:px-4 sm:px-8 lg:px-10 pt-8 pb-7 min-[520px]:pt-7 min-[520px]:pb-6 sm:pt-9 sm:pb-8 lg:pt-6 lg:pb-5 xl:pt-8 xl:pb-7 min-h-[410px] min-[520px]:min-h-[420px] sm:min-h-[500px] lg:min-h-[clamp(430px,57svh,610px)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#65C4CF]"
          aria-label={`${locale.finale.calmTitle} — ${locale.finale.calmExplore}`}
        >
          {/* Controlled Deep/Light Teal Studio Sweep */}
          <div
            ref={calmGlowRef}
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-500 [@media(hover:hover)]:group-hover:brightness-110"
            style={{
              background:
                'radial-gradient(ellipse 72% 58% at 50% 44%, rgba(101, 196, 207, 0.32) 0%, rgba(22, 137, 155, 0.44) 38%, rgba(11, 100, 119, 0) 76%), linear-gradient(180deg, rgba(7, 61, 73, 0.16) 0%, rgba(11, 100, 119, 0) 24%, rgba(11, 100, 119, 0) 72%, rgba(5, 45, 54, 0.36) 100%)',
            }}
          />

          {/* Monumental Solid-Filled Background Typography: CALM */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-[34%] sm:top-[35%] -translate-y-1/2 flex items-center justify-center pointer-events-none select-none z-[1] overflow-hidden"
          >
            <span
              ref={calmWordRef}
              className="block font-display font-black uppercase leading-[0.82] tracking-[-0.03em] text-[#FFFFFF]/[0.20] [@media(hover:hover)]:group-hover:text-[#FFFFFF]/[0.28] transition-colors duration-500 text-[clamp(5.4rem,27vw,8.2rem)] min-[520px]:text-[clamp(4.4rem,14.8vw,6.2rem)] sm:text-[clamp(6.2rem,14.2vw,10.2rem)] lg:text-[clamp(7.4rem,13.2vw,13.4rem)] will-change-transform"
            >
              CALM
            </span>
          </div>

          {/* Outer Left Realistic Dark Chocolate Pieces (Strictly Clear of Jar Labels) */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-[2]">
            {calmAccents.map((accent) => (
              <img
                key={accent.id}
                ref={(el) => {
                  accentRefs.current[accent.id] = el;
                }}
                src={accent.src}
                alt={accent.alt}
                loading="lazy"
                decoding="async"
                className={`${accent.positionClass} absolute h-auto object-contain select-none will-change-transform drop-shadow-[0_14px_20px_rgba(5,45,54,0.46)] ${accent.sizeClass}`}
              />
            ))}
          </div>

          {/* Dominant Authentic Happy Calm Bites Jar */}
          <div className="relative z-[3] flex-1 w-full flex flex-col items-center justify-center py-1 sm:py-2">
            <div className="relative flex items-center justify-center h-[248px] w-[205px] min-[520px]:h-[236px] min-[520px]:w-[186px] sm:h-[325px] sm:w-[260px] lg:h-[clamp(270px,41svh,440px)] lg:w-[clamp(215px,33svh,355px)]">
              {/* Grounded Studio Contact Shadow */}
              <div
                ref={calmShadowRef}
                aria-hidden="true"
                className="absolute bottom-[4%] left-1/2 -translate-x-1/2 w-[58%] h-[18px] sm:h-[26px] rounded-[50%] blur-md pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(5, 45, 54, 0.72) 0%, rgba(5, 45, 54, 0.25) 54%, transparent 78%)',
                }}
              />

              {/* Scroll-Driven Pose Wrapper */}
              <div
                ref={calmJarRef}
                className="relative w-full h-full will-change-transform"
              >
                {/* Hover-Capable Elevation Layer (Decoupled from Scroll Transform) */}
                <div className="w-full h-full transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover:-translate-y-2.5 [@media(hover:hover)]:group-hover:scale-[1.03]">
                  <img
                    src={calmJarSrc}
                    alt={`${FLAVOURS.bergamot.name} dark chocolate jar`}
                    loading="eager"
                    decoding="async"
                    className="w-full h-full object-contain select-none drop-shadow-[0_26px_32px_rgba(5,45,54,0.52)]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Lower Product Identification — Calm World */}
          <div className="relative z-[4] w-full max-w-[340px] pt-2 flex flex-col items-center">
            <p className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.18em] sm:tracking-[0.2em] uppercase text-[#A4E5EC]">
              {locale.finale.calmWorldLabel}
            </p>
            <h3 className="mt-1 font-display font-extrabold text-[1.45rem] min-[520px]:text-[1.22rem] sm:text-[1.5rem] lg:text-[1.68rem] leading-[1.06] tracking-[-0.03em] text-[#FFFFFF]">
              {locale.finale.calmTitle}
            </h3>
            <p className="mt-1 sm:min-h-0 flex items-center justify-center text-[13.5px] min-[520px]:text-[12px] sm:text-[13.5px] lg:text-[14px] leading-[1.38] text-[#E5F3F5]">
              {locale.finale.calmTagline}
            </p>
            <span className="mt-2.5 inline-flex items-center gap-1.5 whitespace-nowrap text-[11.5px] min-[520px]:text-[10.5px] sm:text-[11.5px] font-bold tracking-[0.12em] sm:tracking-[0.14em] uppercase text-[#FFFFFF] border-b border-[#65C4CF]/80 pb-0.5 transition-all duration-300 [@media(hover:hover)]:group-hover:border-[#FFFFFF] [@media(hover:hover)]:group-hover:gap-2.5">
              <span>{locale.finale.calmExplore}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </span>
          </div>
        </button>

        {/* RIGHT WORLD — HAPPY PERIOD BITES (PEACH PINK #F7B5AD) */}
        <button
          type="button"
          data-testid="finale-world-period"
          onClick={() => handleSelectWorld('fig')}
          className="group relative flex flex-col items-center justify-between text-center overflow-hidden bg-[#F7B5AD] text-[#482128] px-5 min-[520px]:px-4 sm:px-8 lg:px-10 pt-8 pb-7 min-[520px]:pt-7 min-[520px]:pb-6 sm:pt-9 sm:pb-8 lg:pt-6 lg:pb-5 xl:pt-8 xl:pb-7 min-h-[410px] min-[520px]:min-h-[420px] sm:min-h-[500px] lg:min-h-[clamp(430px,57svh,610px)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#632E36]"
          aria-label={`${locale.finale.periodTitle} — ${locale.finale.periodExplore}`}
        >
          {/* Controlled Warm Peach/Rose Studio Sweep */}
          <div
            ref={periodGlowRef}
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none transition-opacity duration-500 [@media(hover:hover)]:group-hover:brightness-105"
            style={{
              background:
                'radial-gradient(ellipse 72% 58% at 50% 44%, rgba(255, 240, 235, 0.60) 0%, rgba(250, 213, 207, 0.44) 38%, rgba(247, 181, 173, 0) 76%), linear-gradient(180deg, rgba(99, 46, 54, 0.06) 0%, rgba(247, 181, 173, 0) 24%, rgba(247, 181, 173, 0) 72%, rgba(72, 33, 40, 0.16) 100%)',
            }}
          />

          {/* Monumental Solid-Filled Background Typography: PERIOD */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-[34%] sm:top-[35%] -translate-y-1/2 flex items-center justify-center pointer-events-none select-none z-[1] overflow-hidden"
          >
            <span
              ref={periodWordRef}
              className="block font-display font-black uppercase leading-[0.82] tracking-[-0.03em] text-[#632E36]/[0.16] [@media(hover:hover)]:group-hover:text-[#632E36]/[0.23] transition-colors duration-500 text-[clamp(4.25rem,21vw,6.4rem)] min-[520px]:text-[clamp(3.3rem,11.4vw,4.8rem)] sm:text-[clamp(4.8rem,11.2vw,8.4rem)] lg:text-[clamp(5.8rem,10.2vw,10.6rem)] will-change-transform"
            >
              PERIOD
            </span>
          </div>

          {/* Outer Right Realistic Dark Chocolate Pieces (Strictly Clear of Jar Labels) */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-[2]">
            {periodAccents.map((accent) => (
              <img
                key={accent.id}
                ref={(el) => {
                  accentRefs.current[accent.id] = el;
                }}
                src={accent.src}
                alt={accent.alt}
                loading="lazy"
                decoding="async"
                className={`${accent.positionClass} absolute h-auto object-contain select-none will-change-transform drop-shadow-[0_14px_20px_rgba(72,33,40,0.32)] ${accent.sizeClass}`}
              />
            ))}
          </div>

          {/* Dominant Authentic Happy Period Bites Jar */}
          <div className="relative z-[3] flex-1 w-full flex flex-col items-center justify-center py-1 sm:py-2">
            <div className="relative flex items-center justify-center h-[248px] w-[205px] min-[520px]:h-[236px] min-[520px]:w-[186px] sm:h-[325px] sm:w-[260px] lg:h-[clamp(270px,41svh,440px)] lg:w-[clamp(215px,33svh,355px)]">
              {/* Grounded Studio Contact Shadow */}
              <div
                ref={periodShadowRef}
                aria-hidden="true"
                className="absolute bottom-[4%] left-1/2 -translate-x-1/2 w-[58%] h-[18px] sm:h-[26px] rounded-[50%] blur-md pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(72, 33, 40, 0.52) 0%, rgba(72, 33, 40, 0.18) 54%, transparent 78%)',
                }}
              />

              {/* Scroll-Driven Pose Wrapper */}
              <div
                ref={periodJarRef}
                className="relative w-full h-full will-change-transform"
              >
                {/* Hover-Capable Elevation Layer (Decoupled from Scroll Transform) */}
                <div className="w-full h-full transition-transform duration-500 ease-out [@media(hover:hover)]:group-hover:-translate-y-2.5 [@media(hover:hover)]:group-hover:scale-[1.03]">
                  <img
                    src={periodJarSrc}
                    alt={`${FLAVOURS.fig.name} dark chocolate jar`}
                    loading="eager"
                    decoding="async"
                    className="w-full h-full object-contain select-none drop-shadow-[0_26px_32px_rgba(72,33,40,0.38)]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Lower Product Identification — Period World */}
          <div className="relative z-[4] w-full max-w-[340px] pt-2 flex flex-col items-center">
            <p className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.18em] sm:tracking-[0.2em] uppercase text-[#632E36]">
              {locale.finale.periodWorldLabel}
            </p>
            <h3 className="mt-1 font-display font-extrabold text-[1.45rem] min-[520px]:text-[1.22rem] sm:text-[1.5rem] lg:text-[1.68rem] leading-[1.06] tracking-[-0.03em] text-[#482128]">
              {locale.finale.periodTitle}
            </h3>
            <p className="mt-1 sm:min-h-0 flex items-center justify-center text-[13.5px] min-[520px]:text-[12px] sm:text-[13.5px] lg:text-[14px] leading-[1.38] font-medium text-[#632E36]">
              {locale.finale.periodTagline}
            </p>
            <span className="mt-2.5 inline-flex items-center gap-1.5 whitespace-nowrap text-[11.5px] min-[520px]:text-[10.5px] sm:text-[11.5px] font-bold tracking-[0.12em] sm:tracking-[0.14em] uppercase text-[#482128] border-b border-[#632E36]/75 pb-0.5 transition-all duration-300 [@media(hover:hover)]:group-hover:border-[#482128] [@media(hover:hover)]:group-hover:gap-2.5">
              <span>{locale.finale.periodExplore}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </span>
          </div>
        </button>
      </div>

      {/* ZONE 3 — Final Brand Signature & Primary CTA Strip */}
      <div className="relative z-10 bg-[#073D49] py-6 sm:py-7 lg:py-5 xl:py-6">
        <div aria-hidden="true" className="absolute top-0 inset-x-0 h-[2px] flex">
          <span className="w-1/2 h-full bg-[#65C4CF]" />
          <span className="w-1/2 h-full bg-[#F7B5AD]" />
        </div>

        <div
          ref={signatureRef}
          className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 flex flex-col md:flex-row items-center justify-between gap-4 md:gap-8 text-center md:text-left will-change-transform"
        >
          <div>
            <p className="text-[10px] sm:text-[10.5px] font-bold tracking-[0.22em] uppercase text-[#A4E5EC]">
              <BrandText text={locale.finale.sectionTag} />
            </p>
            <p className="mt-0.5 font-display font-extrabold text-[1.32rem] sm:text-[1.65rem] lg:text-[1.8rem] leading-[1.06] tracking-[-0.03em] text-[#FFFFFF]">
              {locale.finale.signature}
            </p>
          </div>

          <button
            type="button"
            data-testid="finale-primary-cta"
            onClick={onShopNow}
            className="group inline-flex items-center justify-center gap-3 w-full max-w-[300px] sm:w-auto min-h-[50px] px-7 sm:px-9 py-3 text-[12.5px] sm:text-[13px] font-extrabold tracking-[0.12em] uppercase bg-[#FFFFFF] text-[#073D49] hover:bg-[#E5F3F5] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#65C4CF]"
          >
            <span>
              <BrandText text={locale.finale.cta} />
            </span>
            <ArrowRight
              className="w-4 h-4 transition-transform duration-300 [@media(hover:hover)]:group-hover:translate-x-1"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </section>
  );
}

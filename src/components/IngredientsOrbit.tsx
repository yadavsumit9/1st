import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  FLAVOURS,
  FLAVOUR_LIST,
  type FlavourId,
} from '../data/products';
import type {
  IngredientMarkerKind,
  ProductIngredientHighlight,
} from '../data/happimeContent';
import { useHappiMeLocale } from '../data/languageContext';
import {
  CHOCOLATE_ASSETS,
  CHOCOLATE_DROPLETS,
  CHOCOLATE_PIECES,
  clamp01,
  computeChocolateSymphonyState,
  computeClampedChocolateDimensions,
  computeSectionLocalProgress,
  easeViscousOut,
  getLatestBottleProjection,
  subscribeBottleProjection,
  type BottleProjectionSnapshot,
} from '../utils/chocolateSymphony';
import {
  formatDiscoveryEyebrow,
  getDiscoverySectionPalette,
  type DiscoverySectionPalette,
} from '../utils/chocolateDiscoveryEditorial';
import type { QualityTier } from '../utils/mobilePerformance';
import { BottleFallbackSvg } from './BottleFallbackSvg';
import { BrandText } from './BrandText';
import { SoftMotionSegmentedControl } from './SoftMotionButton';

interface IngredientsOrbitProps {
  activeFlavour: FlavourId;
  burstProgress: number;
  reducedMotion: boolean;
  webglAvailable?: boolean;
  modelsReady?: boolean;
  qualityTier?: QualityTier;
  snapshots: Record<FlavourId, string> | null;
  onSelectFlavour: (id: FlavourId) => void;
}

const MOBILE_PIECES = CHOCOLATE_PIECES.filter((p) => p.showOnMobile);
const MOBILE_DROPLETS = CHOCOLATE_DROPLETS.filter((d) => d.showOnMobile);

function IngredientMarkerIcon({
  kind,
  color = '#65C4CF',
}: {
  kind: IngredientMarkerKind;
  color?: string;
}) {
  switch (kind) {
    case 'cocoa':
      return (
        <svg
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="2"
            y="2"
            width="12"
            height="12"
            rx="2"
            stroke={color}
            strokeWidth="1.5"
          />
          <path d="M8 2V14M2 8H14" stroke={color} strokeWidth="1.25" />
        </svg>
      );
    case 'magnesium':
      return (
        <svg
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <polygon
            points="8,1.5 14,5 14,11 8,14.5 2,11 2,5"
            stroke={color}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="8" r="2" fill={color} />
        </svg>
      );
    case 'calcium':
      return (
        <svg
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M8 1.6L14.4 8L8 14.4L1.6 8L8 1.6Z"
            stroke={color}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path
            d="M8 5L11 8L8 11L5 8L8 5Z"
            fill={color}
            fillOpacity="0.72"
          />
        </svg>
      );
    case 'electrolytes':
      return (
        <svg
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <circle cx="5.6" cy="8" r="3.4" stroke={color} strokeWidth="1.45" />
          <circle cx="10.4" cy="8" r="3.4" stroke={color} strokeWidth="1.45" />
        </svg>
      );
    case 'iron':
      return (
        <svg
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <path
            d="M8 1.8C8 1.8 13.1 7.1 13.1 10.2C13.1 12.8 10.8 14.4 8 14.4C5.2 14.4 2.9 12.8 2.9 10.2C2.9 7.1 8 1.8 8 1.8Z"
            stroke={color}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="10.1" r="1.45" fill={color} />
        </svg>
      );
  }
}

function IngredientHighlightBlock({
  item,
  activeFlavour,
  palette,
  reducedMotion,
  staggerMs,
  testIdPrefix,
}: {
  item: ProductIngredientHighlight;
  activeFlavour: FlavourId;
  palette: DiscoverySectionPalette;
  reducedMotion: boolean;
  staggerMs: number;
  testIdPrefix: string;
}) {
  return (
    <article
      data-testid={`${testIdPrefix}-${item.number}`}
      className="discovery-point-item min-w-0 flex flex-col items-start text-left py-1"
      style={
        {
          '--disc-point-delay': `${staggerMs}ms`,
        } as CSSProperties
      }
    >
      <div
        key={`${activeFlavour}-${item.id}`}
        className={`w-full flex flex-col items-start ${
          reducedMotion ? '' : 'discovery-highlight-enter'
        }`}
      >
        {/* Small, refined number + icon accent treatment (no cards or heavy boxes) */}
        <div
          className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 select-none chromatic-transition"
          style={{
            backgroundColor: palette.pointBadgeBg,
            borderColor: palette.pointBadgeBorder,
          }}
        >
          <span
            className="text-[11px] font-extrabold tracking-[0.14em] leading-none tabular-nums"
            style={{ color: palette.pointNumber }}
          >
            {item.number}
          </span>
          <span
            aria-hidden="true"
            className="w-[1px] h-2.5 shrink-0"
            style={{ backgroundColor: palette.pointSeparator }}
          />
          <IngredientMarkerIcon kind={item.marker} color={palette.pointAccent} />
        </div>

        {/* Bolder, prominent ingredient heading (verbatim client copy) */}
        <h3
          className="font-display font-extrabold mt-3 text-[19.5px] sm:text-[20.5px] lg:text-[19.5px] xl:text-[21.5px] leading-[1.18] tracking-[-0.02em] break-words chromatic-transition"
          style={{ color: palette.pointHeading }}
        >
          {item.title}
        </h3>

        {/* Subtle accent line beneath heading */}
        <span
          aria-hidden="true"
          className="discovery-point-accent block h-[2px] w-8 rounded-full mt-2 chromatic-transition"
          style={{ backgroundColor: palette.pointAccent }}
        />

        {/* High-contrast readable ingredient description (verbatim client copy) */}
        <p
          className="mt-2.5 text-[13.5px] sm:text-[14px] lg:text-[13.2px] xl:text-[13.8px] font-medium leading-[1.58] break-words chromatic-transition"
          style={{ color: palette.pointDescription }}
        >
          {item.description}
        </p>
      </div>
    </article>
  );
}

function handleAssetError(e: React.SyntheticEvent<HTMLImageElement>) {
  // Gracefully hide only the failed decorative layer so product, text & controls remain intact
  e.currentTarget.style.display = 'none';
}

export function IngredientsOrbit({
  activeFlavour,
  reducedMotion,
  webglAvailable = true,
  modelsReady = true,
  qualityTier = 'high',
  snapshots,
  onSelectFlavour,
}: IngredientsOrbitProps) {
  const { locale } = useHappiMeLocale();
  const product = FLAVOURS[activeFlavour];
  const productCopy = locale.products[activeFlavour];
  const highlights = productCopy.discoveryHighlights;
  const leftPoints = highlights.filter(
    (pt) => pt.slot === 'upper-left' || pt.slot === 'lower-left',
  );
  const rightPoints = highlights.filter(
    (pt) => pt.slot === 'upper-right' || pt.slot === 'lower-right',
  );
  const palette = getDiscoverySectionPalette(activeFlavour);
  const eyebrowText = formatDiscoveryEyebrow(
    locale.discovery.eyebrowPrefix,
    productCopy.editionLabel,
  );

  const mobilePieceLimit =
    qualityTier === 'lightweight' ? 2 : MOBILE_PIECES.length;
  const mobileDropletLimit =
    qualityTier === 'lightweight' ? 0 : qualityTier === 'balanced' ? 2 : 4;
  const pauseMobileFloat = reducedMotion || qualityTier === 'lightweight';

  const sectionRef = useRef<HTMLElement>(null);
  const centerZoneRef = useRef<HTMLDivElement>(null);
  const [sectionRevealed, setSectionRevealed] = useState(reducedMotion);

  // Desktop scroll-linked DOM refs (mutated directly in frame callbacks — zero React re-renders)
  const rearLayerRef = useRef<HTMLDivElement>(null);
  const frontLayerRef = useRef<HTMLDivElement>(null);
  const rearSplashImgRef = useRef<HTMLImageElement>(null);
  const frontRibbonWrapRef = useRef<HTMLDivElement>(null);
  const frontRibbonImgRef = useRef<HTMLImageElement>(null);
  const desktopPieceRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const desktopPieceFloatRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const desktopDropletRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Mobile compact stage DOM refs
  const mobileStageRef = useRef<HTMLDivElement>(null);
  const mobileRearSplashRef = useRef<HTMLImageElement>(null);
  const mobileFrontRibbonRef = useRef<HTMLImageElement>(null);
  const mobilePieceRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const mobilePieceFloatRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const mobileDropletRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const pauseMobileFloatRef = useRef(pauseMobileFloat);
  pauseMobileFloatRef.current = pauseMobileFloat;

  // Lightweight one-shot viewport-entry reveal for the four ingredient highlights
  useEffect(() => {
    if (reducedMotion) {
      setSectionRevealed(true);
      return;
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setSectionRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setSectionRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  // Preserved zero-rerender scroll-linked dark chocolate splash & floating pieces engine
  useEffect(() => {
    const applyChocolateFrame = (projection: BottleProjectionSnapshot | null) => {
      const sectionEl = sectionRef.current;
      if (!sectionEl) return;

      const secRect = sectionEl.getBoundingClientRect();
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const isDesktop = vw >= 1024;
      const isReduced = reducedMotionRef.current;

      const stageRect = isDesktop
        ? centerZoneRef.current?.getBoundingClientRect() ?? secRect
        : mobileStageRef.current?.getBoundingClientRect() ?? secRect;

      const localP = computeSectionLocalProgress(stageRect.top, stageRect.height, vh);
      const state = computeChocolateSymphonyState(localP, isReduced);

      sectionEl.dataset.chocolatePhase = state.phase;
      sectionEl.dataset.chocolateProgress = localP.toFixed(3);

      const rearLayer = rearLayerRef.current;
      const frontLayer = frontLayerRef.current;

      if (isDesktop && rearLayer && frontLayer) {
        if (!state.visible) {
          rearLayer.style.visibility = 'hidden';
          rearLayer.style.opacity = '0';
          frontLayer.style.visibility = 'hidden';
          frontLayer.style.opacity = '0';
        } else {
          rearLayer.style.visibility = 'visible';
          rearLayer.style.opacity = '1';
          frontLayer.style.visibility = 'visible';
          frontLayer.style.opacity = '1';

          const centerRect = centerZoneRef.current?.getBoundingClientRect();
          const fallbackCenterX = centerRect
            ? centerRect.left + centerRect.width * 0.5
            : secRect.left + secRect.width * 0.5;
          const fallbackCenterY = centerRect
            ? centerRect.top + centerRect.height * 0.5
            : secRect.top + secRect.height * 0.52;

          const useLiveProjection =
            projection !== null &&
            projection.opacity > 0.05 &&
            projection.heightPx > 40 &&
            projection.activeScene === 'ingredients';

          const rawViewportX = useLiveProjection ? projection.centerX : fallbackCenterX;
          const rawViewportY = useLiveProjection ? projection.centerY : fallbackCenterY;

          const zoneLeft = centerRect
            ? centerRect.left + centerRect.width * 0.3
            : secRect.left + secRect.width * 0.36;
          const zoneRight = centerRect
            ? centerRect.right - centerRect.width * 0.3
            : secRect.right - secRect.width * 0.36;
          const zoneTop = centerRect
            ? centerRect.top + centerRect.height * 0.36
            : secRect.top + secRect.height * 0.36;
          const zoneBottom = centerRect
            ? centerRect.bottom - centerRect.height * 0.4
            : secRect.bottom - secRect.height * 0.38;

          const clampedViewportX = Math.max(zoneLeft, Math.min(zoneRight, rawViewportX));
          const clampedViewportY = Math.max(zoneTop, Math.min(zoneBottom, rawViewportY));

          const localX = clampedViewportX - secRect.left;
          const localY = clampedViewportY - secRect.top;

          const stageTopLocal = centerRect ? centerRect.top - secRect.top : secRect.height * 0.18;
          const stageBottomLocal = centerRect
            ? centerRect.bottom - secRect.top
            : secRect.height * 0.82;

          const dims = computeClampedChocolateDimensions({
            bottleWidthPx: useLiveProjection ? projection.widthPx : 148,
            bottleHeightPx: useLiveProjection ? projection.heightPx : 340,
            centerZoneWidthPx: centerRect ? centerRect.width : vw * 0.48,
            centerZoneHeightPx: centerRect ? centerRect.height : 460,
          });

          const bottleH = useLiveProjection ? projection.heightPx : 340;
          const bottleW = useLiveProjection ? projection.widthPx : 148;

          // 1. Main sculptural rear chocolate splash (z-15, strictly BEHIND z-20 WebGL bottle)
          const rearImg = rearSplashImgRef.current;
          if (rearImg) {
            const rawSplashTop = localY - dims.splashHeightPx * 0.52 + state.rearSplashOffsetY;
            const safeSplashTop = Math.max(
              stageTopLocal + 4,
              Math.min(stageBottomLocal - dims.splashHeightPx - 4, rawSplashTop),
            );
            rearImg.style.width = `${dims.splashWidthPx.toFixed(1)}px`;
            rearImg.style.height = `${dims.splashHeightPx.toFixed(1)}px`;
            rearImg.style.opacity = state.rearSplashOpacity.toFixed(3);
            rearImg.style.clipPath = `ellipse(${state.rearSplashClipRx.toFixed(
              1,
            )}% ${state.rearSplashClipRy.toFixed(1)}% at 50% 52%)`;
            rearImg.style.transform = `translate3d(${(
              localX -
              dims.splashWidthPx * 0.5
            ).toFixed(1)}px, ${safeSplashTop.toFixed(1)}px, 0) scale(${state.rearSplashScaleX.toFixed(
              3,
            )}, ${state.rearSplashScaleY.toFixed(3)}) rotate(${state.rearSplashRotateDeg.toFixed(
              2,
            )}deg)`;
          }

          // 2. Foreground curved dark chocolate ribbon (z-25, cradles lower outer base)
          const ribbonWrap = frontRibbonWrapRef.current;
          const ribbonImg = frontRibbonImgRef.current;
          if (ribbonWrap && ribbonImg) {
            const ribbonW = dims.ribbonWidthPx * 0.88;
            const ribbonH = ribbonW * (631 / 1037);
            const rawRibbonTop =
              localY + bottleH * 0.41 - ribbonH * 0.28 + state.frontRibbonOffsetY;
            const safeRibbonTop = Math.max(
              stageTopLocal + 8,
              Math.min(stageBottomLocal - ribbonH - 6, rawRibbonTop),
            );
            ribbonWrap.style.width = `${ribbonW.toFixed(1)}px`;
            ribbonWrap.style.height = `${ribbonH.toFixed(1)}px`;
            ribbonWrap.style.opacity = state.frontRibbonOpacity.toFixed(3);
            ribbonWrap.style.transform = `translate3d(${(
              localX -
              ribbonW * 0.56 -
              bottleW * 0.14 +
              state.frontRibbonOffsetX
            ).toFixed(1)}px, ${safeRibbonTop.toFixed(1)}px, 0) scale(${state.frontRibbonScale.toFixed(
              3,
            )}) rotate(${(state.frontRibbonRotateDeg + 7).toFixed(2)}deg)`;
            ribbonImg.style.clipPath = `inset(0% ${state.frontRibbonClipRight.toFixed(
              1,
            )}% 0% 0%)`;
          }

          // 3. Art-directed floating dark chocolate squares (clamped within Zone B bounds)
          for (const piece of CHOCOLATE_PIECES) {
            const el = desktopPieceRefs.current[piece.id];
            const floatEl = desktopPieceFloatRefs.current[piece.id];
            if (!el) continue;

            const staggeredSpread = isReduced
              ? 1
              : easeViscousOut(
                  clamp01((state.pieceSpread - piece.stagger * 0.45) / (1 - piece.stagger * 0.45)),
                );
            const size = piece.desktopSizePx * dims.pieceScale;
            const px = localX + piece.dxRatio * dims.orbitRadiusX * staggeredSpread - size * 0.5;
            const rawPy = localY + piece.dyRatio * dims.orbitRadiusY * staggeredSpread - size * 0.5;
            const py = Math.max(
              stageTopLocal + 4,
              Math.min(stageBottomLocal - size - 4, rawPy),
            );
            const rot =
              piece.baseRotateDeg + (1 - staggeredSpread) * piece.startRotateOffsetDeg;
            const sc = 0.52 + staggeredSpread * 0.48;
            const flip = piece.flipX ? -1 : 1;

            el.style.width = `${size.toFixed(1)}px`;
            el.style.height = `${size.toFixed(1)}px`;
            el.style.opacity = (state.pieceOpacity * Math.min(1, staggeredSpread * 1.4)).toFixed(3);
            el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(
              1,
            )}px, 0) scale(${(sc * flip).toFixed(3)}, ${sc.toFixed(3)}) rotate(${rot.toFixed(
              2,
            )}deg)`;

            if (floatEl) {
              floatEl.classList.toggle('choc-paused', !state.idleEnabled || isReduced);
            }
          }

          // 4. Restrained suspended glossy droplets along the splash trajectories
          for (const drop of CHOCOLATE_DROPLETS) {
            const el = desktopDropletRefs.current[drop.id];
            if (!el) continue;

            const staggeredSpread = isReduced
              ? 1
              : easeViscousOut(
                  clamp01(
                    (state.dropletSpread - drop.stagger * 0.4) / (1 - drop.stagger * 0.4),
                  ),
                );
            const size = drop.desktopSizePx * dims.pieceScale;
            const dx = localX + drop.dxRatio * dims.orbitRadiusX * staggeredSpread - size * 0.5;
            const rawDy = localY + drop.dyRatio * dims.orbitRadiusY * staggeredSpread - size * 0.5;
            const dy = Math.max(
              stageTopLocal + 4,
              Math.min(stageBottomLocal - size - 4, rawDy),
            );
            const sc = 0.35 + staggeredSpread * 0.65;

            el.style.width = `${size.toFixed(1)}px`;
            el.style.height = `${size.toFixed(1)}px`;
            el.style.opacity = (
              state.dropletOpacity * Math.min(1, staggeredSpread * 1.5)
            ).toFixed(3);
            el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
              1,
            )}px, 0) scale(${sc.toFixed(3)}) rotate(${drop.rotateDeg}deg)`;
          }
        }
      } else if (rearLayer && frontLayer) {
        rearLayer.style.visibility = 'hidden';
        rearLayer.style.opacity = '0';
        frontLayer.style.visibility = 'hidden';
        frontLayer.style.opacity = '0';
      }

      // Mobile & Tablet compact separately art-directed chocolate stage
      if (!isDesktop && mobileStageRef.current) {
        const mRear = mobileRearSplashRef.current;
        if (mRear) {
          mRear.style.opacity = state.rearSplashOpacity.toFixed(3);
          mRear.style.clipPath = `ellipse(${state.rearSplashClipRx.toFixed(
            1,
          )}% ${state.rearSplashClipRy.toFixed(1)}% at 50% 52%)`;
          mRear.style.transform = `translate3d(0, ${(
            state.rearSplashOffsetY * 0.6
          ).toFixed(1)}px, 0) scale(${state.rearSplashScaleX.toFixed(
            3,
          )}, ${state.rearSplashScaleY.toFixed(3)}) rotate(${state.rearSplashRotateDeg.toFixed(
            2,
          )}deg)`;
        }

        const mRibbon = mobileFrontRibbonRef.current;
        if (mRibbon) {
          mRibbon.style.opacity = state.frontRibbonOpacity.toFixed(3);
          mRibbon.style.clipPath = `inset(0% ${state.frontRibbonClipRight.toFixed(
            1,
          )}% 0% 0%)`;
          mRibbon.style.transform = `translate3d(${(
            state.frontRibbonOffsetX * 0.45
          ).toFixed(1)}px, ${(state.frontRibbonOffsetY * 0.45).toFixed(
            1,
          )}px, 0) scale(${state.frontRibbonScale.toFixed(
            3,
          )}) rotate(${state.frontRibbonRotateDeg.toFixed(2)}deg)`;
        }

        const stageWidth = mobileStageRef.current.clientWidth || 350;
        const compactScale = Math.max(0.84, Math.min(1.12, stageWidth / 360));

        for (const piece of MOBILE_PIECES) {
          const el = mobilePieceRefs.current[piece.id];
          const floatEl = mobilePieceFloatRefs.current[piece.id];
          if (!el) continue;

          const spread = isReduced ? 1 : state.pieceSpread;
          const dx = (piece.mobileDxPx ?? 0) * compactScale * spread;
          const dy = (piece.mobileDyPx ?? 0) * compactScale * spread;
          const rot = piece.baseRotateDeg + (1 - spread) * piece.startRotateOffsetDeg;
          const sc = 0.58 + spread * 0.42;

          el.style.opacity = state.pieceOpacity.toFixed(3);
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
            1,
          )}px, 0) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;

          if (floatEl) {
            floatEl.classList.toggle(
              'choc-paused',
              !state.idleEnabled || pauseMobileFloatRef.current,
            );
          }
        }

        for (const drop of MOBILE_DROPLETS) {
          const el = mobileDropletRefs.current[drop.id];
          if (!el) continue;
          const spread = isReduced ? 1 : state.dropletSpread;
          const dx = (drop.mobileDxPx ?? 0) * compactScale * spread;
          const dy = (drop.mobileDyPx ?? 0) * compactScale * spread;
          const sc = 0.45 + spread * 0.55;
          el.style.opacity = state.dropletOpacity.toFixed(3);
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
            1,
          )}px, 0) scale(${sc.toFixed(3)}) rotate(${drop.rotateDeg}deg)`;
        }
      }
    };

    const unsubscribe = subscribeBottleProjection(applyChocolateFrame);

    const onScrollOrResize = () => {
      applyChocolateFrame(getLatestBottleProjection());
    };

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);

    // Paint initial deterministic state immediately
    applyChocolateFrame(getLatestBottleProjection());

    return () => {
      unsubscribe();
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [activeFlavour, reducedMotion]);

  const activeSnapshot = snapshots?.[activeFlavour];
  const revealClass = reducedMotion
    ? 'discovery-section-reduced'
    : sectionRevealed
      ? 'discovery-section-revealed'
      : 'discovery-section-waiting';

  const debugZones =
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('debugZones') === '1';

  return (
    <section
      id="ingredients"
      ref={sectionRef}
      data-stage-scene="ingredients"
      data-testid="discovery-chocolate-section"
      className={`chromatic-transition relative scroll-mt-[56px] sm:scroll-mt-[62px] py-12 sm:py-16 lg:py-0 lg:pt-[70px] xl:pt-[74px] lg:pb-6 xl:pb-7 lg:min-h-[clamp(720px,100svh,1040px)] lg:flex lg:flex-col lg:justify-between overflow-x-clip overflow-y-clip ${revealClass}`}
      style={{
        backgroundColor: palette.background,
        color: palette.ink,
      }}
    >
      {/* Subtle Original Central Ambient Atmosphere Glow Behind the Product */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none select-none z-0 chromatic-transition"
        style={{
          background: `radial-gradient(circle at 50% 52%, ${palette.ambientGlow} 0%, rgba(0, 0, 0, 0) 62%)`,
        }}
      />

      {/* DESKTOP LAYERS 02 & 03: Rear Dark Chocolate Pieces, Droplets & Main Sculptural Splash (Strictly BEHIND z-20 3D Product) */}
      <div
        ref={rearLayerRef}
        aria-hidden="true"
        data-testid="chocolate-rear-layer"
        className="hidden lg:block absolute inset-0 pointer-events-none select-none z-[15]"
        style={{ visibility: 'hidden', opacity: 0 }}
      >
        {/* Main Sculptural Liquid Dark Chocolate Splash Behind Product */}
        <img
          ref={rearSplashImgRef}
          data-testid="chocolate-rear-splash"
          src={CHOCOLATE_ASSETS.rearSplashDesktop}
          alt=""
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleAssetError}
          className="absolute top-0 left-0 object-contain will-change-transform"
          style={{
            filter: 'drop-shadow(0 24px 32px rgba(24, 12, 8, 0.34))',
          }}
        />

        {/* Rear Dark Chocolate Pieces (Deep Rear & Rear-Mid Planes) */}
        {CHOCOLATE_PIECES.filter((p) => p.layer !== 'front').map((piece) => (
          <div
            key={piece.id}
            ref={(node) => {
              desktopPieceRefs.current[piece.id] = node;
            }}
            className={`absolute top-0 left-0 will-change-transform ${
              piece.layer === 'rear-deep' ? 'z-[12]' : 'z-[14]'
            }`}
            style={{ opacity: 0 }}
          >
            <div
              ref={(node) => {
                desktopPieceFloatRefs.current[piece.id] = node;
              }}
              className={`w-full h-full ${piece.floatClass} choc-paused`}
            >
              <img
                src={piece.src}
                alt=""
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={handleAssetError}
                className="w-full h-full object-contain"
                style={{
                  filter: piece.depthBrightness
                    ? `brightness(${piece.depthBrightness}) drop-shadow(0 12px 18px rgba(24, 12, 8, 0.30))`
                    : 'drop-shadow(0 16px 22px rgba(24, 12, 8, 0.36))',
                }}
              />
            </div>
          </div>
        ))}

        {/* Rear Suspended Glossy Dark Chocolate Droplets */}
        {CHOCOLATE_DROPLETS.filter((d) => d.layer === 'rear').map((drop) => (
          <div
            key={drop.id}
            ref={(node) => {
              desktopDropletRefs.current[drop.id] = node;
            }}
            className="absolute top-0 left-0 z-[14] will-change-transform"
            style={{ opacity: 0 }}
          >
            <img
              src={drop.src}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={handleAssetError}
              className="w-full h-full object-contain"
              style={{
                filter: 'drop-shadow(0 8px 12px rgba(24, 12, 8, 0.32))',
              }}
            />
          </div>
        ))}
      </div>

      {/* DESKTOP LAYER 05: Selected Foreground Lower-Outer Chocolate Curve & Outer Pieces (In FRONT of z-20 3D Product) */}
      <div
        ref={frontLayerRef}
        aria-hidden="true"
        data-testid="chocolate-front-layer"
        className="hidden lg:block absolute inset-0 pointer-events-none select-none z-[25]"
        style={{ visibility: 'hidden', opacity: 0 }}
      >
        {/* Foreground Curved Chocolate Ribbon Wrapping Lower-Outer Base (Never Obscures Bottle Label) */}
        <div
          ref={frontRibbonWrapRef}
          data-testid="chocolate-front-ribbon"
          className="absolute top-0 left-0 will-change-transform"
          style={{
            opacity: 0,
            filter: 'drop-shadow(0 14px 18px rgba(24, 12, 8, 0.36))',
          }}
        >
          <img
            ref={frontRibbonImgRef}
            src={CHOCOLATE_ASSETS.frontRibbon}
            alt=""
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={handleAssetError}
            className="w-full h-full object-contain"
          />
        </div>

        {/* Foreground Outer Dark Chocolate Squares */}
        {CHOCOLATE_PIECES.filter((p) => p.layer === 'front').map((piece) => (
          <div
            key={piece.id}
            ref={(node) => {
              desktopPieceRefs.current[piece.id] = node;
            }}
            className="absolute top-0 left-0 will-change-transform"
            style={{ opacity: 0 }}
          >
            <div
              ref={(node) => {
                desktopPieceFloatRefs.current[piece.id] = node;
              }}
              className={`w-full h-full ${piece.floatClass} choc-paused`}
            >
              <img
                src={piece.src}
                alt=""
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={handleAssetError}
                className="w-full h-full object-contain"
                style={{
                  filter: 'drop-shadow(0 20px 26px rgba(24, 12, 8, 0.42))',
                }}
              />
            </div>
          </div>
        ))}

        {/* Foreground Outer Glossy Droplets */}
        {CHOCOLATE_DROPLETS.filter((d) => d.layer === 'front').map((drop) => (
          <div
            key={drop.id}
            ref={(node) => {
              desktopDropletRefs.current[drop.id] = node;
            }}
            className="absolute top-0 left-0 will-change-transform"
            style={{ opacity: 0 }}
          >
            <img
              src={drop.src}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={handleAssetError}
              className="w-full h-full object-contain"
              style={{
                filter: 'drop-shadow(0 10px 14px rgba(24, 12, 8, 0.34))',
              }}
            />
          </div>
        ))}
      </div>

      {/* THREE-ZONE DOCUMENT FLOW (Zone A Original Header | Zone B 3-Col Stage | Zone C Original Summary & Switcher) */}
      <div className="relative lg:z-30 happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-8 xl:px-10 lg:flex-1 lg:flex lg:flex-col lg:justify-between lg:min-h-0">
        {/* ZONE A — ORIGINAL HEADER */}
        <header
          data-discovery-zone="header"
          data-testid="discovery-header-zone"
          className={`relative z-30 text-center w-full max-w-[700px] mx-auto pb-4 sm:pb-6 lg:pb-2 xl:pb-3 ${
            debugZones ? 'outline outline-2 outline-dashed outline-cyan-300' : ''
          }`}
        >
          <p
            data-testid="discovery-eyebrow"
            className="text-[10.5px] sm:text-[11.5px] font-bold tracking-[0.18em] uppercase leading-snug mb-2 sm:mb-2.5 lg:mb-1.5 chromatic-transition"
            style={{ color: palette.eyebrowInk }}
          >
            <BrandText text={eyebrowText} />
          </p>

          <h2
            className="font-display font-extrabold text-[clamp(2rem,8vw,2.85rem)] lg:text-[clamp(2.2rem,min(2.95vw,4.3vh),3.1rem)] leading-[1.06] tracking-[-0.025em] headline-balance chromatic-transition"
            style={{ color: palette.ink }}
          >
            <span className="block">{locale.discovery.headlineLines[0]}</span>
            <span className="block">{locale.discovery.headlineLines[1]}</span>
          </h2>

          <p
            className="mt-2 sm:mt-2.5 lg:mt-1.5 text-[13.5px] sm:text-[14.5px] lg:text-[13.8px] leading-[1.52] max-w-[58ch] mx-auto chromatic-transition"
            style={{ color: palette.subtitleInk }}
          >
            {locale.discovery.subtitle}
          </p>
        </header>

        {/* ZONE B — ORIGINAL DESKTOP 3-COLUMN STAGE (Left 01/02 | Center Bottle & Chocolate Stage | Right 03/04) */}
        <div
          data-discovery-zone="stage"
          className="hidden lg:grid lg:grid-cols-[minmax(250px,26%)_1fr_minmax(250px,26%)] gap-5 xl:gap-8 items-stretch flex-1 min-h-0 max-w-[1340px] w-full mx-auto"
        >
          {/* LEFT COLUMN: Highlighted Ingredients 01 & 02 */}
          <div className="relative min-w-0 pr-2 xl:pr-4 py-1.5 xl:py-2 flex flex-col justify-center">
            <div className="grid grid-rows-[1fr_auto_1fr] items-center gap-y-4 xl:gap-y-5 h-full w-full max-w-[296px]">
              <div className="flex flex-col justify-center">
                {leftPoints[0] && (
                  <IngredientHighlightBlock
                    item={leftPoints[0]}
                    activeFlavour={activeFlavour}
                    palette={palette}
                    reducedMotion={reducedMotion}
                    staggerMs={60}
                    testIdPrefix="discovery-point"
                  />
                )}
              </div>

              {/* Refined Horizontal Divider Between 01 & 02 */}
              <div
                aria-hidden="true"
                className="h-[1px] w-full pointer-events-none select-none chromatic-transition"
                style={{ background: palette.dividerGradient }}
              />

              <div className="flex flex-col justify-center">
                {leftPoints[1] && (
                  <IngredientHighlightBlock
                    item={leftPoints[1]}
                    activeFlavour={activeFlavour}
                    palette={palette}
                    reducedMotion={reducedMotion}
                    staggerMs={130}
                    testIdPrefix="discovery-point"
                  />
                )}
              </div>
            </div>
          </div>

          {/* CENTRE COLUMN: Preserved Dedicated Measurable Product & Chocolate Stage */}
          <div
            ref={centerZoneRef}
            data-testid="discovery-center-zone"
            aria-hidden="true"
            className={`relative min-w-0 lg:min-h-[clamp(320px,40svh,465px)] pointer-events-none flex items-end justify-center ${
              debugZones ? 'outline outline-2 outline-dashed outline-emerald-300' : ''
            }`}
          >
            {/* Subtle Contact Shadow Anchoring Bottle */}
            <div
              className="w-[180px] xl:w-[215px] h-[22px] rounded-full mb-2.5 opacity-60 chromatic-transition"
              style={{ background: palette.contactShadow }}
            />
          </div>

          {/* RIGHT COLUMN: Highlighted Ingredients 03 & 04 */}
          <div
            data-discovery-zone="right-col"
            className="relative min-w-0 pl-2 xl:pl-4 py-1.5 xl:py-2 flex flex-col justify-center"
          >
            <div className="grid grid-rows-[1fr_auto_1fr] items-center gap-y-4 xl:gap-y-5 h-full w-full max-w-[296px] ml-auto">
              <div className="flex flex-col justify-center">
                {rightPoints[0] && (
                  <IngredientHighlightBlock
                    item={rightPoints[0]}
                    activeFlavour={activeFlavour}
                    palette={palette}
                    reducedMotion={reducedMotion}
                    staggerMs={200}
                    testIdPrefix="discovery-point"
                  />
                )}
              </div>

              {/* Refined Horizontal Divider Between 03 & 04 */}
              <div
                aria-hidden="true"
                className="h-[1px] w-full pointer-events-none select-none chromatic-transition"
                style={{ background: palette.dividerGradient }}
              />

              <div className="flex flex-col justify-center">
                {rightPoints[1] && (
                  <IngredientHighlightBlock
                    item={rightPoints[1]}
                    activeFlavour={activeFlavour}
                    palette={palette}
                    reducedMotion={reducedMotion}
                    staggerMs={270}
                    testIdPrefix="discovery-point"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* MOBILE & TABLET CENTRAL CHOCOLATE & BOTTLE STAGE */}
        <div className="lg:hidden">
          <div
            ref={mobileStageRef}
            data-mobile-discovery-slot
            data-testid="discovery-mobile-chocolate-stage"
            className="relative h-[275px] min-[375px]:h-[310px] sm:h-[370px] w-full flex items-center justify-center my-2 sm:my-3 select-none"
          >
            {/* Subtle Contact Shadow */}
            <div
              aria-hidden="true"
              className="absolute bottom-3 w-[150px] sm:w-[190px] h-[20px] rounded-full pointer-events-none z-[10] chromatic-transition"
              style={{ background: palette.contactShadow }}
            />

            {/* Compact Rear Liquid Dark Chocolate Splash (Strictly BEHIND z-20 3D jar) */}
            <img
              ref={mobileRearSplashRef}
              src={CHOCOLATE_ASSETS.rearSplashMobile}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={handleAssetError}
              aria-hidden="true"
              className="absolute z-[15] w-[264px] min-[375px]:w-[298px] sm:w-[360px] max-w-[90%] h-auto object-contain pointer-events-none will-change-transform"
              style={{
                filter: 'drop-shadow(0 16px 22px rgba(24, 12, 8, 0.34))',
              }}
            />

            {/* Compact Rear & Foreground Chocolate Pieces */}
            {MOBILE_PIECES.slice(0, mobilePieceLimit).map((piece) => (
              <div
                key={`mobile-${piece.id}`}
                ref={(node) => {
                  mobilePieceRefs.current[piece.id] = node;
                }}
                aria-hidden="true"
                className={`absolute pointer-events-none will-change-transform ${
                  piece.layer === 'front' ? 'z-[25]' : 'z-[14]'
                }`}
                style={{
                  width: `${piece.mobileSizePx ?? 60}px`,
                  height: `${piece.mobileSizePx ?? 60}px`,
                }}
              >
                <div
                  ref={(node) => {
                    mobilePieceFloatRefs.current[piece.id] = node;
                  }}
                  className={`w-full h-full ${piece.floatClass} choc-paused`}
                >
                  <img
                    src={piece.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={handleAssetError}
                    className="w-full h-full object-contain"
                    style={{
                      filter: 'drop-shadow(0 12px 16px rgba(24, 12, 8, 0.36))',
                    }}
                  />
                </div>
              </div>
            ))}

            {/* Compact Restrained Glossy Droplets */}
            {MOBILE_DROPLETS.slice(0, mobileDropletLimit).map((drop) => (
              <div
                key={`mobile-${drop.id}`}
                ref={(node) => {
                  mobileDropletRefs.current[drop.id] = node;
                }}
                aria-hidden="true"
                className={`absolute pointer-events-none will-change-transform ${
                  drop.layer === 'front' ? 'z-[25]' : 'z-[14]'
                }`}
                style={{
                  width: `${drop.mobileSizePx ?? 20}px`,
                  height: `${drop.mobileSizePx ?? 20}px`,
                }}
              >
                <img
                  src={drop.src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={handleAssetError}
                  className="w-full h-full object-contain"
                />
              </div>
            ))}

            {/* Instant / WebGL-Unavailable Fallback 2D Bottle (Zero Duplication Once Live 3D Bottle Renders) */}
            {(!webglAvailable || !modelsReady) && (
              <div className="relative z-20 flex items-center justify-center h-[215px] min-[375px]:h-[242px] sm:h-[292px] pointer-events-none">
                {activeSnapshot ? (
                  <img
                    src={activeSnapshot}
                    alt={`${product.name} — ${product.subtitle}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-auto object-contain"
                    style={{
                      filter: 'drop-shadow(0 18px 26px rgba(24, 12, 8, 0.34))',
                    }}
                  />
                ) : (
                  <BottleFallbackSvg
                    flavourId={activeFlavour}
                    className="h-full w-auto"
                  />
                )}
              </div>
            )}

            {/* Compact Foreground Curved Chocolate Ribbon Hugging Lower Outer Rim */}
            <div
              aria-hidden="true"
              className="absolute z-[25] bottom-0 sm:bottom-[4px] -translate-x-2 w-[156px] min-[375px]:w-[170px] sm:w-[202px] pointer-events-none"
              style={{
                filter: 'drop-shadow(0 12px 16px rgba(24, 12, 8, 0.34))',
              }}
            >
              <img
                ref={mobileFrontRibbonRef}
                src={CHOCOLATE_ASSETS.frontRibbon}
                alt=""
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={handleAssetError}
                className="w-full h-auto object-contain will-change-transform"
              />
            </div>
          </div>

          {/* MOBILE & TABLET FOUR HIGHLIGHTED INGREDIENT POINTS */}
          <div className="w-full max-w-[680px] mx-auto mt-6 sm:mt-7 text-left">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-0 sm:gap-y-6">
              {highlights.map((item, idx) => (
                <div
                  key={`${activeFlavour}-mobile-wrap-${item.id}`}
                  className={`${
                    idx > 0
                      ? 'pt-5 mt-5 border-t sm:pt-0 sm:mt-0 sm:border-t-0'
                      : ''
                  } ${idx >= 2 ? 'sm:pt-6 sm:border-t' : ''}`}
                  style={{
                    borderColor: palette.dividerSolid,
                  }}
                >
                  <IngredientHighlightBlock
                    item={item}
                    activeFlavour={activeFlavour}
                    palette={palette}
                    reducedMotion={reducedMotion}
                    staggerMs={60 + idx * 70}
                    testIdPrefix="discovery-mobile-point"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ZONE C — ORIGINAL BOTTOM PRODUCT SUMMARY & PRODUCT-SWITCHING CONTROLS */}
        <div
          data-discovery-zone="controls"
          data-testid="discovery-controls-zone"
          className={`relative z-30 pt-8 sm:pt-9 lg:pt-2 xl:pt-2.5 w-full max-w-[560px] mx-auto flex flex-col items-center text-center ${
            debugZones ? 'outline outline-2 outline-dashed outline-amber-300' : ''
          }`}
        >
          <div
            key={`summary-${activeFlavour}`}
            className={`flex flex-col items-center gap-1 ${
              reducedMotion ? '' : 'discovery-highlight-enter'
            }`}
          >
            <h3
              data-testid="discovery-product-name"
              className="font-display font-bold text-[22px] sm:text-[24px] lg:text-[21px] xl:text-[23px] leading-[1.15] tracking-[-0.02em] chromatic-transition"
              style={{ color: palette.ink }}
            >
              {productCopy.name}
            </h3>
            <p
              data-testid="discovery-product-summary"
              className="text-[13px] sm:text-[13.5px] lg:text-[13px] leading-[1.48] max-w-[54ch] chromatic-transition"
              style={{ color: palette.subtitleInk }}
            >
              {productCopy.discoveryControlsSubtitle}
            </p>
          </div>

          <div className="mt-4 lg:mt-3 w-full max-w-[330px]">
            <SoftMotionSegmentedControl
              testId="discovery-product-switcher"
              ariaLabel={locale.discovery.selectorGroupAria}
              surface={activeFlavour === 'bergamot' ? 'calm-surface' : 'period-surface'}
              value={activeFlavour}
              onChange={onSelectFlavour}
              reducedMotion={reducedMotion}
              size="sm"
              fullWidth
              options={FLAVOUR_LIST.map((flavour) => ({
                id: flavour.id,
                testId: `discovery-switch-${flavour.id}`,
                label: (
                  <span className="text-[11px] sm:text-[11.5px] font-extrabold tracking-[0.07em] uppercase tabular-nums">
                    {flavour.indexLabel} — {flavour.shortName}
                  </span>
                ),
              }))}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useRef } from 'react';
import {
  FLAVOURS,
  FLAVOUR_LIST,
  type FlavourId,
} from '../data/products';
import type { IngredientMarkerKind } from '../data/happimeContent';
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
import type { QualityTier } from '../utils/mobilePerformance';
import { BottleFallbackSvg } from './BottleFallbackSvg';
import { BrandText } from './BrandText';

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
  color,
}: {
  kind: IngredientMarkerKind;
  color: string;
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
            rx="1.5"
            stroke={color}
            strokeWidth="1.5"
          />
          <path d="M8 2V14M2 8H14" stroke={color} strokeWidth="1.2" />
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
            strokeWidth="1.4"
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
            d="M8 1.5L14.5 8L8 14.5L1.5 8L8 1.5Z"
            stroke={color}
            strokeWidth="1.4"
          />
          <path
            d="M8 5L11 8L8 11L5 8L8 5Z"
            fill={color}
            fillOpacity="0.45"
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
          <circle cx="5.5" cy="8" r="3.5" stroke={color} strokeWidth="1.4" />
          <circle cx="10.5" cy="8" r="3.5" stroke={color} strokeWidth="1.4" />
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
            d="M8 1.8L13.5 11.2C13.9 11.9 13.4 12.8 12.6 12.8H3.4C2.6 12.8 2.1 11.9 2.5 11.2L8 1.8Z"
            stroke={color}
            strokeWidth="1.4"
          />
          <circle cx="8" cy="9.5" r="1.4" fill={color} />
        </svg>
      );
  }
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
  const theme = product.theme;
  const mobilePieceLimit =
    qualityTier === 'lightweight' ? 2 : MOBILE_PIECES.length;
  const mobileDropletLimit =
    qualityTier === 'lightweight' ? 0 : qualityTier === 'balanced' ? 2 : 4;
  const pauseMobileFloat = reducedMotion || qualityTier === 'lightweight';

  const sectionRef = useRef<HTMLElement>(null);
  const centerZoneRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const applyChocolateFrame = (projection: BottleProjectionSnapshot | null) => {
      const sectionEl = sectionRef.current;
      if (!sectionEl) return;

      const secRect = sectionEl.getBoundingClientRect();
      const vw = window.innerWidth || 1440;
      const vh = window.innerHeight || 900;
      const isDesktop = vw >= 1024;
      const isReduced = reducedMotionRef.current;

      // Measure progress from the dedicated product stage itself (Zone B) so p = 0.50
      // occurs when the product stage is dead-center in the viewport and chocolate reveals
      // & clears cleanly inside the stage without ever hitting horizontal section borders.
      const stageRect = isDesktop
        ? centerZoneRef.current?.getBoundingClientRect() ?? secRect
        : mobileStageRef.current?.getBoundingClientRect() ?? secRect;

      const localP = computeSectionLocalProgress(stageRect.top, stageRect.height, vh);
      const state = computeChocolateSymphonyState(localP, isReduced);

      sectionEl.dataset.chocolatePhase = state.phase;
      sectionEl.dataset.chocolateProgress = localP.toFixed(3);

      // Keep desktop layers strictly hidden when outside Section 03 or on mobile/tablet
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

          // Anchor to the travelling 3D product's live projected bounds while strictly
          // clamping inside Zone B's safe interior so chocolate NEVER drifts into Zone A
          // (headline), Zone C (product selector), left/right info points, or section edges.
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
            centerZoneWidthPx: centerRect ? centerRect.width : vw * 0.5,
            centerZoneHeightPx: centerRect ? centerRect.height : 520,
          });

          const bottleH = useLiveProjection ? projection.heightPx : 340;
          const bottleW = useLiveProjection ? projection.widthPx : 148;

          // 1. Main sculptural rear chocolate splash (z-15, strictly BEHIND z-20 WebGL jar & clamped within Zone B)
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

          // 2. Foreground curved dark chocolate ribbon (z-25, cradles lower outer base — strictly above Zone C!)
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

          // 3. Art-directed floating dark chocolate squares (strictly clamped within Zone B vertical bounds)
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
      className="relative scroll-mt-[56px] sm:scroll-mt-[62px] py-12 sm:py-16 lg:py-0 lg:pt-[78px] xl:pt-[86px] lg:pb-8 xl:pb-10 lg:min-h-[clamp(680px,100svh,1120px)] lg:flex lg:flex-col lg:justify-between overflow-x-clip chromatic-transition"
      style={{
        backgroundColor: theme.ingredientBg,
        color: theme.ingredientInk,
      }}
    >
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
            filter: 'drop-shadow(0 26px 34px rgba(35, 19, 15, 0.34))',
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
                    ? `brightness(${piece.depthBrightness}) drop-shadow(0 12px 18px rgba(35, 19, 15, 0.28))`
                    : 'drop-shadow(0 18px 24px rgba(35, 19, 15, 0.34))',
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
                filter: 'drop-shadow(0 8px 12px rgba(35, 19, 15, 0.3))',
              }}
            />
          </div>
        ))}
      </div>

      {/* DESKTOP LAYER 05: Selected Foreground Lower-Outer Chocolate Curve & Outer Pieces (In FRONT of z-20 3D Product, Clipped to Section 03) */}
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
            filter: 'drop-shadow(0 14px 18px rgba(35, 19, 15, 0.34))',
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
                  filter: 'drop-shadow(0 22px 28px rgba(35, 19, 15, 0.45))',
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
                filter: 'drop-shadow(0 10px 14px rgba(35, 19, 15, 0.36))',
              }}
            />
          </div>
        ))}
      </div>

      {/* LAYER 07: Three-Zone Document Flow (Zone A Header | Zone B Central Stage & 4 Info Points | Zone C Product Controls) */}
      <div className="relative lg:z-30 happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-8 xl:px-10 lg:flex-1 lg:flex lg:flex-col lg:justify-between lg:min-h-0">
        {/* ZONE A — EDITORIAL HEADER (Dedicated normal-flow block strictly above Zone B; never overlapped by product or chocolate) */}
        <header
          data-discovery-zone="header"
          data-testid="discovery-header-zone"
          className={`relative z-30 text-center w-fit max-w-[420px] xl:max-w-[460px] mx-auto space-y-1.5 pb-4 sm:pb-5 lg:pb-3 xl:pb-4 ${
            debugZones ? 'outline outline-2 outline-dashed outline-cyan-300' : ''
          }`}
        >
          <p
            className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.16em] uppercase leading-none"
            style={{ color: theme.ingredientAccent }}
          >
            <BrandText text={locale.discovery.eyebrowPrefix} /> · {productCopy.editionLabel}
          </p>
          <h2 className="font-display font-extrabold text-[clamp(1.75rem,7.2vw,2.55rem)] lg:text-[clamp(1.65rem,min(2.15vw,3.2vh),2.2rem)] leading-[1.05] tracking-[-0.03em] headline-balance">
            <span className="block">{locale.discovery.headlineLines[0]}</span>
            <span className="block">{locale.discovery.headlineLines[1]}</span>
          </h2>
          <p
            className="text-[13.5px] sm:text-sm lg:text-[12.5px] xl:text-[13.5px] leading-[1.46] max-w-[44ch] mx-auto"
            style={{ color: theme.ingredientMuted }}
          >
            {locale.discovery.subtitle}
          </p>
        </header>

        {/* ZONE B — CENTRAL CINEMATIC EXPERIENCE (Desktop: 24.5% Left Info | ~51% Dedicated Product & Chocolate Stage | 24.5% Right Info) */}
        <div
          data-discovery-zone="stage"
          className="hidden lg:grid lg:grid-cols-[minmax(232px,24.5%)_1fr_minmax(232px,24.5%)] gap-4 xl:gap-7 items-stretch flex-1 min-h-0"
        >
          {/* Left Editorial Column: 01 & 02 */}
          <div className="min-w-0 flex flex-col justify-between gap-6 xl:gap-8 py-4 xl:py-6">
            {leftPoints.map((item) => (
              <article
                key={`${activeFlavour}-${item.id}`}
                data-testid={`discovery-point-${item.number}`}
                className={`pt-3 space-y-1.5 w-full max-w-[268px] xl:max-w-[292px] ${
                  reducedMotion ? '' : 'discovery-highlight-enter'
                }`}
                style={{ borderTop: `1.5px solid ${theme.ingredientHairline}` }}
              >
                <div className="flex items-center gap-2">
                  <IngredientMarkerIcon
                    kind={item.marker}
                    color={theme.ingredientAccent}
                  />
                  <p
                    className="text-[10.5px] font-extrabold tracking-[0.14em] uppercase tabular-nums"
                    style={{ color: theme.ingredientAccent }}
                  >
                    {item.number}
                  </p>
                </div>
                <h3 className="font-display text-[17px] xl:text-[19px] font-extrabold leading-[1.16] tracking-[-0.02em] break-words">
                  {item.title}
                </h3>
                <p
                  className="text-[13px] xl:text-[13.5px] leading-[1.54] break-words"
                  style={{ color: theme.ingredientMuted }}
                >
                  {item.description}
                </p>
              </article>
            ))}
          </div>

          {/* Dedicated Measurable Central Product & Chocolate Stage (Guaranteed Usable Height — Never Crushed) */}
          <div
            ref={centerZoneRef}
            data-testid="discovery-center-zone"
            aria-hidden="true"
            className={`relative min-w-0 lg:min-h-[clamp(370px,52svh,550px)] pointer-events-none ${
              debugZones ? 'outline outline-2 outline-dashed outline-emerald-300' : ''
            }`}
          />

          {/* Right Editorial Column: 03 & 04 */}
          <div
            data-discovery-zone="right-col"
            className="min-w-0 flex flex-col justify-between gap-6 xl:gap-8 py-4 xl:py-6"
          >
            {rightPoints.map((item) => (
              <article
                key={`${activeFlavour}-${item.id}`}
                data-testid={`discovery-point-${item.number}`}
                className={`pt-3 space-y-1.5 w-full max-w-[268px] xl:max-w-[292px] ml-auto ${
                  reducedMotion ? '' : 'discovery-highlight-enter'
                }`}
                style={{ borderTop: `1.5px solid ${theme.ingredientHairline}` }}
              >
                <div className="flex items-center gap-2">
                  <IngredientMarkerIcon
                    kind={item.marker}
                    color={theme.ingredientAccent}
                  />
                  <p
                    className="text-[10.5px] font-extrabold tracking-[0.14em] uppercase tabular-nums"
                    style={{ color: theme.ingredientAccent }}
                  >
                    {item.number}
                  </p>
                </div>
                <h3 className="font-display text-[17px] xl:text-[19px] font-extrabold leading-[1.16] tracking-[-0.02em] break-words">
                  {item.title}
                </h3>
                <p
                  className="text-[13px] xl:text-[13.5px] leading-[1.54] break-words"
                  style={{ color: theme.ingredientMuted }}
                >
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* MOBILE & TABLET SEPARATELY ART-DIRECTED CHOCOLATE STAGE (z-[15] rear behind z-20 travelling 3D jar; z-[25] lower-rim ribbon in front) */}
        <div className="lg:hidden">
          <div
            ref={mobileStageRef}
            data-mobile-discovery-slot
            data-testid="discovery-mobile-chocolate-stage"
            className="relative h-[270px] min-[375px]:h-[305px] sm:h-[365px] w-full flex items-center justify-center my-2 sm:my-3 select-none"
          >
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
              className="absolute z-[15] w-[268px] min-[375px]:w-[300px] sm:w-[365px] max-w-[92%] h-auto object-contain pointer-events-none will-change-transform"
              style={{
                filter: 'drop-shadow(0 18px 24px rgba(35, 19, 15, 0.34))',
              }}
            />

            {/* Compact Rear & Foreground Chocolate Pieces (Scaled by Mobile Quality Tier) */}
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
                      filter: 'drop-shadow(0 14px 18px rgba(35, 19, 15, 0.38))',
                    }}
                  />
                </div>
              </div>
            ))}

            {/* Compact Restrained Glossy Droplets (Gated by Mobile Adaptive Quality Tier) */}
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

            {/* Instant / WebGL-Unavailable Fallback 2D Product (Zero Duplication Once Live 3D Jar Renders) */}
            {(!webglAvailable || !modelsReady) && (
              <div className="relative z-20 flex items-center justify-center h-[215px] min-[375px]:h-[240px] sm:h-[290px] pointer-events-none">
                {activeSnapshot ? (
                  <img
                    src={activeSnapshot}
                    alt={`${product.name} — ${product.subtitle}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-auto object-contain"
                    style={{
                      filter: 'drop-shadow(0 20px 28px rgba(35, 19, 15, 0.36))',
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

            {/* Compact Foreground Curved Chocolate Ribbon Hugging Lower Outer Rim (Strictly IN FRONT of z-20 Jar Base, Never Obscures Label) */}
            <div
              aria-hidden="true"
              className="absolute z-[25] bottom-0 sm:bottom-[4px] -translate-x-2 w-[158px] min-[375px]:w-[172px] sm:w-[205px] pointer-events-none"
              style={{
                filter: 'drop-shadow(0 12px 16px rgba(35, 19, 15, 0.34))',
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
        </div>

        {/* ZONE C — PRODUCT INTERACTION (Dedicated normal-flow area strictly below Zone B; never overlaid on jar) */}
        <div
          data-discovery-zone="controls"
          data-testid="discovery-controls-zone"
          className={`relative z-30 pt-5 sm:pt-6 lg:pt-3 xl:pt-4 w-full sm:w-fit max-w-full lg:max-w-[360px] mx-auto flex flex-col items-center gap-2 text-center ${
            debugZones ? 'outline outline-2 outline-dashed outline-amber-300' : ''
          }`}
        >
          <div className="flex flex-col items-center gap-0.5">
            <p className="font-display font-extrabold text-base sm:text-lg lg:text-[16px] tracking-[-0.02em]">
              {productCopy.name}
            </p>
            <p
              className="text-[12.5px] sm:text-[13px] lg:text-[12px] leading-[1.44] tracking-[0.01em] max-w-[40ch]"
              style={{ color: theme.ingredientMuted }}
            >
              {productCopy.discoveryControlsSubtitle}
            </p>
          </div>

          <div
            role="group"
            aria-label={locale.discovery.selectorGroupAria}
            className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2 sm:gap-2.5 lg:gap-2 w-full sm:w-auto pt-0.5"
          >
            {FLAVOUR_LIST.map((flavour) => {
              const selected = flavour.id === activeFlavour;
              return (
                <button
                  key={flavour.id}
                  type="button"
                  onClick={() => onSelectFlavour(flavour.id)}
                  aria-pressed={selected}
                  data-testid={`discovery-switch-${flavour.id}`}
                  className="min-h-[44px] lg:min-h-[38px] px-2.5 min-[360px]:px-4 sm:px-5 lg:px-4 text-[11px] min-[360px]:text-xs lg:text-[11px] font-bold tracking-[0.06em] sm:tracking-[0.08em] uppercase whitespace-nowrap shrink-0 chromatic-transition hover:opacity-90 cursor-pointer"
                  style={{
                    backgroundColor: selected
                      ? theme.ingredientActiveBtnBg
                      : 'transparent',
                    color: selected
                      ? theme.ingredientActiveBtnFg
                      : theme.ingredientInk,
                    border: `1.5px solid ${
                      selected
                        ? theme.ingredientActiveBtnBg
                        : theme.ingredientHairline
                    }`,
                  }}
                >
                  {flavour.indexLabel} — {flavour.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile & Tablet Clean 4-Point Product-Specific Ingredient Highlights Grid Below Stage */}
        <div className="relative z-30 lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-x-6 md:gap-x-8 gap-y-6 mt-7 sm:mt-9">
          {highlights.map((item) => (
            <article
              key={`${activeFlavour}-mobile-${item.id}`}
              data-testid={`discovery-mobile-point-${item.number}`}
              className={`min-w-0 flex flex-col gap-1.5 pt-3.5 pb-0.5 ${
                reducedMotion ? '' : 'discovery-highlight-enter'
              }`}
              style={{ borderTop: `1.5px solid ${theme.ingredientHairline}` }}
            >
              <div className="flex items-center gap-2">
                <IngredientMarkerIcon
                  kind={item.marker}
                  color={theme.ingredientAccent}
                />
                <p
                  className="text-[10.5px] font-extrabold tracking-[0.14em] uppercase tabular-nums"
                  style={{ color: theme.ingredientAccent }}
                >
                  {item.number}
                </p>
              </div>
              <h3 className="font-display text-[17.5px] sm:text-[19px] font-extrabold leading-[1.18] tracking-[-0.015em] break-words">
                {item.title}
              </h3>
              <p
                className="text-[13.5px] sm:text-[14.5px] leading-[1.56] break-words"
                style={{ color: theme.ingredientMuted }}
              >
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

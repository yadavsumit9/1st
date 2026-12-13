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
  DISCOVERY_EDITORIAL_PALETTE,
  formatDiscoveryEyebrow,
  getDiscoveryEditorialTone,
  getDiscoverySelectorSlideIndex,
  resolveDiscoveryPurchaseAction,
  type DiscoveryPurchaseIntent,
} from '../utils/chocolateDiscoveryEditorial';
import {
  DEFAULT_PACK_SIZE,
  getVariantForFlavourAndPack,
  type PackSize,
} from '../utils/productVariants';
import { formatPricePaise } from '../utils/pricing';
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
  hasExplicitPackSelection?: boolean;
  selectedPackSize?: PackSize;
  selectedQuantity?: number;
  onSelectFlavour: (id: FlavourId) => void;
  onAddToCart?: (id: FlavourId, qty: number, packSize: PackSize) => void;
  onBuyNow?: (id: FlavourId, qty: number, packSize: PackSize) => void;
  onOpenPackSelection?: (id: FlavourId) => void;
}

const MOBILE_PIECES = CHOCOLATE_PIECES.filter((p) => p.showOnMobile);
const MOBILE_DROPLETS = CHOCOLATE_DROPLETS.filter((d) => d.showOnMobile);

function IngredientMarkerIcon({
  kind,
  color = '#FFFFFF',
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
          className="shrink-0 discovery-ingredient-icon"
        >
          <rect
            x="2"
            y="2"
            width="12"
            height="12"
            rx="2"
            stroke={color}
            strokeWidth="1.45"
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
          className="shrink-0 discovery-ingredient-icon"
        >
          <polygon
            points="8,1.5 14,5 14,11 8,14.5 2,11 2,5"
            stroke={color}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="8" r="1.9" fill={color} />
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
          className="shrink-0 discovery-ingredient-icon"
        >
          <path
            d="M8 1.6L14.4 8L8 14.4L1.6 8L8 1.6Z"
            stroke={color}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M8 5L11 8L8 11L5 8L8 5Z"
            fill={color}
            fillOpacity="0.65"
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
          className="shrink-0 discovery-ingredient-icon"
        >
          <circle cx="5.6" cy="8" r="3.4" stroke={color} strokeWidth="1.4" />
          <circle cx="10.4" cy="8" r="3.4" stroke={color} strokeWidth="1.4" />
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
          className="shrink-0 discovery-ingredient-icon"
        >
          <path
            d="M8 1.8C8 1.8 13.1 7.1 13.1 10.2C13.1 12.8 10.8 14.4 8 14.4C5.2 14.4 2.9 12.8 2.9 10.2C2.9 7.1 8 1.8 8 1.8Z"
            stroke={color}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="10.1" r="1.4" fill={color} />
        </svg>
      );
  }
}

function ShoppingBagOutlineIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M4.25 6.75H15.75L16.75 16.5C16.82 17.18 16.29 17.75 15.61 17.75H4.39C3.71 17.75 3.18 17.18 3.25 16.5L4.25 6.75Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <path
        d="M7 6.75V5.5C7 3.84 8.34 2.5 10 2.5C11.66 2.5 13 3.84 13 5.5V6.75"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EditorialIngredientBlock({
  item,
  activeFlavour,
  titleColor,
  capsuleBg,
  reducedMotion,
  staggerMs,
  fromX = 0,
  testIdPrefix,
}: {
  item: ProductIngredientHighlight;
  activeFlavour: FlavourId;
  titleColor: string;
  capsuleBg: string;
  reducedMotion: boolean;
  staggerMs: number;
  fromX?: number;
  testIdPrefix: string;
}) {
  return (
    <article
      data-testid={`${testIdPrefix}-${item.number}`}
      className="discovery-ingredient-block discovery-phase-item min-w-0 flex flex-col items-start text-left"
      style={
        {
          '--disc-item-delay': `${staggerMs}ms`,
          '--disc-item-x': `${fromX}px`,
        } as CSSProperties
      }
    >
      <div
        key={`${activeFlavour}-${item.id}`}
        className={`w-full flex flex-col items-start ${
          reducedMotion ? '' : 'discovery-highlight-enter'
        }`}
      >
        {/* Small Rounded Deep Teal Identifier Capsule: [01 · Minimal White Line Icon] */}
        <div
          className="discovery-ingredient-capsule inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-white select-none"
          style={{ backgroundColor: capsuleBg }}
        >
          <span className="text-[11px] font-bold tracking-[0.12em] leading-none tabular-nums">
            {item.number}
          </span>
          <span
            aria-hidden="true"
            className="w-[3px] h-[3px] rounded-full bg-white/60 shrink-0"
          />
          <IngredientMarkerIcon kind={item.marker} color="#FFFFFF" />
        </div>

        {/* Restrained Desktop Hover Accent Rule */}
        <span
          aria-hidden="true"
          className="hidden lg:block discovery-ingredient-accent-rule h-[1.5px] w-10 mt-2.5 rounded-full"
          style={{ backgroundColor: DISCOVERY_EDITORIAL_PALETTE.peachStroke }}
        />

        {/* Editorial Serif Ingredient Title (Exact Client-Supplied Title) */}
        <h3
          className="discovery-editorial-serif discovery-ingredient-title mt-3 lg:mt-2 text-[22px] sm:text-[24px] lg:text-[22px] xl:text-[25px] font-semibold leading-[1.12] tracking-[-0.01em] break-words"
          style={{ color: titleColor }}
        >
          {item.title}
        </h3>

        {/* Exact Client-Supplied Description (Preserved Word for Word, Natural Wrapping) */}
        <p
          className="mt-1.5 text-[13.5px] sm:text-[14px] lg:text-[13px] xl:text-[13.8px] leading-[1.56] break-words"
          style={{ color: DISCOVERY_EDITORIAL_PALETTE.bodyInk }}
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
  hasExplicitPackSelection = false,
  selectedPackSize = DEFAULT_PACK_SIZE,
  selectedQuantity = 1,
  onSelectFlavour,
  onAddToCart,
  onBuyNow,
  onOpenPackSelection,
}: IngredientsOrbitProps) {
  const { locale, language } = useHappiMeLocale();
  const product = FLAVOURS[activeFlavour];
  const productCopy = locale.products[activeFlavour];
  const highlights = productCopy.discoveryHighlights;
  const leftPoints = highlights.filter(
    (pt) => pt.slot === 'upper-left' || pt.slot === 'lower-left',
  );
  const rightPoints = highlights.filter(
    (pt) => pt.slot === 'upper-right' || pt.slot === 'lower-right',
  );
  const editorialTone = getDiscoveryEditorialTone(activeFlavour);
  const slideIndex = getDiscoverySelectorSlideIndex(activeFlavour);
  const eyebrowText = formatDiscoveryEyebrow(
    locale.discovery.eyebrowPrefix,
    productCopy.editionLabel,
  );
  const activeVariant = getVariantForFlavourAndPack(
    activeFlavour,
    selectedPackSize,
  );
  const activeVariantPrice =
    activeVariant.approvedPricePaise ?? activeVariant.previewPricePaise;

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

  // Coordinated 8-phase section arrival trigger (never blocks interaction or delays content)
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
          // (headline), Zone C (controls), vertical dividers, or left/right ingredient columns.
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

          // 3. Art-directed floating dark chocolate squares (strictly clamped within Zone B bounds)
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

  const handlePurchaseTrigger = (intent: DiscoveryPurchaseIntent) => {
    const resolution = resolveDiscoveryPurchaseAction({
      intent,
      flavourId: activeFlavour,
      hasExplicitPackSelection,
      selectedPackSize,
      selectedQuantity,
    });

    if (resolution.type === 'open-pack-selection') {
      onOpenPackSelection?.(resolution.flavourId);
      return;
    }

    if (resolution.type === 'add-to-bag') {
      onAddToCart?.(resolution.flavourId, resolution.quantity, resolution.packSize);
      return;
    }

    onBuyNow?.(resolution.flavourId, resolution.quantity, resolution.packSize);
  };

  const activeSnapshot = snapshots?.[activeFlavour];
  const arrivalStateClass = reducedMotion
    ? 'discovery-reduced-motion'
    : sectionRevealed
      ? 'discovery-revealed'
      : 'discovery-waiting';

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
      data-editorial-design="variation-01"
      className={`relative scroll-mt-[56px] sm:scroll-mt-[62px] py-12 sm:py-16 lg:py-0 lg:pt-[70px] xl:pt-[74px] lg:pb-6 xl:pb-7 lg:min-h-[clamp(720px,100svh,1040px)] lg:flex lg:flex-col lg:justify-between overflow-x-clip overflow-y-clip ${arrivalStateClass}`}
      style={{
        backgroundColor: DISCOVERY_EDITORIAL_PALETTE.canvasIvory,
        color: DISCOVERY_EDITORIAL_PALETTE.darkTeal,
      }}
    >
      {/* LAYER 01: Approved Organic Editorial Corner Accents (Strictly Non-Interactive & Outside Reading Safe Zones) */}
      <div
        aria-hidden="true"
        data-testid="discovery-corner-accents"
        className="absolute inset-0 pointer-events-none select-none z-0 overflow-hidden"
      >
        {/* TOP RIGHT: Refined Peach Pink Organic Curve + Thin Decorative Curved Line */}
        <svg
          viewBox="0 0 420 360"
          fill="none"
          className="absolute top-0 right-0 w-[160px] sm:w-[240px] lg:w-[300px] xl:w-[360px] h-auto"
        >
          <path
            d="M118 0C128 74 166 132 232 164C294 194 358 206 420 258V0H118Z"
            fill={DISCOVERY_EDITORIAL_PALETTE.peachPink}
            fillOpacity="0.46"
          />
          <path
            d="M84 0C98 92 146 158 220 192C290 224 354 238 420 296"
            stroke={DISCOVERY_EDITORIAL_PALETTE.peachStroke}
            strokeWidth="1.25"
            strokeOpacity="0.72"
            strokeLinecap="round"
          />
        </svg>

        {/* BOTTOM LEFT: Sophisticated Deep Teal Organic Curve + Thin Decorative Curved Line */}
        <svg
          viewBox="0 0 420 360"
          fill="none"
          className="absolute bottom-0 left-0 w-[165px] sm:w-[245px] lg:w-[310px] xl:w-[375px] h-auto"
        >
          <path
            d="M0 108C66 144 134 158 194 196C256 236 292 292 312 360H0V108Z"
            fill={DISCOVERY_EDITORIAL_PALETTE.deepTeal}
            fillOpacity="0.22"
          />
          <path
            d="M0 74C78 112 152 130 218 174C284 218 326 282 348 360"
            stroke={DISCOVERY_EDITORIAL_PALETTE.deepTeal}
            strokeWidth="1.25"
            strokeOpacity="0.42"
            strokeLinecap="round"
          />
        </svg>
      </div>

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
            filter: 'drop-shadow(0 24px 32px rgba(45, 25, 18, 0.24))',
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
                    ? `brightness(${piece.depthBrightness}) drop-shadow(0 12px 18px rgba(45, 25, 18, 0.22))`
                    : 'drop-shadow(0 16px 22px rgba(45, 25, 18, 0.28))',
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
                filter: 'drop-shadow(0 8px 12px rgba(45, 25, 18, 0.24))',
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
            filter: 'drop-shadow(0 14px 18px rgba(45, 25, 18, 0.28))',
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
                  filter: 'drop-shadow(0 20px 26px rgba(45, 25, 18, 0.34))',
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
                filter: 'drop-shadow(0 10px 14px rgba(45, 25, 18, 0.28))',
              }}
            />
          </div>
        ))}
      </div>

      {/* LAYER 07: Three-Zone Document Flow (Zone A Editorial Header | Zone B 3-Col Stage | Zone C Summary & Controls) */}
      <div className="relative lg:z-30 happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-8 xl:px-10 lg:flex-1 lg:flex lg:flex-col lg:justify-between lg:min-h-0">
        {/* ZONE A — EDITORIAL HEADER (Dedicated normal-flow block strictly above Zone B) */}
        <header
          data-discovery-zone="header"
          data-testid="discovery-header-zone"
          className={`relative z-30 text-center w-full max-w-[700px] mx-auto pb-4 sm:pb-6 lg:pb-2 xl:pb-3 ${
            debugZones ? 'outline outline-2 outline-dashed outline-cyan-300' : ''
          }`}
        >
          {/* Phase 01: Eyebrow Framed by Thin Decorative Horizontal Lines */}
          <div className="discovery-phase-eyebrow flex items-center justify-center gap-3 sm:gap-4 mb-2 sm:mb-2.5 lg:mb-1.5">
            <span
              aria-hidden="true"
              className="discovery-eyebrow-rule h-[1px] w-7 sm:w-12 lg:w-16 origin-right shrink-0"
              style={{ backgroundColor: editorialTone.eyebrowRuleColor }}
            />
            <p
              data-testid="discovery-eyebrow"
              className="text-[10px] sm:text-[11px] font-bold tracking-[0.16em] sm:tracking-[0.18em] uppercase leading-snug"
              style={{ color: DISCOVERY_EDITORIAL_PALETTE.deepTeal }}
            >
              <BrandText text={eyebrowText} />
            </p>
            <span
              aria-hidden="true"
              className="discovery-eyebrow-rule h-[1px] w-7 sm:w-12 lg:w-16 origin-left shrink-0"
              style={{ backgroundColor: editorialTone.eyebrowRuleColor }}
            />
          </div>

          {/* Phases 02 & 03: Editorial Serif Headline + Refined Italic Emphasis + Animated Peach Pink Underline */}
          <h2
            className="discovery-editorial-serif text-[clamp(2.05rem,8.4vw,2.95rem)] lg:text-[clamp(2.25rem,min(3vw,4.5vh),3.2rem)] leading-[1.03] tracking-[-0.015em] headline-balance"
            style={{ color: DISCOVERY_EDITORIAL_PALETTE.deepTeal }}
          >
            <span className="block overflow-hidden pb-0.5">
              <span className="block discovery-mask-line-1 font-semibold">
                {locale.discovery.headlineLines[0]}
              </span>
            </span>
            <span className="block overflow-hidden pb-2">
              <span className="inline-block relative discovery-mask-line-2 italic font-medium">
                {locale.discovery.headlineLines[1]}
                {/* Hand-Drawn-Style Peach Pink Underline Beneath Meaningful Phrase */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 320 14"
                  fill="none"
                  preserveAspectRatio="none"
                  className="absolute left-0 -bottom-1.5 w-full h-[9px] sm:h-[11px] pointer-events-none"
                >
                  <path
                    d="M4 9.5C72 3.2 184 2.4 316 8.2"
                    stroke={DISCOVERY_EDITORIAL_PALETTE.peachPink}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    className="discovery-underline-path"
                  />
                </svg>
              </span>
            </span>
          </h2>

          {/* Supporting Description */}
          <p
            className="discovery-phase-subtitle mt-1.5 sm:mt-2 lg:mt-1 text-[13.5px] sm:text-[14.5px] lg:text-[13.5px] xl:text-[14px] leading-[1.48] max-w-[60ch] mx-auto"
            style={{ color: DISCOVERY_EDITORIAL_PALETTE.subtitleInk }}
          >
            {locale.discovery.subtitle}
          </p>
        </header>

        {/* ZONE B — DESKTOP 3-COLUMN SYMMETRICAL EDITORIAL COMPOSITION (~26% Left | ~48% Center Stage | ~26% Right) */}
        <div
          data-discovery-zone="stage"
          className="hidden lg:grid lg:grid-cols-[minmax(250px,26%)_1fr_minmax(250px,26%)] gap-5 xl:gap-8 items-stretch flex-1 min-h-0 max-w-[1340px] w-full mx-auto"
        >
          {/* LEFT EDITORIAL COLUMN: Ingredients 01 & 02 + Symmetrical Architectural Vertical & Horizontal Dividers */}
          <div className="relative min-w-0 pr-6 xl:pr-8 py-2 xl:py-3 flex flex-col justify-center">
            {/* Architectural Vertical Divider on Inner Edge (Strictly Outside Center Bottle Safe Zone) */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute top-2 bottom-2 right-0 flex flex-col items-center justify-between"
            >
              <span
                className="discovery-divider-dot w-[6px] h-[6px] rounded-full shrink-0 -translate-x-[2.5px]"
                style={{ backgroundColor: editorialTone.activeDotColor }}
              />
              <span
                className="discovery-divider-v flex-1 w-[1px] origin-top"
                style={{ backgroundColor: DISCOVERY_EDITORIAL_PALETTE.dividerLine }}
              />
              <span
                className="discovery-divider-dot w-[6px] h-[6px] rounded-full shrink-0 -translate-x-[2.5px]"
                style={{ backgroundColor: editorialTone.activeDotColor }}
              />
            </div>

            <div className="grid grid-rows-[1fr_auto_1fr] items-center gap-y-4 xl:gap-y-5 h-full w-full max-w-[296px]">
              <div className="flex flex-col justify-center">
                {leftPoints[0] && (
                  <EditorialIngredientBlock
                    item={leftPoints[0]}
                    activeFlavour={activeFlavour}
                    titleColor={editorialTone.titleColor}
                    capsuleBg={editorialTone.capsuleBg}
                    reducedMotion={reducedMotion}
                    staggerMs={260}
                    fromX={-10}
                    testIdPrefix="discovery-point"
                  />
                )}
              </div>

              {/* Delicate Horizontal Divider + Peach Pink T-Junction Accent (Locked to Exact Midpoint) */}
              <div
                aria-hidden="true"
                className="relative flex items-center pointer-events-none select-none -mr-6 xl:-mr-8"
              >
                <span
                  className="discovery-divider-h block h-[1px] flex-1 origin-left"
                  style={{
                    backgroundColor: DISCOVERY_EDITORIAL_PALETTE.dividerHorizontal,
                  }}
                />
                <span
                  className="discovery-divider-dot w-[7px] h-[7px] rounded-full shrink-0 translate-x-[3px]"
                  style={{ backgroundColor: editorialTone.activeDotColor }}
                />
              </div>

              <div className="flex flex-col justify-center">
                {leftPoints[1] && (
                  <EditorialIngredientBlock
                    item={leftPoints[1]}
                    activeFlavour={activeFlavour}
                    titleColor={editorialTone.titleColor}
                    capsuleBg={editorialTone.capsuleBg}
                    reducedMotion={reducedMotion}
                    staggerMs={340}
                    fromX={-10}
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
            className={`relative min-w-0 lg:min-h-[clamp(330px,42svh,475px)] pointer-events-none flex items-end justify-center ${
              debugZones ? 'outline outline-2 outline-dashed outline-emerald-300' : ''
            }`}
          >
            {/* Subtle Art-Directed Contact Shadow Anchoring Bottle onto Warm Ivory Canvas */}
            <div
              className="w-[180px] xl:w-[215px] h-[22px] rounded-full mb-3 opacity-50"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(61, 34, 27, 0.22) 0%, rgba(61, 34, 27, 0.06) 56%, rgba(61, 34, 27, 0) 100%)',
              }}
            />
          </div>

          {/* RIGHT EDITORIAL COLUMN: Ingredients 03 & 04 + Mirror-Symmetrical Architectural Dividers */}
          <div
            data-discovery-zone="right-col"
            className="relative min-w-0 pl-6 xl:pl-8 py-2 xl:py-3 flex flex-col justify-center"
          >
            {/* Architectural Vertical Divider on Inner Edge (Strictly Outside Center Bottle Safe Zone) */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute top-2 bottom-2 left-0 flex flex-col items-center justify-between"
            >
              <span
                className="discovery-divider-dot w-[6px] h-[6px] rounded-full shrink-0 translate-x-[2.5px]"
                style={{ backgroundColor: editorialTone.activeDotColor }}
              />
              <span
                className="discovery-divider-v flex-1 w-[1px] origin-top"
                style={{ backgroundColor: DISCOVERY_EDITORIAL_PALETTE.dividerLine }}
              />
              <span
                className="discovery-divider-dot w-[6px] h-[6px] rounded-full shrink-0 translate-x-[2.5px]"
                style={{ backgroundColor: editorialTone.activeDotColor }}
              />
            </div>

            <div className="grid grid-rows-[1fr_auto_1fr] items-center gap-y-4 xl:gap-y-5 h-full w-full max-w-[296px] ml-auto">
              <div className="flex flex-col justify-center">
                {rightPoints[0] && (
                  <EditorialIngredientBlock
                    item={rightPoints[0]}
                    activeFlavour={activeFlavour}
                    titleColor={editorialTone.titleColor}
                    capsuleBg={editorialTone.capsuleBg}
                    reducedMotion={reducedMotion}
                    staggerMs={300}
                    fromX={10}
                    testIdPrefix="discovery-point"
                  />
                )}
              </div>

              {/* Delicate Horizontal Divider + Peach Pink T-Junction Accent (Locked to Exact Midpoint) */}
              <div
                aria-hidden="true"
                className="relative flex items-center pointer-events-none select-none -ml-6 xl:-ml-8"
              >
                <span
                  className="discovery-divider-dot w-[7px] h-[7px] rounded-full shrink-0 -translate-x-[3px]"
                  style={{ backgroundColor: editorialTone.activeDotColor }}
                />
                <span
                  className="discovery-divider-h block h-[1px] flex-1 origin-right"
                  style={{
                    backgroundColor: DISCOVERY_EDITORIAL_PALETTE.dividerHorizontal,
                  }}
                />
              </div>

              <div className="flex flex-col justify-center">
                {rightPoints[1] && (
                  <EditorialIngredientBlock
                    item={rightPoints[1]}
                    activeFlavour={activeFlavour}
                    titleColor={editorialTone.titleColor}
                    capsuleBg={editorialTone.capsuleBg}
                    reducedMotion={reducedMotion}
                    staggerMs={380}
                    fromX={10}
                    testIdPrefix="discovery-point"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* MOBILE & TABLET STEP 04: Dedicated Separately Art-Directed Central Chocolate & Bottle Stage */}
        <div className="lg:hidden">
          <div
            ref={mobileStageRef}
            data-mobile-discovery-slot
            data-testid="discovery-mobile-chocolate-stage"
            className="relative h-[275px] min-[375px]:h-[310px] sm:h-[370px] w-full flex items-center justify-center my-2 sm:my-3 select-none"
          >
            {/* Subtle Warm Ivory Contact Shadow */}
            <div
              aria-hidden="true"
              className="absolute bottom-3 w-[150px] sm:w-[190px] h-[20px] rounded-full pointer-events-none z-[10]"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(61, 34, 27, 0.22) 0%, rgba(61, 34, 27, 0) 75%)',
              }}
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
                filter: 'drop-shadow(0 16px 22px rgba(45, 25, 18, 0.26))',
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
                      filter: 'drop-shadow(0 12px 16px rgba(45, 25, 18, 0.3))',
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
                      filter: 'drop-shadow(0 18px 26px rgba(45, 25, 18, 0.28))',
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
                filter: 'drop-shadow(0 12px 16px rgba(45, 25, 18, 0.28))',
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

        {/* ZONE C — CENTRAL PRODUCT SUMMARY, SEGMENTED SWITCHER, MOBILE INGREDIENTS & PURCHASING CONTROLS */}
        <div
          data-discovery-zone="controls"
          data-testid="discovery-controls-zone"
          className={`discovery-phase-controls relative z-30 pt-4 sm:pt-5 lg:pt-1.5 xl:pt-2 w-full max-w-[560px] mx-auto flex flex-col items-center text-center ${
            debugZones ? 'outline outline-2 outline-dashed outline-amber-300' : ''
          }`}
        >
          {/* Steps 05 & 06: Active Product Name (Editorial Serif) & Verified Summary */}
          <div
            key={`summary-${activeFlavour}`}
            className={`order-1 flex flex-col items-center gap-0.5 ${
              reducedMotion ? '' : 'discovery-highlight-enter'
            }`}
          >
            <h3
              data-testid="discovery-product-name"
              className="discovery-editorial-serif font-semibold text-[26px] sm:text-[28px] lg:text-[25px] xl:text-[28px] leading-[1.08] tracking-[-0.01em]"
              style={{ color: editorialTone.productNameColor }}
            >
              {productCopy.name}
            </h3>
            <p
              data-testid="discovery-product-summary"
              className="text-[13px] sm:text-[13.5px] lg:text-[12.8px] leading-[1.46] max-w-[54ch]"
              style={{ color: DISCOVERY_EDITORIAL_PALETTE.subtitleInk }}
            >
              {productCopy.discoveryControlsSubtitle}
            </p>
          </div>

          {/* Step 07: Unified Pill-Shaped Segmented Product Switcher (Smoothly Sliding Deep Teal Active Pill) */}
          <div className="order-2 mt-4 lg:mt-2.5 w-full flex justify-center">
            <div
              role="group"
              aria-label={locale.discovery.selectorGroupAria}
              data-testid="discovery-segmented-switcher"
              className="relative inline-grid grid-cols-2 items-center p-1 rounded-full border-[1.5px] w-full max-w-[368px] sm:w-[376px]"
              style={{
                backgroundColor: DISCOVERY_EDITORIAL_PALETTE.capsuleIvory,
                borderColor: DISCOVERY_EDITORIAL_PALETTE.deepTeal,
              }}
            >
              {/* Smoothly Sliding Deep Teal Active Pill Background (300ms ease-out) */}
              <span
                aria-hidden="true"
                className="discovery-pill-slider pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full"
                style={{
                  backgroundColor: DISCOVERY_EDITORIAL_PALETTE.deepTeal,
                  transform: `translate3d(${slideIndex * 100}%, 0, 0)`,
                }}
              />
              {FLAVOUR_LIST.map((flavour) => {
                const selected = flavour.id === activeFlavour;
                return (
                  <button
                    key={flavour.id}
                    type="button"
                    onClick={() => onSelectFlavour(flavour.id)}
                    aria-pressed={selected}
                    data-testid={`discovery-switch-${flavour.id}`}
                    className="relative z-10 min-h-[44px] lg:min-h-[38px] px-2.5 min-[360px]:px-3.5 sm:px-4 rounded-full text-[10.5px] min-[360px]:text-[11px] sm:text-[11.5px] font-bold tracking-[0.07em] sm:tracking-[0.09em] uppercase whitespace-nowrap transition-colors duration-200 cursor-pointer flex items-center justify-center"
                    style={{
                      color: selected
                        ? '#FFFFFF'
                        : DISCOVERY_EDITORIAL_PALETTE.deepTeal,
                    }}
                  >
                    {flavour.indexLabel} — {flavour.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile & Tablet Step 08: Dedicated Editorial Four Ingredient Blocks (Single-Col Narrow Phone -> 2-Col Tablet) */}
          <div className="order-3 lg:hidden w-full mt-7 sm:mt-8 text-left">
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
                    borderColor: DISCOVERY_EDITORIAL_PALETTE.dividerHorizontal,
                  }}
                >
                  <EditorialIngredientBlock
                    item={item}
                    activeFlavour={activeFlavour}
                    titleColor={editorialTone.titleColor}
                    capsuleBg={editorialTone.capsuleBg}
                    reducedMotion={reducedMotion}
                    staggerMs={120 + idx * 60}
                    testIdPrefix="discovery-mobile-point"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Step 09 (Mobile) / Bottom Row (Desktop): Matching Rounded Capsule Purchasing Buttons */}
          <div className="order-4 mt-7 sm:mt-8 lg:mt-2.5 w-full flex flex-col items-center gap-1.5">
            <div className="flex flex-col min-[360px]:flex-row items-stretch min-[360px]:items-center justify-center gap-2.5 sm:gap-3 w-full max-w-[368px] sm:max-w-none sm:w-auto">
              <button
                type="button"
                onClick={() => handlePurchaseTrigger('add-to-bag')}
                data-testid="discovery-add-to-bag"
                aria-label={
                  hasExplicitPackSelection
                    ? `${locale.collection.addToBagPrefix} — ${productCopy.name} (${activeVariant.packSize} Bites)`
                    : `${locale.collection.addToBagPrefix} — ${productCopy.name} (${language === 'hi' ? 'पैक चुनें' : 'Select pack size'})`
                }
                className="min-h-[46px] lg:min-h-[42px] flex-1 sm:flex-initial sm:min-w-[164px] px-5 sm:px-7 rounded-full border-[1.5px] inline-flex items-center justify-center gap-2 text-[12.5px] sm:text-[13px] font-bold tracking-[0.03em] whitespace-nowrap transition-all duration-200 hover:bg-[#0B6477]/8 active:scale-[0.98] cursor-pointer"
                style={{
                  borderColor: DISCOVERY_EDITORIAL_PALETTE.deepTeal,
                  backgroundColor: DISCOVERY_EDITORIAL_PALETTE.capsuleIvory,
                  color: DISCOVERY_EDITORIAL_PALETTE.deepTeal,
                }}
              >
                <ShoppingBagOutlineIcon />
                <span>{locale.collection.addToBagPrefix}</span>
              </button>

              <button
                type="button"
                onClick={() => handlePurchaseTrigger('buy-now')}
                data-testid="discovery-buy-now"
                aria-label={
                  hasExplicitPackSelection
                    ? `${locale.hero.buyNowPrefix} — ${productCopy.name} (${activeVariant.packSize} Bites)`
                    : `${locale.hero.buyNowPrefix} — ${productCopy.name} (${language === 'hi' ? 'पैक चुनें' : 'Select pack size'})`
                }
                className="discovery-buy-btn min-h-[46px] lg:min-h-[42px] flex-1 sm:flex-initial sm:min-w-[164px] px-5 sm:px-7 rounded-full border-[1.5px] inline-flex items-center justify-center gap-2 text-[12.5px] sm:text-[13px] font-bold tracking-[0.03em] text-white whitespace-nowrap transition-all duration-200 hover:brightness-95 active:scale-[0.98] cursor-pointer"
                style={{
                  borderColor: DISCOVERY_EDITORIAL_PALETTE.deepTeal,
                  backgroundColor: DISCOVERY_EDITORIAL_PALETTE.deepTeal,
                  boxShadow: '0 10px 22px -12px rgba(7, 61, 73, 0.52)',
                }}
              >
                <span>{locale.hero.buyNowPrefix}</span>
                <span aria-hidden="true" className="discovery-cta-arrow text-[14px] leading-none">
                  →
                </span>
              </button>
            </div>

            {hasExplicitPackSelection && activeVariantPrice !== null && (
              <p
                data-testid="discovery-selected-variant-cue"
                className="text-[11.5px] font-medium tracking-[0.02em]"
                style={{ color: DISCOVERY_EDITORIAL_PALETTE.subtitleInk }}
              >
                {activeVariant.packSize} {language === 'hi' ? 'बाइट्स' : 'Bites'} ·{' '}
                {language === 'hi' ? activeVariant.packNameHi : activeVariant.packName} ·{' '}
                {formatPricePaise(activeVariantPrice)}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

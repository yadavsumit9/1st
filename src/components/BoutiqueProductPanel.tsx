import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import type { FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { formatStartingPrice } from '../utils/pricing';
import {
  calculateVariantLineTotalPaise,
  calculateVariantTotalBites,
  formatVariantLineTotal,
  formatVariantUnitPrice,
  getBoutiqueSectionCopy,
  getVariantsForFlavour,
  PACK_SIZES,
  type PackSize,
  type ProductVariantRecord,
} from '../utils/productVariants';
import { BottleFallbackSvg } from './BottleFallbackSvg';

interface BoutiqueProductPanelProps {
  flavourId: FlavourId;
  selectedPackSize: PackSize;
  packQuantity: number;
  isActiveFlavour: boolean;
  bottleOpacity: number;
  snapshotUrl: string | null;
  sectionInView: boolean;
  reducedMotion: boolean;
  worldIndex: number;
  onSelectFlavour: (id: FlavourId) => void;
  onSelectPackSize: (flavourId: FlavourId, packSize: PackSize) => void;
  onChangeQuantity: (flavourId: FlavourId, qty: number) => void;
  onAddToCart: (flavourId: FlavourId, quantity: number, packSize: PackSize) => void;
  onBuyNow: (flavourId: FlavourId, quantity: number, packSize: PackSize) => void;
  onExploreDetails: (flavourId: FlavourId, packSize: PackSize) => void;
}

const WORLD_PALETTES = {
  bergamot: {
    panelBg: 'linear-gradient(158deg, #0D7287 0%, #0B6477 44%, #073D49 84%, #052D36 100%)',
    panelBorder: 'rgba(101, 196, 207, 0.24)',
    inkPrimary: '#FFFFFF',
    inkMuted: '#DDF0F3',
    inkSoft: '#A8E6ED',
    decorativeWord: 'rgba(229, 243, 245, 0.11)',
    stageSpotlight:
      'radial-gradient(62% 62% at 50% 48%, rgba(101, 196, 207, 0.26) 0%, rgba(22, 137, 155, 0.10) 48%, rgba(5, 45, 54, 0) 100%)',
    stageShadow: 'rgba(3, 22, 28, 0.48)',
    selectorTrackBg: 'rgba(5, 45, 54, 0.44)',
    selectorTrackBorder: 'rgba(101, 196, 207, 0.28)',
    selectorActiveBg: '#FFFFFF',
    selectorActiveInk: '#052D36',
    selectorActiveSub: '#0B6477',
    selectorActiveDot: '#16899B',
    selectorInactiveInk: '#E5F3F5',
    selectorInactiveSub: 'rgba(229, 243, 245, 0.76)',
    taglineSurfaceBg: 'rgba(5, 45, 54, 0.30)',
    taglineSurfaceBorder: 'rgba(101, 196, 207, 0.22)',
    qtyBg: 'rgba(5, 45, 54, 0.44)',
    qtyBorder: 'rgba(101, 196, 207, 0.32)',
    primaryBtnBg: '#FFFFFF',
    primaryBtnFg: '#052D36',
    primaryBtnArrowBg: '#E5F3F5',
    primaryBtnArrowFg: '#073D49',
    secondaryBtnBg: 'rgba(5, 45, 54, 0.48)',
    secondaryBtnFg: '#FFFFFF',
    secondaryBtnBorder: 'rgba(168, 230, 237, 0.42)',
    tertiaryLinkInk: '#E5F3F5',
    cueBg: 'rgba(5, 45, 54, 0.62)',
    cueBorder: 'rgba(168, 230, 237, 0.36)',
    cueInk: '#FFFFFF',
    divider: 'rgba(229, 243, 245, 0.16)',
  },
  fig: {
    panelBg: 'linear-gradient(158deg, #FBD3CC 0%, #F7B5AD 46%, #EE9F96 86%, #E59087 100%)',
    panelBorder: 'rgba(99, 46, 54, 0.18)',
    inkPrimary: '#482128',
    inkMuted: '#632E36',
    inkSoft: '#632E36',
    decorativeWord: 'rgba(99, 46, 54, 0.10)',
    stageSpotlight:
      'radial-gradient(62% 62% at 50% 48%, rgba(255, 246, 243, 0.62) 0%, rgba(250, 213, 207, 0.24) 48%, rgba(217, 130, 125, 0) 100%)',
    stageShadow: 'rgba(72, 33, 40, 0.26)',
    selectorTrackBg: 'rgba(255, 240, 235, 0.56)',
    selectorTrackBorder: 'rgba(99, 46, 54, 0.20)',
    selectorActiveBg: '#482128',
    selectorActiveInk: '#FFFFFF',
    selectorActiveSub: '#FAD5CF',
    selectorActiveDot: '#F7B5AD',
    selectorInactiveInk: '#482128',
    selectorInactiveSub: '#632E36',
    taglineSurfaceBg: 'rgba(255, 240, 235, 0.46)',
    taglineSurfaceBorder: 'rgba(99, 46, 54, 0.16)',
    qtyBg: 'rgba(255, 240, 235, 0.62)',
    qtyBorder: 'rgba(99, 46, 54, 0.24)',
    primaryBtnBg: '#482128',
    primaryBtnFg: '#FFFFFF',
    primaryBtnArrowBg: 'rgba(255, 240, 235, 0.16)',
    primaryBtnArrowFg: '#FFFFFF',
    secondaryBtnBg: 'rgba(255, 240, 235, 0.68)',
    secondaryBtnFg: '#482128',
    secondaryBtnBorder: 'rgba(72, 33, 40, 0.28)',
    tertiaryLinkInk: '#482128',
    cueBg: 'rgba(72, 33, 40, 0.80)',
    cueBorder: 'rgba(255, 240, 235, 0.34)',
    cueInk: '#FFFFFF',
    divider: 'rgba(99, 46, 54, 0.16)',
  },
} as const;

export function BoutiqueProductPanel({
  flavourId,
  selectedPackSize,
  packQuantity,
  isActiveFlavour,
  bottleOpacity,
  snapshotUrl,
  sectionInView,
  reducedMotion,
  worldIndex,
  onSelectFlavour,
  onSelectPackSize,
  onChangeQuantity,
  onAddToCart,
  onBuyNow,
  onExploreDetails,
}: BoutiqueProductPanelProps) {
  const { language } = useHappiMeLocale();
  const isHindi = language === 'hi';
  const copy = useMemo(() => getBoutiqueSectionCopy(language), [language]);
  const worldCopy = copy.worlds[flavourId];
  const palette = WORLD_PALETTES[flavourId];
  const isCalm = flavourId === 'bergamot';

  const variants = useMemo(() => getVariantsForFlavour(flavourId), [flavourId]);
  const activeIndex = Math.max(
    0,
    PACK_SIZES.indexOf(selectedPackSize),
  );
  const activeVariant: ProductVariantRecord =
    variants[activeIndex] ?? variants[2];

  const [addedFeedback, setAddedFeedback] = useState(false);
  const addedTimerRef = useRef<number | null>(null);
  const stageTiltRef = useRef<HTMLDivElement>(null);
  const tiltRafRef = useRef<number | null>(null);
  const pendingTiltRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
      if (tiltRafRef.current !== null) {
        window.cancelAnimationFrame(tiltRafRef.current);
      }
    };
  }, []);

  // Reset confirmation checkmark cleanly if customer switches pack size
  useEffect(() => {
    setAddedFeedback(false);
  }, [selectedPackSize]);

  const handleStagePointerMove = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      if (reducedMotion || !sectionInView || e.pointerType !== 'mouse') return;
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      pendingTiltRef.current = {
        x: Number((nx * 3.8).toFixed(2)),
        y: Number((-ny * 3.2).toFixed(2)),
      };
      if (tiltRafRef.current === null) {
        tiltRafRef.current = window.requestAnimationFrame(() => {
          tiltRafRef.current = null;
          const el = stageTiltRef.current;
          if (!el) return;
          el.style.setProperty('--boutique-tilt-x', `${pendingTiltRef.current.x}deg`);
          el.style.setProperty('--boutique-tilt-y', `${pendingTiltRef.current.y}deg`);
        });
      }
    },
    [reducedMotion, sectionInView],
  );

  const handleStagePointerLeave = useCallback(() => {
    const el = stageTiltRef.current;
    if (!el) return;
    el.style.setProperty('--boutique-tilt-x', '0deg');
    el.style.setProperty('--boutique-tilt-y', '0deg');
  }, []);

  const unitPriceDisplay = formatVariantUnitPrice(
    activeVariant.variantId,
    language,
  );
  const lineTotalPaise = calculateVariantLineTotalPaise(
    activeVariant.variantId,
    packQuantity,
  );
  const lineTotalDisplay = formatVariantLineTotal(
    activeVariant.variantId,
    packQuantity,
    language,
  );
  const totalIndividualBites = calculateVariantTotalBites(
    activeVariant.variantId,
    packQuantity,
  );

  const canPurchase = activeVariant.purchaseEligible && lineTotalPaise !== null;

  const handleAddClick = () => {
    onSelectFlavour(flavourId);
    if (!canPurchase) return;
    onAddToCart(flavourId, packQuantity, selectedPackSize);
    setAddedFeedback(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
    }, 1600);
  };

  const handleBuyNowClick = () => {
    onSelectFlavour(flavourId);
    if (!canPurchase) return;
    onBuyNow(flavourId, packQuantity, selectedPackSize);
  };

  const variant10 = variants[0];
  const variant15 = variants[1];
  const variant28 = variants[2];
  const jarImageSrc15 = snapshotUrl ?? variant15.assets.primaryAsset;
  const jarImageSrc = snapshotUrl ?? variant28.assets.primaryAsset;

  const jarHandoffOpacity15 =
    selectedPackSize === 15 && isActiveFlavour ? bottleOpacity : 1;
  const jarHandoffOpacity =
    selectedPackSize === 28 && isActiveFlavour ? bottleOpacity : 1;

  const motionPausedClass =
    !sectionInView || reducedMotion ? 'boutique-motion-paused' : '';

  const worldDelayStyle = {
    '--boutique-world-delay': `${worldIndex * 110}ms`,
    background: palette.panelBg,
    borderColor: palette.panelBorder,
    color: palette.inkPrimary,
  } as CSSProperties;

  return (
    <article
      data-testid={`boutique-world-${flavourId}`}
      data-product-world={isCalm ? 'calm' : 'period'}
      data-selected-pack={selectedPackSize}
      data-variant-id={activeVariant.variantId}
      onFocus={() => onSelectFlavour(flavourId)}
      onPointerDown={() => onSelectFlavour(flavourId)}
      className={`boutique-panel boutique-world-reveal relative overflow-hidden rounded-[28px] sm:rounded-[32px] border flex flex-col justify-between ${motionPausedClass}`}
      style={worldDelayStyle}
    >
      {/* Subtle Studio Directional Ambient Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: palette.stageSpotlight }}
      />

      <div className="relative z-10 boutique-panel-pad flex-1 flex flex-col gap-6 sm:gap-7">
        {/* ================================================================
            ZONE A — EDITORIAL PRODUCT IDENTITY
           ================================================================ */}
        <header className="space-y-3 sm:space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <p
              className="text-[10px] sm:text-[11.5px] font-extrabold tracking-[0.12em] sm:tracking-[0.16em] uppercase leading-tight"
              style={{ color: palette.inkSoft }}
            >
              {worldCopy.worldNumber} / {worldCopy.campaignLabel}
            </p>
            <span
              data-testid={`boutique-starting-price-${flavourId}`}
              className="text-[10.5px] sm:text-[11.5px] font-extrabold tracking-[0.08em] uppercase tabular-nums opacity-95 whitespace-nowrap shrink-0"
              style={{ color: palette.inkPrimary }}
            >
              {isHindi
                ? `${formatStartingPrice(flavourId)} से`
                : `From ${formatStartingPrice(flavourId)}`}
            </span>
          </div>

          <div className="space-y-2">
            <h3
              data-testid={`boutique-product-name-${flavourId}`}
              className="font-display font-extrabold text-[clamp(1.85rem,6.5vw,2.65rem)] leading-[0.98] tracking-[-0.03em]"
            >
              {worldCopy.productName}
            </h3>

            <p className="font-display font-bold text-[clamp(1.12rem,3.6vw,1.38rem)] leading-[1.22] tracking-[-0.015em] [text-wrap:balance]">
              <span className="block">{worldCopy.hookLines[0]}</span>
              <span className="block opacity-95">{worldCopy.hookLines[1]}</span>
            </p>

            <p
              className="text-[14px] sm:text-[14.5px] leading-[1.55] max-w-[44ch]"
              style={{ color: palette.inkMuted }}
            >
              {worldCopy.supportingTagline}
            </p>
          </div>
        </header>

        {/* ================================================================
            ZONE B — IMMERSIVE FLOATING PRODUCT STAGE (~48–52% visual presence)
           ================================================================ */}
        <div
          data-collection-anchor={flavourId}
          className="relative flex flex-col"
        >
          <button
            type="button"
            data-testid={`boutique-stage-trigger-${flavourId}`}
            onClick={() => onExploreDetails(flavourId, selectedPackSize)}
            onPointerMove={handleStagePointerMove}
            onPointerLeave={handleStagePointerLeave}
            aria-label={`${copy.exploreDetailsLabel} — ${worldCopy.productName}, ${selectedPackSize} ${copy.individualBitesLabel}`}
            className="boutique-stage-trigger group relative w-full aspect-[4/3.45] sm:aspect-[16/12.2] min-h-[268px] sm:min-h-[320px] lg:min-h-[350px] flex items-center justify-center overflow-hidden rounded-[22px] cursor-pointer text-left focus-visible:outline-2"
            style={{
              backgroundColor: isCalm
                ? 'rgba(5, 45, 54, 0.20)'
                : 'rgba(255, 240, 235, 0.24)',
              border: `1px solid ${palette.divider}`,
            }}
          >
            {/* Subtle Decorative Product World Wordmark Behind Packaging */}
            <span
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-display font-extrabold uppercase tracking-[-0.04em] leading-none"
              style={{
                fontSize: 'clamp(4.2rem, 16cqi, 8.6rem)',
                color: palette.decorativeWord,
              }}
            >
              {worldCopy.decorativeWord}
            </span>

            {/* Soft Environmental Floating Shadow (Zero Stone Platforms) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[6%] left-1/2 -translate-x-1/2 w-[58%] h-7 rounded-full blur-2xl"
              style={{ backgroundColor: palette.stageShadow }}
            />

            {/* Pointer-Responsive Floating Composition Rig */}
            <div
              ref={stageTiltRef}
              className="boutique-stage-tilt relative w-full h-full"
            >
              {/* ------------------------------------------------------------
                  PACK 01: 10-BITE TRIAL PACK (Authentic Resealable Pouch)
                 ------------------------------------------------------------ */}
              <div
                data-testid={`boutique-pack-visual-${flavourId}-10`}
                data-active={selectedPackSize === 10 ? 'true' : 'false'}
                className="boutique-pack-layer flex items-center justify-center"
              >
                {/* Restrained Floating Dark Chocolate — Upper Left */}
                <img
                  src={variant10.assets.chocolateLeft}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-a pointer-events-none select-none absolute left-[11%] top-[16%] w-[15%] max-w-[82px] h-auto object-contain opacity-90 drop-shadow-[0_14px_18px_rgba(0,0,0,0.28)]"
                  style={{ transform: 'rotate(-16deg)' }}
                />

                {/* Restrained Floating Dark Chocolate — Lower Right Rear */}
                <img
                  src={variant10.assets.chocolateForeground}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-b pointer-events-none select-none absolute right-[11%] top-[24%] w-[14%] max-w-[74px] h-auto object-contain opacity-90 drop-shadow-[0_14px_18px_rgba(0,0,0,0.28)]"
                  style={{ transform: 'rotate(12deg)' }}
                />

                {/* Hero Authentic 10-Bite Resealable Pouch */}
                <div className="boutique-float-hero relative z-10 h-[78%] flex items-center justify-center">
                  <img
                    src={variant10.assets.primaryAsset}
                    alt={`${worldCopy.productName} — 10 Bites Trial Pack resealable pouch`}
                    decoding="async"
                    className="h-full w-auto max-w-full object-contain drop-shadow-[0_24px_30px_rgba(5,32,39,0.34)]"
                    style={{
                      transform: isCalm ? 'rotate(-3.5deg)' : 'rotate(3.5deg)',
                    }}
                  />
                </div>

                {/* Foreground Authentic Silver Foil Bite (HappiMe Logo Face) */}
                <img
                  src={variant10.assets.biteFront}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-a pointer-events-none select-none absolute z-20 right-[18%] bottom-[12%] w-[21%] max-w-[106px] h-auto object-contain drop-shadow-[0_16px_20px_rgba(5,32,39,0.34)]"
                  style={{ transform: 'rotate(9deg)' }}
                />
              </div>

              {/* ------------------------------------------------------------
                  PACK 02: 15-BITE LITTLE RITUAL PACK (Authentic Jar + Foil Bites)
                 ------------------------------------------------------------ */}
              <div
                data-testid={`boutique-pack-visual-${flavourId}-15`}
                data-active={selectedPackSize === 15 ? 'true' : 'false'}
                className="boutique-pack-layer flex items-center justify-center"
              >
                {/* Floating Chocolate Pieces — Balanced 3-Point Depth */}
                <img
                  src={variant15.assets.chocolateLeft}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-a pointer-events-none select-none absolute left-[8%] top-[18%] w-[15%] max-w-[82px] h-auto object-contain opacity-92 drop-shadow-[0_14px_18px_rgba(0,0,0,0.28)]"
                  style={{ transform: 'rotate(-14deg)' }}
                />
                <img
                  src={variant15.assets.chocolateRight}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-b pointer-events-none select-none absolute right-[10%] top-[14%] w-[13%] max-w-[70px] h-auto object-contain opacity-88 drop-shadow-[0_14px_18px_rgba(0,0,0,0.28)]"
                  style={{ transform: 'rotate(14deg)' }}
                />
                <img
                  src={variant15.assets.chocolateForeground}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-a pointer-events-none select-none absolute right-[10%] bottom-[26%] w-[15%] max-w-[80px] h-auto object-contain opacity-92 drop-shadow-[0_14px_18px_rgba(0,0,0,0.28)]"
                  style={{ transform: 'rotate(8deg)' }}
                />

                {/* Authentic Little Ritual Transparent Jar (Balanced Proportion within Jar Family) */}
                <div
                  data-collection-jar-target={
                    selectedPackSize === 15 ? flavourId : undefined
                  }
                  className="boutique-float-hero relative z-10 h-[76%] flex items-center justify-center transition-opacity duration-200"
                  style={{ opacity: jarHandoffOpacity15 }}
                >
                  {jarImageSrc15 ? (
                    <img
                      src={jarImageSrc15}
                      alt={`${worldCopy.productName} — 15 Bites Little Ritual Pack transparent jar`}
                      decoding="async"
                      className="h-full w-auto max-w-full object-contain drop-shadow-[0_24px_30px_rgba(5,32,39,0.34)]"
                      style={{
                        transform: isCalm ? 'rotate(-3.5deg)' : 'rotate(3.5deg)',
                      }}
                    />
                  ) : (
                    <div className="w-36 h-52">
                      <BottleFallbackSvg flavourId={flavourId} />
                    </div>
                  )}
                </div>

                {/* Paired Silver Foil Bites (Front Logo + Branded Band) */}
                <img
                  src={variant15.assets.biteFront}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-b pointer-events-none select-none absolute z-20 left-[15%] bottom-[11%] w-[19.5%] max-w-[98px] h-auto object-contain drop-shadow-[0_16px_20px_rgba(5,32,39,0.34)]"
                  style={{ transform: 'rotate(-10deg)' }}
                />
                <img
                  src={variant15.assets.biteAlt}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-a pointer-events-none select-none absolute z-20 right-[15%] bottom-[10%] w-[23%] max-w-[116px] h-auto object-contain drop-shadow-[0_18px_22px_rgba(5,32,39,0.36)]"
                  style={{ transform: 'rotate(7deg)' }}
                />
              </div>

              {/* ------------------------------------------------------------
                  PACK 03: 28-BITE EVERYDAY PACK (Dominant Authentic Jar + Foil Bites)
                 ------------------------------------------------------------ */}
              <div
                data-testid={`boutique-pack-visual-${flavourId}-28`}
                data-active={selectedPackSize === 28 ? 'true' : 'false'}
                className="boutique-pack-layer flex items-center justify-center"
              >
                {/* Floating Chocolate Pieces — 3 Layered Depth Planes */}
                <img
                  src={variant28.assets.chocolateLeft}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-a pointer-events-none select-none absolute left-[9%] top-[20%] w-[15%] max-w-[84px] h-auto object-contain opacity-92 drop-shadow-[0_14px_18px_rgba(0,0,0,0.28)]"
                  style={{ transform: 'rotate(-18deg)' }}
                />
                <img
                  src={variant28.assets.chocolateRight}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-b pointer-events-none select-none absolute right-[10%] top-[14%] w-[13.5%] max-w-[74px] h-auto object-contain opacity-88 drop-shadow-[0_14px_18px_rgba(0,0,0,0.28)]"
                  style={{ transform: 'rotate(15deg)' }}
                />
                <img
                  src={variant28.assets.chocolateForeground}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-a pointer-events-none select-none absolute right-[9%] bottom-[24%] w-[15.5%] max-w-[84px] h-auto object-contain opacity-94 drop-shadow-[0_14px_18px_rgba(0,0,0,0.3)]"
                  style={{ transform: 'rotate(9deg)' }}
                />

                {/* Dominant Transparent Everyday Jar (Travelling 3D Anchor Preserved) */}
                <div
                  data-collection-jar-target={
                    selectedPackSize === 28 ? flavourId : undefined
                  }
                  className="boutique-float-hero relative z-10 h-[83%] flex items-center justify-center transition-opacity duration-200"
                  style={{ opacity: jarHandoffOpacity }}
                >
                  {jarImageSrc ? (
                    <img
                      src={jarImageSrc}
                      alt={`${worldCopy.productName} — 28 Bites Everyday Pack transparent jar`}
                      decoding="async"
                      className="h-full w-auto max-w-full object-contain drop-shadow-[0_26px_34px_rgba(5,32,39,0.36)]"
                      style={{
                        transform: isCalm ? 'rotate(-2.5deg)' : 'rotate(2.5deg)',
                      }}
                    />
                  ) : (
                    <div className="w-40 h-56">
                      <BottleFallbackSvg flavourId={flavourId} />
                    </div>
                  )}
                </div>

                {/* Flanking Silver Foil Bites — Front Logo & Branded Paper Band */}
                <img
                  src={variant28.assets.biteFront}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-b pointer-events-none select-none absolute z-20 left-[14%] bottom-[10%] w-[20%] max-w-[104px] h-auto object-contain drop-shadow-[0_16px_22px_rgba(5,32,39,0.35)]"
                  style={{ transform: 'rotate(-11deg)' }}
                />
                <img
                  src={variant28.assets.biteAlt}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="boutique-float-accent-a pointer-events-none select-none absolute z-20 right-[14%] bottom-[9%] w-[23.5%] max-w-[120px] h-auto object-contain drop-shadow-[0_16px_22px_rgba(5,32,39,0.35)]"
                  style={{ transform: 'rotate(7deg)' }}
                />
              </div>
            </div>

            {/* Minimal Hover/Focus Discovery Cue in Open Upper-Right Space (Never Obstructs Packaging) */}
            <span
              className="boutique-stage-cue pointer-events-none absolute right-3 top-3 z-30 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[10px] font-extrabold tracking-[0.09em] uppercase opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-[opacity,transform] duration-200"
              style={{
                backgroundColor: palette.cueBg,
                border: `1px solid ${palette.cueBorder}`,
                color: palette.cueInk,
              }}
            >
              <span>{copy.viewDetailsCue}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </span>
          </button>

          {/* Honest Packaging Status Note when Illustrative / Pending Confirmation */}
          <div className="mt-2.5 min-h-[20px] flex items-center justify-between gap-2 text-[11px] leading-snug">
            <span className="font-bold tracking-[0.04em]" style={{ color: palette.inkMuted }}>
              {isHindi ? activeVariant.packagingLabelHi : activeVariant.packagingLabel}
            </span>
            {activeVariant.packagingNote && (
              <span
                data-testid={`boutique-packaging-note-${flavourId}`}
                className="text-[10.5px] opacity-85 text-right whitespace-nowrap shrink-0"
                style={{ color: palette.inkMuted }}
              >
                {isHindi ? 'प्रीव्यू प्रस्तुति' : 'Illustrative preview'}
              </span>
            )}
          </div>
        </div>

        {/* ================================================================
            ZONE C — PREMIUM SHOPPING CONFIGURATOR
           ================================================================ */}
        <div
          className="pt-5 border-t flex-1 flex flex-col gap-4 sm:gap-5"
          style={{ borderColor: palette.divider }}
        >
          {/* Signature 3-Option Pack Selector with Smooth Sliding Active Surface */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span
                id={`pack-label-${flavourId}`}
                className="text-[11px] font-extrabold tracking-[0.15em] uppercase"
                style={{ color: palette.inkSoft }}
              >
                {copy.choosePackLabel}
              </span>
              <span
                data-testid={`boutique-selected-pack-name-${flavourId}`}
                className="text-[11.5px] font-extrabold tracking-[0.04em]"
                style={{ color: palette.inkPrimary }}
              >
                {isHindi ? activeVariant.packNameHi : activeVariant.packName}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-labelledby={`pack-label-${flavourId}`}
              data-testid={`boutique-pack-selector-${flavourId}`}
              className="relative grid grid-cols-3 p-1 rounded-[20px]"
              style={{
                backgroundColor: palette.selectorTrackBg,
                border: `1px solid ${palette.selectorTrackBorder}`,
              }}
            >
              {/* Smooth Sliding Active Surface Indicator (240ms ease-out-expo) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-[16px] shadow-[0_10px_22px_-12px_rgba(0,0,0,0.45)]"
                style={{
                  backgroundColor: palette.selectorActiveBg,
                  transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
                  transition: reducedMotion
                    ? 'none'
                    : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />

              {variants.map((variant) => {
                const selected = variant.packSize === selectedPackSize;
                const tierName = isHindi ? variant.packNameHi : variant.packName;
                const optionPrice = formatVariantUnitPrice(
                  variant.variantId,
                  language,
                );
                return (
                  <button
                    key={variant.variantId}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${worldCopy.productName}, ${variant.packSize} ${copy.individualBitesLabel}, ${tierName}, ${optionPrice}`}
                    data-testid={`pack-option-${flavourId}-${variant.packSize}`}
                    onClick={() => {
                      onSelectFlavour(flavourId);
                      onSelectPackSize(flavourId, variant.packSize);
                    }}
                    className="relative z-10 min-h-[80px] sm:min-h-[84px] px-1 sm:px-2 py-2 rounded-[16px] flex flex-col items-center justify-center text-center cursor-pointer transition-colors duration-200"
                    style={{
                      color: selected
                        ? palette.selectorActiveInk
                        : palette.selectorInactiveInk,
                    }}
                  >
                    <span className="inline-flex items-baseline gap-1 leading-none">
                      <span className="font-display font-extrabold text-[21px] sm:text-[24px] tracking-[-0.03em] tabular-nums">
                        {variant.packSize}
                      </span>
                      <span
                        className="text-[9px] sm:text-[9.5px] font-extrabold tracking-[0.09em] uppercase"
                        style={{
                          color: selected
                            ? palette.selectorActiveSub
                            : palette.selectorInactiveSub,
                        }}
                      >
                        {copy.bitesUnitLabel}
                      </span>
                    </span>

                    <span
                      className="mt-1 inline-flex items-center justify-center gap-1 text-[9.5px] sm:text-[10.5px] font-bold leading-[1.15]"
                      style={{
                        color: selected
                          ? palette.selectorActiveSub
                          : palette.selectorInactiveSub,
                      }}
                    >
                      {selected && (
                        <span
                          aria-hidden="true"
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: palette.selectorActiveDot }}
                        />
                      )}
                      <span>{tierName}</span>
                    </span>

                    <span
                      className="mt-1 font-display font-extrabold text-[11.5px] sm:text-[12.5px] leading-none tabular-nums"
                      style={{
                        color: selected
                          ? palette.selectorActiveInk
                          : palette.selectorInactiveInk,
                        opacity: selected ? 1 : 0.92,
                      }}
                    >
                      {optionPrice}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Emotional Pack-Specific Storytelling (Active Pack Only) */}
          <div
            className="rounded-[18px] px-4 py-3.5 min-h-[82px] flex flex-col justify-center"
            style={{
              backgroundColor: palette.taglineSurfaceBg,
              border: `1px solid ${palette.taglineSurfaceBorder}`,
            }}
          >
            <div
              key={activeVariant.variantId}
              className="boutique-copy-swap space-y-1"
            >
              <p
                data-testid={`boutique-pack-tagline-${flavourId}`}
                className="font-display font-bold text-[15.5px] sm:text-[16.5px] leading-[1.3] tracking-[-0.01em]"
                style={{ color: palette.inkPrimary }}
              >
                {isHindi
                  ? activeVariant.emotionalTaglineHi
                  : activeVariant.emotionalTagline}
              </p>
              <p
                data-testid={`boutique-pack-support-${flavourId}`}
                className="text-[12.5px] sm:text-[13px] leading-[1.48]"
                style={{ color: palette.inkMuted }}
              >
                {isHindi
                  ? activeVariant.supportingCopyHi
                  : activeVariant.supportingCopy}
              </p>
            </div>
          </div>

          {/* Verified Price / Pending Status + Unified Capsule Pack Quantity Stepper */}
          <div className="flex items-start justify-between gap-3 pt-0.5">
            <div className="flex-1 space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span
                  key={`${activeVariant.variantId}-${packQuantity}`}
                  data-testid={`boutique-price-${flavourId}`}
                  className="boutique-price-swap font-display font-extrabold text-[clamp(1.65rem,5.5vw,2.2rem)] leading-none tracking-[-0.03em] tabular-nums"
                  style={{ color: palette.inkPrimary }}
                >
                  {canPurchase ? lineTotalDisplay : copy.pricePendingLabel}
                </span>

                {canPurchase && packQuantity > 1 && (
                  <span
                    className="text-[12px] font-bold tabular-nums opacity-85"
                    style={{ color: palette.inkMuted }}
                  >
                    ({packQuantity} × {unitPriceDisplay})
                  </span>
                )}
              </div>

              <p
                data-testid={`boutique-bite-summary-${flavourId}`}
                className="text-[12px] font-semibold tabular-nums"
                style={{ color: palette.inkMuted }}
              >
                {packQuantity}{' '}
                {packQuantity === 1
                  ? copy.packsLabel.singular
                  : copy.packsLabel.plural}{' '}
                · {totalIndividualBites} {copy.individualBitesLabel}
              </p>

              {(!canPurchase || activeVariant.priceStatus === 'preview') && (
                <p
                  data-testid={`boutique-price-status-${flavourId}`}
                  className="text-[10.5px] font-semibold leading-snug opacity-85"
                  style={{ color: palette.inkMuted }}
                >
                  {canPurchase
                    ? copy.previewPriceLabel
                    : copy.purchasingPendingNotice}
                </p>
              )}
            </div>

            {/* Unified Capsule-Rounded Quantity Stepper (Number of Packs) */}
            <div
              className="inline-flex items-center rounded-full p-1 shrink-0"
              style={{
                backgroundColor: palette.qtyBg,
                border: `1px solid ${palette.qtyBorder}`,
                opacity: canPurchase ? 1 : 0.52,
              }}
            >
              <button
                type="button"
                data-testid={`boutique-qty-minus-${flavourId}`}
                disabled={!canPurchase || packQuantity <= 1}
                onClick={() => {
                  onSelectFlavour(flavourId);
                  onChangeQuantity(flavourId, Math.max(1, packQuantity - 1));
                }}
                aria-label={`Decrease ${worldCopy.productName} ${selectedPackSize}-bite pack quantity`}
                className="w-11 h-11 rounded-full inline-flex items-center justify-center transition-opacity cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                style={{ color: palette.inkPrimary }}
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>

              <span
                key={packQuantity}
                data-testid={`boutique-qty-value-${flavourId}`}
                aria-live="polite"
                className="min-w-[34px] text-center font-display font-extrabold text-[15px] tabular-nums pairing-qty-tick"
                style={{ color: palette.inkPrimary }}
              >
                {packQuantity}
              </span>

              <button
                type="button"
                data-testid={`boutique-qty-plus-${flavourId}`}
                disabled={!canPurchase || packQuantity >= 12}
                onClick={() => {
                  onSelectFlavour(flavourId);
                  onChangeQuantity(flavourId, Math.min(12, packQuantity + 1));
                }}
                aria-label={`Increase ${worldCopy.productName} ${selectedPackSize}-bite pack quantity`}
                className="w-11 h-11 rounded-full inline-flex items-center justify-center transition-opacity cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                style={{ color: palette.inkPrimary }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Capsule Purchase Button Hierarchy (Primary Add to Bag -> Secondary Buy Now -> Tertiary Explore Details) */}
          <div className="space-y-2.5 pt-1 mt-auto">
            {/* PRIMARY CAPSULE CTA */}
            <button
              type="button"
              data-testid={`boutique-add-to-bag-${flavourId}`}
              disabled={!canPurchase}
              onClick={handleAddClick}
              className="boutique-cta-btn w-full min-h-[54px] pl-5 sm:pl-6 pr-2.5 py-2 rounded-full inline-flex items-center justify-between gap-2.5 text-[11.5px] sm:text-[13px] font-extrabold tracking-[0.06em] sm:tracking-[0.09em] uppercase transition-[transform,opacity] duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed tabular-nums shadow-[0_14px_28px_-14px_rgba(0,0,0,0.42)]"
              style={{
                backgroundColor: palette.primaryBtnBg,
                color: palette.primaryBtnFg,
              }}
            >
              <span className="inline-flex items-center gap-2 sm:gap-2.5 min-w-0">
                {addedFeedback ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span className="leading-tight text-left">
                  {!canPurchase
                    ? `${copy.pricePendingLabel} · ${copy.comingSoonLabel}`
                    : addedFeedback
                      ? copy.addedToBagLabel
                      : `${copy.addToBagLabel} — ${lineTotalDisplay}`}
                </span>
              </span>

              <span
                aria-hidden="true"
                className="w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: palette.primaryBtnArrowBg,
                  color: palette.primaryBtnArrowFg,
                }}
              >
                {addedFeedback ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <ArrowRight className="boutique-cta-arrow w-4 h-4" />
                )}
              </span>
            </button>

            {/* SECONDARY BUY NOW + TERTIARY EXPLORE PRODUCT DETAILS */}
            <div className="grid grid-cols-1 min-[460px]:grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid={`boutique-buy-now-${flavourId}`}
                disabled={!canPurchase}
                onClick={handleBuyNowClick}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-full inline-flex items-center justify-center gap-2 text-[11.5px] sm:text-[12px] font-extrabold tracking-[0.09em] uppercase transition-[transform,opacity] duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                style={{
                  backgroundColor: palette.secondaryBtnBg,
                  color: palette.secondaryBtnFg,
                  border: `1px solid ${palette.secondaryBtnBorder}`,
                }}
              >
                <span>{copy.buyNowLabel}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                data-testid={`boutique-explore-details-${flavourId}`}
                onClick={() => onExploreDetails(flavourId, selectedPackSize)}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-full inline-flex items-center justify-center gap-1.5 text-[11.5px] sm:text-[12px] font-bold tracking-[0.04em] transition-opacity duration-150 hover:opacity-80 cursor-pointer whitespace-nowrap"
                style={{
                  color: palette.tertiaryLinkInk,
                  border: `1px solid ${palette.divider}`,
                }}
              >
                <span>{copy.exploreDetailsLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

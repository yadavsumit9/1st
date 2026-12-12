import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import type { FlavourId, FlavourProduct } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import {
  formatLineTotal,
  formatUnitPrice,
  HAPPIME_PRICING_CONFIG,
} from '../utils/pricing';
import { BottleFallbackSvg } from './BottleFallbackSvg';

interface ProductCardProps {
  product: FlavourProduct;
  isActiveFlavour: boolean;
  bottleOpacity: number;
  snapshotUrl: string | null;
  onFocusFlavour: (id: FlavourId) => void;
  onAddToCart: (id: FlavourId, quantity: number) => void;
  onViewDetails: (product: FlavourProduct) => void;
}

export function ProductCard({
  product,
  isActiveFlavour,
  bottleOpacity,
  snapshotUrl,
  onFocusFlavour,
  onAddToCart,
  onViewDetails,
}: ProductCardProps) {
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const addedTimerRef = useRef<number | null>(null);
  const { language, locale } = useHappiMeLocale();
  const productCopy = locale.products[product.id];

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);
  // Permanent per-product brand world (Deep Teal for Calm Bites, Peach Pink for Period Bites)
  const theme = product.theme;
  const isCalmCard = theme.id === 'calm';

  // Tone-on-tone sculptural studio depth strictly within each product's approved palette
  const cardSurfaceStyle: CSSProperties = isCalmCard
    ? {
        background:
          'linear-gradient(168deg, #0E758A 0%, #0B6477 52%, #074C5B 100%)',
        color: '#FFFFFF',
        border: isActiveFlavour
          ? '1px solid rgba(101, 196, 207, 0.58)'
          : '1px solid rgba(101, 196, 207, 0.24)',
        boxShadow: isActiveFlavour
          ? '0 28px 56px -24px rgba(5, 45, 54, 0.50)'
          : '0 18px 38px -24px rgba(5, 45, 54, 0.30)',
      }
    : {
        background:
          'linear-gradient(168deg, #FAD0CA 0%, #F7B5AD 52%, #EE9F96 100%)',
        color: '#482128',
        border: isActiveFlavour
          ? '1px solid rgba(99, 46, 54, 0.44)'
          : '1px solid rgba(99, 46, 54, 0.20)',
        boxShadow: isActiveFlavour
          ? '0 28px 56px -24px rgba(72, 33, 40, 0.32)'
          : '0 18px 38px -24px rgba(72, 33, 40, 0.18)',
      };

  const stageBackdropStyle: CSSProperties = isCalmCard
    ? {
        background:
          'radial-gradient(ellipse 68% 60% at 50% 48%, rgba(101, 196, 207, 0.24) 0%, rgba(22, 137, 155, 0.16) 44%, rgba(7, 61, 73, 0.24) 100%)',
        borderTop: '1px solid rgba(101, 196, 207, 0.20)',
        borderBottom: '1px solid rgba(101, 196, 207, 0.20)',
      }
    : {
        background:
          'radial-gradient(ellipse 68% 60% at 50% 48%, rgba(255, 240, 235, 0.62) 0%, rgba(250, 213, 207, 0.34) 45%, rgba(99, 46, 54, 0.08) 100%)',
        borderTop: '1px solid rgba(99, 46, 54, 0.16)',
        borderBottom: '1px solid rgba(99, 46, 54, 0.16)',
      };

  const activeJarStyle: CSSProperties = isActiveFlavour
    ? {
        opacity: `var(--collection-handoff-alpha, ${bottleOpacity})`,
        transform: 'scale(var(--collection-handoff-scale, 1)) translateZ(0)',
        willChange: 'opacity, transform',
      }
    : {
        opacity: 1,
        transform: 'translateZ(0)',
      };

  const secondaryInk = isCalmCard ? '#A4E5EC' : '#632E36';
  const mutedCopy = isCalmCard ? '#E5F3F5' : '#482128';
  const hairlineColor = isCalmCard
    ? 'rgba(101, 196, 207, 0.26)'
    : 'rgba(99, 46, 54, 0.22)';
  const controlBg = isCalmCard
    ? 'rgba(7, 61, 73, 0.34)'
    : 'rgba(255, 240, 235, 0.48)';

  return (
    <article
      data-testid={`product-card-${product.id}`}
      data-card-world={theme.id}
      data-active-card={isActiveFlavour ? 'true' : 'false'}
      className="group relative flex flex-col justify-between overflow-hidden transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5"
      style={cardSurfaceStyle}
    >
      {/* Zone A — Editorial Identity Header & Unmistakable INR Price */}
      <div className="px-5 pt-6 pb-5 sm:px-8 sm:pt-8 sm:pb-6 lg:px-8 lg:pt-7 lg:pb-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.14em] uppercase leading-[1.45]">
              <span
                className="whitespace-nowrap"
                style={{ color: isCalmCard ? '#A4E5EC' : '#632E36' }}
              >
                {productCopy.editionLabel}
              </span>
              <span
                aria-hidden="true"
                className="mx-1.5"
                style={{ opacity: 0.45 }}
              >
                ·
              </span>
              <span style={{ color: secondaryInk }}>{productCopy.subtitle}</span>
            </p>

            <h3 className="font-display font-extrabold text-[clamp(1.7rem,6.8vw,2.35rem)] lg:text-[clamp(1.75rem,2.1vw,2.2rem)] leading-[1.02] tracking-[-0.03em]">
              {productCopy.name}
            </h3>

            <p className="font-display text-[14.5px] sm:text-[15.5px] lg:text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] pt-0.5">
              {productCopy.collectionHeadline}
            </p>

            <p
              className="text-[13px] sm:text-[14px] lg:text-[13px] font-semibold leading-[1.35]"
              style={{ color: secondaryInk }}
            >
              {productCopy.collectionTagline}
            </p>
          </div>

          <div className="text-right shrink-0 pt-0.5">
            <p className="font-display font-extrabold text-[1.95rem] sm:text-[2.35rem] lg:text-[2.2rem] xl:text-[2.4rem] tabular-nums leading-none tracking-[-0.03em]">
              {formatUnitPrice(product.id)}
            </p>
            {!HAPPIME_PRICING_CONFIG.pricingApproved && (
              <p
                className="mt-1.5 text-[10px] font-bold tracking-[0.12em] uppercase"
                style={{ color: secondaryInk }}
              >
                {locale.collection.previewPriceBadge}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Zone B — Dedicated Illuminated Product Stage & Pixel-Matched 3D Landing Anchor (Tappable to open Product Details) */}
      <div
        data-collection-anchor={product.id}
        className="relative h-[285px] min-[375px]:h-[315px] sm:h-[360px] lg:h-[330px] xl:h-[360px] flex items-center justify-center overflow-hidden px-5 sm:px-8"
        style={stageBackdropStyle}
      >
        {/* Full-Stage Accessible Trigger Opening Product Details */}
        <button
          type="button"
          data-testid={`open-details-stage-${product.id}`}
          onClick={() => {
            onFocusFlavour(product.id);
            onViewDetails(product);
          }}
          aria-label={
            language === 'hi'
              ? `${productCopy.name} का पूरा विवरण देखें`
              : `Open ${productCopy.name} product details`
          }
          className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px]"
        />

        {/* Subtle Architectural Edition Numeral */}
        <span
          aria-hidden="true"
          className={`absolute left-4 sm:left-6 top-3 font-display font-extrabold leading-none select-none pointer-events-none opacity-65 ${
            isCalmCard ? 'display-stroke-calm' : 'display-stroke-period'
          }`}
          style={{
            fontSize: 'clamp(4.2rem, 7.5vw, 6.2rem)',
          }}
        >
          {product.indexLabel}
        </span>

        {/* Top-Right Quiet Focus Control (Unboxed Text Affordance — Zero Pill Clutter) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onFocusFlavour(product.id);
          }}
          aria-pressed={isActiveFlavour}
          className="absolute right-4 sm:right-6 top-3 z-20 min-h-[44px] lg:min-h-[36px] inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.14em] uppercase transition-opacity duration-150 hover:opacity-100 cursor-pointer"
          style={{
            color: isActiveFlavour
              ? isCalmCard
                ? '#A4E5EC'
                : '#482128'
              : secondaryInk,
            opacity: isActiveFlavour ? 1 : 0.78,
          }}
        >
          <span>
            {isActiveFlavour
              ? locale.collection.activeFocus
              : locale.collection.setFocus}
          </span>
        </button>

        {/* Subtle Studio Plinth Horizon Line */}
        <div
          aria-hidden="true"
          className="absolute inset-x-10 bottom-10 sm:bottom-11 h-px pointer-events-none"
          style={{
            background: isCalmCard
              ? 'linear-gradient(90deg, transparent 0%, rgba(101, 196, 207, 0.38) 50%, transparent 100%)'
              : 'linear-gradient(90deg, transparent 0%, rgba(99, 46, 54, 0.28) 50%, transparent 100%)',
          }}
        />

        {/* Soft Studio Halo Behind Jar */}
        <div
          aria-hidden="true"
          className="absolute w-[230px] h-[230px] sm:w-[270px] sm:h-[270px] rounded-full pointer-events-none"
          style={{
            background: isCalmCard
              ? 'radial-gradient(circle, rgba(229, 243, 245, 0.28) 0%, rgba(101, 196, 207, 0.10) 48%, transparent 72%)'
              : 'radial-gradient(circle, rgba(255, 255, 255, 0.64) 0%, rgba(250, 213, 207, 0.24) 48%, transparent 72%)',
          }}
        />

        {/* Grounded Studio Contact Shadow (Pure Compositor — Zero Expensive Drop-Shadow Filter) */}
        <div
          aria-hidden="true"
          className="absolute bottom-7 sm:bottom-8 w-[165px] sm:w-[200px] h-7 rounded-full pointer-events-none"
          style={{
            background: isCalmCard
              ? 'radial-gradient(ellipse at center, rgba(5, 45, 54, 0.54) 0%, rgba(5, 45, 54, 0.22) 48%, transparent 74%)'
              : 'radial-gradient(ellipse at center, rgba(72, 33, 40, 0.34) 0%, rgba(72, 33, 40, 0.12) 48%, transparent 74%)',
          }}
        />

        {/* Exact Pixel-Matched Inner Landing Box for Travelling 3D V2 Jar */}
        <div
          data-collection-jar-target={product.id}
          className="relative z-10 pointer-events-none h-[235px] min-[375px]:h-[260px] sm:h-[296px] lg:h-[272px] xl:h-[298px] w-[185px] min-[375px]:w-[205px] sm:w-[236px] lg:w-[218px] xl:w-[238px] flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.02]"
          style={activeJarStyle}
        >
          {snapshotUrl ? (
            <img
              src={snapshotUrl}
              alt={`${product.name} jar`}
              decoding="async"
              className="w-full h-full object-contain select-none pointer-events-none"
            />
          ) : (
            <BottleFallbackSvg flavourId={product.id} />
          )}
        </div>

        {/* Restrained Bottom-Right Micro Affordance for Details Discovery */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 sm:right-6 bottom-2.5 z-10 text-[10px] font-bold tracking-[0.12em] uppercase opacity-75"
          style={{ color: secondaryInk }}
        >
          {language === 'hi' ? 'विवरण के लिए टैप करें' : 'Tap jar for details'}
        </span>
      </div>

      {/* Zone C — Concise Benefit Copy, Clean Unboxed Attributes & Conversion Commerce Dock */}
      <div className="px-5 py-5 sm:px-8 sm:py-7 lg:px-8 lg:py-6 flex flex-col justify-between gap-5 flex-1">
        <div className="space-y-3.5">
          <p
            className="text-[14.5px] sm:text-[15.5px] lg:text-[14.5px] leading-[1.58] font-medium max-w-[44ch]"
            style={{ color: mutedCopy }}
          >
            {productCopy.collectionDescription}
          </p>

          <p
            className="text-[11px] sm:text-[11.5px] font-bold tracking-[0.06em] uppercase pt-3"
            style={{
              borderTop: `1px solid ${hairlineColor}`,
              color: isCalmCard ? '#E5F3F5' : '#482128',
            }}
          >
            {productCopy.collectionAttributes.join('  ·  ')}
          </p>
        </div>

        {/* High-Conversion Commerce Dock */}
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-wrap items-stretch gap-2.5">
            {/* Tactile Quantity Stepper */}
            <div
              className="inline-flex items-center justify-between flex-1 min-w-[136px] sm:flex-none shrink-0"
              style={{
                backgroundColor: controlBg,
                border: `1px solid ${hairlineColor}`,
              }}
            >
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label={`Decrease ${product.name} quantity`}
                className="w-11 h-11 sm:w-11 sm:h-12 inline-flex items-center justify-center cursor-pointer transition-opacity duration-150 hover:opacity-70 active:scale-95"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span
                data-testid={`card-qty-${product.id}`}
                className="w-10 text-center font-display text-[15px] font-extrabold tabular-nums"
              >
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(24, q + 1))}
                aria-label={`Increase ${product.name} quantity`}
                className="w-11 h-11 sm:w-11 sm:h-12 inline-flex items-center justify-center cursor-pointer transition-opacity duration-150 hover:opacity-70 active:scale-95"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              data-testid={`explore-product-${product.id}`}
              onClick={() => {
                onFocusFlavour(product.id);
                onViewDetails(product);
              }}
              className="flex-1 min-h-[44px] sm:min-h-[48px] px-4 inline-flex items-center justify-center gap-1.5 text-[11.5px] sm:text-[12px] font-extrabold tracking-[0.07em] uppercase transition-opacity duration-150 hover:opacity-80 cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: controlBg,
                border: `1px solid ${hairlineColor}`,
              }}
            >
              <span>{productCopy.collectionExploreCta}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {/* Commanding Full-Width Primary Purchase CTA */}
          <button
            type="button"
            onClick={() => {
              onFocusFlavour(product.id);
              onAddToCart(product.id, quantity);
              setAddedFeedback(true);
              if (addedTimerRef.current !== null) {
                window.clearTimeout(addedTimerRef.current);
              }
              addedTimerRef.current = window.setTimeout(() => {
                setAddedFeedback(false);
              }, 1500);
            }}
            data-testid={`add-to-cart-${product.id}`}
            className={`w-full min-h-[54px] px-6 py-3.5 inline-flex items-center justify-center gap-2.5 text-[13px] sm:text-[13.5px] font-extrabold tracking-[0.08em] uppercase tabular-nums transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] cursor-pointer whitespace-nowrap ${
              isCalmCard
                ? 'bg-[#FFFFFF] text-[#073D49] hover:bg-[#E5F3F5]'
                : 'bg-[#632E36] text-[#FFFFFF] hover:bg-[#482128]'
            }`}
          >
            {addedFeedback ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{language === 'hi' ? 'बैग में जोड़ा गया' : 'Added to Bag'}</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {locale.collection.addToBagPrefix} —{' '}
                  {formatLineTotal(product.id, quantity)}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

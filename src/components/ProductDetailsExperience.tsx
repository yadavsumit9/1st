import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TouchEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  FLAVOURS,
  FLAVOUR_LIST,
  getOtherFlavourId,
  type FlavourId,
} from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { BRAND_NAME } from '../utils/brandName';
import { BrandText } from './BrandText';
import {
  formatUnitPrice,
  HAPPIME_PRICING_CONFIG,
} from '../utils/pricing';
import {
  calculateVariantLineTotalPaise,
  calculateVariantTotalBites,
  DEFAULT_PACK_SIZE,
  formatVariantLineTotal,
  formatVariantUnitPrice,
  getVariantForFlavourAndPack,
  getVariantsForFlavour,
  type PackSize,
} from '../utils/productVariants';
import {
  getProductDetailNavItems,
  getProductDetailsUiCopy,
  getProductExperienceContent,
  resolveInitialDetailTarget,
  type LittleDetailsAccordionId,
  type ProductDetailSectionId,
} from '../utils/productExperienceData';
import { BottleFallbackSvg } from './BottleFallbackSvg';
import { ProductWrapperShowcase } from './ProductWrapperShowcase';

const EASE_OUT_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DARK_CHOCOLATE_ACCENT_IMG =
  '/src/assets/images/happime_about_chocolate_1796885858473.jpg';

const ACCORDION_ORDER: readonly {
  id: LittleDetailsAccordionId;
  num: string;
}[] = [
  { id: 'ingredients-allergens', num: '01' },
  { id: 'nutrition', num: '02' },
  { id: 'pack-storage', num: '03' },
  { id: 'faqs', num: '04' },
];

interface ProductDetailsExperienceProps {
  productId: FlavourId | null;
  selectedPackSize?: PackSize;
  initialSection?: ProductDetailSectionId | null;
  cartCount: number;
  cartOpen: boolean;
  reducedMotion: boolean;
  snapshots: Record<FlavourId, string> | null;
  onClose: () => void;
  onSwitchProduct: (id: FlavourId) => void;
  onSelectPackSize?: (id: FlavourId, packSize: PackSize) => void;
  onAddToCart: (id: FlavourId, quantity: number, packSize?: PackSize) => void;
  onOpenCart: () => void;
  onQuantityChange?: (qty: number) => void;
  onLightboxChange?: (open: boolean) => void;
}

export function ProductDetailsExperience({
  productId,
  selectedPackSize = DEFAULT_PACK_SIZE,
  initialSection = null,
  cartCount,
  cartOpen,
  reducedMotion,
  snapshots,
  onClose,
  onSwitchProduct,
  onSelectPackSize,
  onAddToCart,
  onOpenCart,
  onQuantityChange,
  onLightboxChange,
}: ProductDetailsExperienceProps) {
  const { language, locale } = useHappiMeLocale();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const heroCtaRef = useRef<HTMLButtonElement>(null);
  const insideSectionRef = useRef<HTMLElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const addedTimerRef = useRef<number | null>(null);
  const unwrapTimersRef = useRef<number[]>([]);
  const navLockUntilRef = useRef<number>(0);

  const [entered, setEntered] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [activeNav, setActiveNav] = useState<'overview' | 'ingredients' | 'details'>(
    'overview',
  );
  const [insideVisible, setInsideVisible] = useState(reducedMotion);
  const [unwrapStage, setUnwrapStage] = useState(reducedMotion ? 3 : 0);
  const [openAccordionId, setOpenAccordionId] =
    useState<LittleDetailsAccordionId | null>(null);

  const navItems = useMemo(
    () => getProductDetailNavItems(language),
    [language],
  );
  const ui = useMemo(() => getProductDetailsUiCopy(language), [language]);

  const product = productId ? FLAVOURS[productId] : null;
  const productCopy = productId ? locale.products[productId] : null;
  const experience = productId ? getProductExperienceContent(productId) : null;
  const otherId = productId ? getOtherFlavourId(productId) : null;
  const otherProduct = otherId ? FLAVOURS[otherId] : null;
  const otherCopy = otherId ? locale.products[otherId] : null;
  const otherExperience = otherId ? getProductExperienceContent(otherId) : null;

  const clearUnwrapTimers = useCallback(() => {
    for (const t of unwrapTimersRef.current) {
      window.clearTimeout(t);
    }
    unwrapTimersRef.current = [];
  }, []);

  const triggerUnwrapSequence = useCallback(
    (startFromSealed: boolean) => {
      clearUnwrapTimers();
      if (reducedMotion) {
        setUnwrapStage(3);
        return;
      }
      if (startFromSealed) {
        setUnwrapStage(0);
      }
      const t1 = window.setTimeout(() => setUnwrapStage(1), 240);
      const t2 = window.setTimeout(() => setUnwrapStage(2), 680);
      const t3 = window.setTimeout(() => setUnwrapStage(3), 1140);
      unwrapTimersRef.current = [t1, t2, t3];
    },
    [clearUnwrapTimers, reducedMotion],
  );

  // Reset per-product state cleanly when opening or switching products
  useEffect(() => {
    clearUnwrapTimers();
    if (!productId || !experience) {
      setEntered(false);
      return;
    }

    const target = resolveInitialDetailTarget(initialSection);
    setGalleryIndex(0);
    setQuantity(1);
    setAddedFeedback(false);
    setLightboxOpen(false);
    setActiveNav(target.sectionId);
    setOpenAccordionId(target.accordionId);
    setInsideVisible(reducedMotion);
    setUnwrapStage(reducedMotion ? 3 : 0);

    if (scrollContainerRef.current) {
      if (target.sectionId !== 'overview') {
        const timer = window.setTimeout(() => {
          const el = scrollContainerRef.current?.querySelector<HTMLElement>(
            `#pd-${target.sectionId}`,
          );
          if (el && scrollContainerRef.current) {
            navLockUntilRef.current = performance.now() + 480;
            scrollContainerRef.current.scrollTo({
              top: Math.max(0, el.offsetTop - 72),
              behavior: reducedMotion ? 'auto' : 'smooth',
            });
          }
        }, 70);
        setEntered(true);
        return () => window.clearTimeout(timer);
      }
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }

    if (reducedMotion) {
      setEntered(true);
      return;
    }

    setEntered(false);
    const raf = window.requestAnimationFrame(() => {
      setEntered(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [productId, initialSection, experience, reducedMotion, clearUnwrapTimers]);

  // Body scroll lock, focus management, and keyboard shortcuts
  useEffect(() => {
    if (!productId) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (cartOpen) return;
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          onClose();
        }
      } else if (
        experience &&
        e.key === 'ArrowRight' &&
        (lightboxOpen || document.activeElement?.closest('[data-gallery-region]'))
      ) {
        e.preventDefault();
        setGalleryIndex((i) => (i + 1) % experience.gallery.length);
      } else if (
        experience &&
        e.key === 'ArrowLeft' &&
        (lightboxOpen || document.activeElement?.closest('[data-gallery-region]'))
      ) {
        e.preventDefault();
        setGalleryIndex(
          (i) => (i - 1 + experience.gallery.length) % experience.gallery.length,
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [productId, cartOpen, lightboxOpen, experience, onClose]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
      clearUnwrapTimers();
    };
  }, [clearUnwrapTimers]);

  // Lightweight scroll-spy across the 3 internal landmarks
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!productId || !container) return;

    const ids: readonly ('overview' | 'ingredients' | 'details')[] = [
      'overview',
      'ingredients',
      'details',
    ];

    const onScroll = () => {
      if (performance.now() < navLockUntilRef.current) return;
      const containerTop = container.getBoundingClientRect().top;
      let current: 'overview' | 'ingredients' | 'details' = 'overview';
      for (const id of ids) {
        const el = container.querySelector<HTMLElement>(`#pd-${id}`);
        if (!el) continue;
        if (el.getBoundingClientRect().top - containerTop <= 136) {
          current = id;
        }
      }
      setActiveNav(current);
    };

    onScroll();
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, [productId]);

  // Trigger Section 02 sequential ingredient reveal + signature wrapper unwrap once visible
  useEffect(() => {
    if (!productId) return;
    if (reducedMotion) {
      setInsideVisible(true);
      setUnwrapStage(3);
      return;
    }

    const root = scrollContainerRef.current;
    const target = insideSectionRef.current;
    if (!root || !target || typeof IntersectionObserver === 'undefined') {
      setInsideVisible(true);
      triggerUnwrapSequence(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInsideVisible(true);
          triggerUnwrapSequence(true);
          observer.disconnect();
        }
      },
      { root, threshold: 0.22 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [productId, reducedMotion, triggerUnwrapSequence]);

  // Show Mobile Sticky Purchase Bar ONLY when the hero Add to Bag button scrolls out of view
  useEffect(() => {
    onQuantityChange?.(quantity);
  }, [quantity, onQuantityChange]);

  useEffect(() => {
    onLightboxChange?.(lightboxOpen);
    return () => {
      onLightboxChange?.(false);
    };
  }, [lightboxOpen, onLightboxChange]);

  const scrollToSection = useCallback(
    (
      sectionId: 'overview' | 'ingredients' | 'details',
      accordionToOpen?: LittleDetailsAccordionId,
    ) => {
      const container = scrollContainerRef.current;
      if (!container) return;
      if (accordionToOpen) {
        setOpenAccordionId(accordionToOpen);
      }
      const target = container.querySelector<HTMLElement>(`#pd-${sectionId}`);
      if (!target) return;
      navLockUntilRef.current = performance.now() + 480;
      setActiveNav(sectionId);
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const nextTop = Math.max(
        0,
        container.scrollTop + (targetRect.top - containerRect.top) - 68,
      );
      container.scrollTo({
        top: nextTop,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [reducedMotion],
  );

  const handleAddToBagClick = useCallback(() => {
    if (!productId) return;
    const activeVar = getVariantForFlavourAndPack(productId, selectedPackSize);
    if (!activeVar.purchaseEligible) return;
    onAddToCart(productId, quantity, selectedPackSize);
    setAddedFeedback(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
    }, 1800);
  }, [productId, quantity, selectedPackSize, onAddToCart]);

  const handleTouchStart = (e: TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (!experience || touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 38) return;
    if (delta < 0) {
      setGalleryIndex((i) => (i + 1) % experience.gallery.length);
    } else {
      setGalleryIndex(
        (i) => (i - 1 + experience.gallery.length) % experience.gallery.length,
      );
    }
  };

  if (
    !productId ||
    !product ||
    !productCopy ||
    !experience ||
    !otherId ||
    !otherProduct ||
    !otherCopy ||
    !otherExperience
  ) {
    return null;
  }

  const isCalm = productId === 'bergamot';
  const theme = product.theme;
  const activeFrame =
    experience.gallery[galleryIndex] ?? experience.gallery[0];
  const jarImageSrc = snapshots?.[productId] ?? experience.gallery[0].imageSrc;
  const otherJarSrc =
    snapshots?.[otherId] ?? otherExperience.gallery[0].imageSrc;

  const activeVariant = getVariantForFlavourAndPack(productId, selectedPackSize);
  const activePackHeroSrc =
    activeVariant.packagingFormat === 'jar'
      ? jarImageSrc
      : activeVariant.assets.primaryAsset;
  const flavourVariants = getVariantsForFlavour(productId);
  const variantTotalPaise = calculateVariantLineTotalPaise(
    activeVariant.variantId,
    quantity,
  );
  const variantCanPurchase =
    activeVariant.purchaseEligible && variantTotalPaise !== null;
  const variantTotalBites = calculateVariantTotalBites(
    activeVariant.variantId,
    quantity,
  );
  const unitPriceDisplay = formatVariantUnitPrice(
    activeVariant.variantId,
    language,
  );
  const totalDisplay = formatVariantLineTotal(
    activeVariant.variantId,
    quantity,
    language,
  );
  const otherUnitDisplay = formatUnitPrice(otherId);

  const accentColor = isCalm ? '#0B6477' : '#632E36';
  const heroPrimaryBtnClass = isCalm
    ? 'bg-[#FFFFFF] text-[#073D49] hover:bg-[#E5F3F5]'
    : 'bg-[#632E36] text-[#FFFFFF] hover:bg-[#482128]';
  const heroBorderColor = isCalm
    ? 'rgba(101, 196, 207, 0.30)'
    : 'rgba(99, 46, 54, 0.24)';
  const heroControlBg = isCalm
    ? 'rgba(7, 61, 73, 0.36)'
    : 'rgba(255, 240, 235, 0.52)';
  const heroMutedInk = isCalm ? '#E5F3F5' : '#632E36';
  const heroEyebrowInk = isCalm ? '#A4E5EC' : '#632E36';

  return (
    <div
      ref={scrollContainerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pd-hero-title"
      data-testid="product-details-experience"
      data-product-world={isCalm ? 'calm' : 'period'}
      data-product-id={productId}
      className="fixed inset-0 z-40 overflow-y-auto overflow-x-clip bg-[#FFFFFF] text-[#073D49] overscroll-contain"
      style={{
        opacity: entered ? 1 : 0,
        transform: entered ? 'none' : 'translate3d(0, 12px, 0)',
        transition: reducedMotion
          ? 'none'
          : `opacity 360ms ${EASE_OUT_EXPO}, transform 460ms ${EASE_OUT_EXPO}`,
      }}
    >
      {/* ================================================================
          COMPACT SINGLE-ROW PRODUCT DETAILS HEADER
         ================================================================ */}
      <header
        data-testid="product-details-header"
        className="sticky top-0 z-30 bg-[#FFFFFF]/96 backdrop-blur-md border-b border-[#E2E8F0]"
      >
        <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 h-[58px] sm:h-[62px] flex items-center justify-between gap-3">
          {/* Left: Back to Collection + HappiMe Wordmark */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              data-testid="pd-back-to-collection"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold tracking-[0.1em] uppercase text-[#073D49] hover:text-[#0B6477] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{ui.backToCollection}</span>
              <span className="sm:hidden">{ui.backShort}</span>
            </button>

            <span
              aria-hidden="true"
              className="hidden sm:block h-4 w-[1px] bg-[#CBD5E1]"
            />

            <span
              className="font-display font-extrabold normal-case text-[17px] sm:text-[18px] tracking-[-0.03em] text-[#073D49] select-none shrink-0"
              style={{ textTransform: 'none' }}
            >
              {BRAND_NAME}
            </span>
          </div>

          {/* Center (Desktop): Product Switcher + Minimal 3-Link Internal Nav */}
          <div className="hidden lg:flex items-center gap-6">
            <div
              role="group"
              aria-label="Switch HappiMe product"
              data-testid="pd-product-switcher-desktop"
              className="inline-flex items-center p-1 bg-[#F7FAFA] border border-[#E2E8F0]"
            >
              {FLAVOUR_LIST.map((item) => {
                const selected = item.id === productId;
                const itemCalm = item.id === 'bergamot';
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    data-testid={`pd-switch-${item.id}`}
                    onClick={() => onSwitchProduct(item.id)}
                    className="min-h-[34px] px-3.5 text-[11px] font-extrabold tracking-[0.08em] uppercase transition-colors duration-200 cursor-pointer whitespace-nowrap"
                    style={
                      selected
                        ? {
                            backgroundColor: itemCalm ? '#0B6477' : '#632E36',
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: '#475569',
                          }
                    }
                  >
                    {item.shortName}
                  </button>
                );
              })}
            </div>

            <nav
              aria-label="Product sections"
              data-testid="pd-section-nav"
              className="flex items-center gap-5"
            >
              {navItems.map((item) => {
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`pd-nav-${item.id}`}
                    aria-current={active ? 'location' : undefined}
                    onClick={() => scrollToSection(item.id)}
                    className="relative py-2 text-[11.5px] font-bold tracking-[0.11em] uppercase transition-colors cursor-pointer whitespace-nowrap"
                    style={{ color: active ? accentColor : '#64748B' }}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-[2px] transition-opacity duration-200"
                      style={{
                        backgroundColor: accentColor,
                        opacity: active ? 1 : 0,
                      }}
                    />
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Shared Bag + Close */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="pd-open-bag"
              onClick={onOpenCart}
              aria-label={`${ui.bagLabel}, ${cartCount}`}
              className="min-h-[44px] sm:min-h-[40px] px-3.5 sm:px-4 inline-flex items-center gap-2 bg-[#073D49] text-[#FFFFFF] hover:bg-[#0B6477] text-[11px] sm:text-xs font-extrabold tracking-[0.08em] uppercase transition-colors cursor-pointer tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{ui.bagLabel}</span>
              <span data-testid="pd-bag-count">({cartCount})</span>
            </button>

            <button
              ref={closeButtonRef}
              type="button"
              data-testid="pd-close-btn"
              onClick={onClose}
              aria-label={ui.closeAria}
              className="w-11 h-11 sm:w-10 sm:h-10 inline-flex items-center justify-center border border-[#E2E8F0] text-[#073D49] hover:bg-[#F7FAFA] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================
          SECTION 01 — THE PRODUCT HERO (Cinematic Brand-World Showcase)
         ================================================================ */}
      <section
        id="pd-overview"
        data-testid="pd-hero-section"
        className="relative overflow-hidden chromatic-transition"
        style={{
          backgroundColor: theme.heroBg,
          color: theme.heroInk,
        }}
      >
        {/* Subtle studio light depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isCalm
              ? 'radial-gradient(circle at 30% 44%, rgba(101, 196, 207, 0.26) 0%, rgba(11, 100, 119, 0) 60%)'
              : 'radial-gradient(circle at 30% 44%, rgba(255, 240, 235, 0.42) 0%, rgba(247, 181, 173, 0) 60%)',
          }}
        />

        <div className="relative z-10 happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 pt-5 pb-12 sm:pt-7 sm:pb-16 lg:py-14 xl:py-16">
          {/* Mobile-Only Compact Product Switcher */}
          <div className="lg:hidden mb-5">
            <div
              role="group"
              aria-label="Switch HappiMe product"
              data-testid="pd-product-switcher-mobile"
              className="grid grid-cols-2 p-1"
              style={{
                backgroundColor: heroControlBg,
                border: `1px solid ${heroBorderColor}`,
              }}
            >
              {FLAVOUR_LIST.map((item) => {
                const selected = item.id === productId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    data-testid={`pd-mobile-switch-${item.id}`}
                    onClick={() => onSwitchProduct(item.id)}
                    className="min-h-[44px] px-3 text-[11px] font-extrabold tracking-[0.08em] uppercase transition-colors cursor-pointer whitespace-nowrap"
                    style={
                      selected
                        ? {
                            backgroundColor: isCalm ? '#FFFFFF' : '#632E36',
                            color: isCalm ? '#073D49' : '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: theme.heroInk,
                          }
                    }
                  >
                    {item.indexLabel} — {item.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-14 items-center">
            {/* LEFT (7 cols) — Dominant Hero Product Visual Stage + Minimal 4-Frame Gallery */}
            <div
              data-gallery-region="true"
              className="lg:col-span-7 min-w-0 space-y-3.5"
            >
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative overflow-hidden aspect-[4/3.6] sm:aspect-[16/11.5] lg:aspect-[16/12.2] flex items-center justify-center"
                style={{
                  backgroundColor: isCalm
                    ? 'rgba(7, 61, 73, 0.28)'
                    : 'rgba(255, 240, 235, 0.22)',
                  border: `1px solid ${heroBorderColor}`,
                }}
              >
                {/* Oversized CALM / PERIOD Typography behind the product */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-display font-extrabold uppercase tracking-[-0.04em] leading-none"
                  style={{
                    fontSize: 'clamp(4.6rem, 15vw, 11.5rem)',
                    color: isCalm
                      ? 'rgba(255, 255, 255, 0.12)'
                      : 'rgba(99, 46, 54, 0.12)',
                    opacity: entered ? 1 : 0,
                    transform: entered
                      ? 'translate3d(0, -50%, 0) scale(1)'
                      : 'translate3d(0, -45%, 0) scale(0.96)',
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 540ms ${EASE_OUT_EXPO} 60ms, transform 640ms ${EASE_OUT_EXPO} 60ms`,
                  }}
                >
                  {experience.displayWord}
                </span>

                {/* Active Gallery Frame */}
                <div
                  key={`${productId}-${activeFrame.id}`}
                  data-testid="pd-gallery-active-frame"
                  className="relative z-10 w-full h-full flex items-center justify-center pd-gallery-enter"
                >
                  {activeFrame.kind === 'hero-duo' ? (
                    /* Frame 0: Dominant Authentic Jar + Branded Individual Wrapper beside it */
                    <div className="relative w-full h-full flex items-center justify-center px-5 py-6 sm:px-10 sm:py-8">
                      {/* Grounded studio floor shadow */}
                      <div
                        aria-hidden="true"
                        className="absolute bottom-[10%] left-1/2 -translate-x-1/2 w-[56%] h-7 rounded-full blur-xl pointer-events-none"
                        style={{
                          backgroundColor: isCalm
                            ? 'rgba(5, 45, 54, 0.54)'
                            : 'rgba(72, 33, 40, 0.30)',
                        }}
                      />

                      {/* Restrained Dark Chocolate Studio Accent tucked cleanly behind wrapper */}
                      <div
                        aria-hidden="true"
                        className="hidden sm:block absolute bottom-[12%] right-[12%] w-24 h-24 lg:w-28 lg:h-28 overflow-hidden opacity-90 pointer-events-none"
                        style={{
                          boxShadow: '0 18px 30px -12px rgba(15, 10, 6, 0.5)',
                          transform: entered
                            ? 'translate3d(0, 0, 0) rotate(6deg)'
                            : 'translate3d(12px, 10px, 0) rotate(10deg)',
                          opacity: entered ? 0.92 : 0,
                          transition: reducedMotion
                            ? 'none'
                            : `opacity 560ms ${EASE_OUT_EXPO} 190ms, transform 640ms ${EASE_OUT_EXPO} 190ms`,
                        }}
                      >
                        <img
                          src={DARK_CHOCOLATE_ACCENT_IMG}
                          alt=""
                          className="w-full h-full object-cover scale-110"
                        />
                      </div>

                      {/* Dominant Original HappiMe Jar */}
                      <div
                        className="relative z-10 h-[84%] sm:h-[88%] flex items-center justify-center -translate-x-[6%] sm:-translate-x-[8%]"
                        style={{
                          opacity: entered ? 1 : 0,
                          transform: entered
                            ? 'translate3d(-6%, 0, 0) scale(1)'
                            : 'translate3d(-6%, 16px, 0) scale(0.96)',
                          transition: reducedMotion
                            ? 'none'
                            : `opacity 520ms ${EASE_OUT_EXPO} 80ms, transform 620ms ${EASE_OUT_EXPO} 80ms`,
                        }}
                      >
                        {activePackHeroSrc ? (
                          <img
                            src={activePackHeroSrc}
                            alt={`${productCopy.name} — ${activeVariant.packSize} Bites ${activeVariant.packName}`}
                            className="h-full w-auto max-w-full object-contain drop-shadow-[0_24px_34px_rgba(5,45,54,0.34)]"
                          />
                        ) : (
                          <div className="w-44 h-64">
                            <BottleFallbackSvg flavourId={productId} />
                          </div>
                        )}
                      </div>

                      {/* Authentic Individual Branded Chocolate Wrapper seated beside the jar */}
                      <div
                        className="relative z-20 self-end mb-2 sm:mb-4 -ml-5 sm:-ml-6"
                        style={{
                          opacity: entered ? 1 : 0,
                          transform: entered
                            ? 'translate3d(0, 0, 0) rotate(5deg)'
                            : 'translate3d(16px, 14px, 0) rotate(9deg)',
                          transition: reducedMotion
                            ? 'none'
                            : `opacity 520ms ${EASE_OUT_EXPO} 200ms, transform 640ms ${EASE_OUT_EXPO} 200ms`,
                        }}
                      >
                        <ProductWrapperShowcase
                          flavourId={productId}
                          stage={0}
                          size="hero-mini"
                          reducedMotion={reducedMotion}
                        />
                      </div>
                    </div>
                  ) : activeFrame.kind === 'wrapper' ? (
                    <div className="p-6 sm:p-10 flex items-center justify-center">
                      <ProductWrapperShowcase
                        flavourId={productId}
                        stage={0}
                        size="compact"
                        reducedMotion={reducedMotion}
                      />
                    </div>
                  ) : activeFrame.objectFit === 'cover' ? (
                    <img
                      src={activeFrame.imageSrc}
                      alt={activeFrame.alt}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full p-5 sm:p-10 flex items-center justify-center">
                      <img
                        src={activeFrame.imageSrc}
                        alt={activeFrame.alt}
                        className="max-w-full max-h-full object-contain drop-shadow-[0_18px_28px_rgba(5,45,54,0.28)]"
                      />
                    </div>
                  )}
                </div>

                {/* Enlarge / Lightbox Trigger */}
                <button
                  type="button"
                  data-testid="pd-gallery-enlarge"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={ui.enlargeAria}
                  className="absolute top-3.5 right-3.5 z-20 w-10 h-10 inline-flex items-center justify-center transition-opacity hover:opacity-85 cursor-pointer"
                  style={{
                    backgroundColor: isCalm
                      ? 'rgba(7, 61, 73, 0.78)'
                      : 'rgba(72, 33, 40, 0.80)',
                    color: '#FFFFFF',
                  }}
                >
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                </button>

                {/* Prev / Next Gallery Arrows */}
                <button
                  type="button"
                  onClick={() =>
                    setGalleryIndex(
                      (i) =>
                        (i - 1 + experience.gallery.length) %
                        experience.gallery.length,
                    )
                  }
                  aria-label={ui.prevFrameAria}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 inline-flex items-center justify-center transition-opacity hover:opacity-85 cursor-pointer"
                  style={{
                    backgroundColor: isCalm
                      ? 'rgba(7, 61, 73, 0.72)'
                      : 'rgba(72, 33, 40, 0.76)',
                    color: '#FFFFFF',
                  }}
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setGalleryIndex((i) => (i + 1) % experience.gallery.length)
                  }
                  aria-label={ui.nextFrameAria}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 inline-flex items-center justify-center transition-opacity hover:opacity-85 cursor-pointer"
                  style={{
                    backgroundColor: isCalm
                      ? 'rgba(7, 61, 73, 0.72)'
                      : 'rgba(72, 33, 40, 0.76)',
                    color: '#FFFFFF',
                  }}
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              {/* Minimal 4-Frame Thumbnail Row */}
              <div
                role="tablist"
                aria-label="Product photographs"
                className="grid grid-cols-4 gap-2.5 sm:gap-3"
              >
                {experience.gallery.map((frame, idx) => {
                  const selected = idx === galleryIndex;
                  return (
                    <button
                      key={frame.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      data-testid={`pd-thumb-${idx}`}
                      onClick={() => setGalleryIndex(idx)}
                      className="group flex flex-col gap-1.5 text-left cursor-pointer"
                    >
                      <div
                        className="relative aspect-[4/3] w-full overflow-hidden flex items-center justify-center transition-all duration-200"
                        style={{
                          backgroundColor: isCalm
                            ? 'rgba(7, 61, 73, 0.36)'
                            : 'rgba(255, 240, 235, 0.40)',
                          border: selected
                            ? `2px solid ${isCalm ? '#65C4CF' : '#632E36'}`
                            : `1px solid ${heroBorderColor}`,
                          opacity: selected ? 1 : 0.74,
                        }}
                      >
                        <img
                          src={
                            frame.kind === 'hero-duo'
                              ? activePackHeroSrc
                              : frame.imageSrc
                          }
                          alt={frame.label}
                          className={
                            frame.objectFit === 'cover'
                              ? 'w-full h-full object-cover'
                              : 'w-full h-full object-contain p-1.5'
                          }
                        />
                      </div>
                      <span
                        className="text-[10.5px] font-extrabold tracking-[0.1em] uppercase"
                        style={{
                          color: selected ? theme.heroInk : heroMutedInk,
                          opacity: selected ? 1 : 0.78,
                        }}
                      >
                        {frame.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT (5 cols) — Clean Purchase-Focused Column */}
            <div className="lg:col-span-5 min-w-0 space-y-6">
              {/* Eyebrow + Masked Emotional Headline + Short Tagline + Concise Description */}
              <div className="space-y-3">
                <p
                  className="text-[11px] sm:text-xs font-extrabold tracking-[0.16em] uppercase"
                  style={{ color: heroEyebrowInk }}
                >
                  {experience.categoryEyebrow} · {productCopy.name}
                </p>

                <div className="overflow-hidden pb-1">
                  <h1
                    id="pd-hero-title"
                    data-testid="pd-hero-title"
                    className="font-display font-extrabold text-[clamp(2rem,8vw,2.85rem)] sm:text-[clamp(2.6rem,4.4vw,3.65rem)] leading-[0.99] tracking-[-0.035em] [text-wrap:balance]"
                    style={{
                      opacity: entered ? 1 : 0,
                      transform: entered
                        ? 'translate3d(0, 0, 0)'
                        : 'translate3d(0, 26px, 0)',
                      transition: reducedMotion
                        ? 'none'
                        : `opacity 520ms ${EASE_OUT_EXPO} 120ms, transform 620ms ${EASE_OUT_EXPO} 120ms`,
                    }}
                  >
                    <span className="block">{experience.heroHeadlineLines[0]}</span>
                    <span className="block">{experience.heroHeadlineLines[1]}</span>
                  </h1>
                </div>

                <p
                  data-testid="pd-hero-tagline"
                  className="font-display font-bold text-[17px] sm:text-[19.5px] leading-[1.3]"
                >
                  {experience.heroTagline}
                </p>

                <p
                  className="text-[15px] sm:text-[16px] leading-[1.6] max-w-[42ch]"
                  style={{ color: heroMutedInk }}
                >
                  {experience.heroDescription}
                </p>
              </div>

              {/* Pack Size, Price & Live Quantity Calculation */}
              <div
                className="pt-5 border-t space-y-5"
                style={{
                  borderColor: heroBorderColor,
                  opacity: entered ? 1 : 0,
                  transform: entered
                    ? 'translate3d(0, 0, 0)'
                    : 'translate3d(0, 14px, 0)',
                  transition: reducedMotion
                    ? 'none'
                    : `opacity 500ms ${EASE_OUT_EXPO} 220ms, transform 560ms ${EASE_OUT_EXPO} 220ms`,
                }}
              >
                {/* Synchronized 3-Option Pack Size Selector */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold tracking-[0.14em] uppercase">
                      {language === 'hi' ? 'पैक चुनें' : 'Choose Your Pack'}
                    </span>
                    <span className="text-[11px] font-bold opacity-85">
                      {language === 'hi'
                        ? activeVariant.packNameHi
                        : activeVariant.packName}{' '}
                      · {variantTotalBites}{' '}
                      {language === 'hi' ? 'बाइट्स' : 'bites'}
                    </span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label={language === 'hi' ? 'पैक चुनें' : 'Choose Your Pack'}
                    className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl"
                    style={{
                      backgroundColor: heroControlBg,
                      border: `1px solid ${heroBorderColor}`,
                    }}
                  >
                    {flavourVariants.map((variant) => {
                      const isSel = variant.packSize === selectedPackSize;
                      const variantPrice = formatVariantUnitPrice(
                        variant.variantId,
                        language,
                      );
                      return (
                        <button
                          key={variant.variantId}
                          type="button"
                          role="radio"
                          aria-checked={isSel}
                          data-testid={`pd-pack-${variant.packSize}`}
                          onClick={() =>
                            onSelectPackSize?.(productId, variant.packSize)
                          }
                          className="min-h-[68px] px-1.5 py-1.5 rounded-xl flex flex-col items-center justify-center text-center transition-colors duration-150 cursor-pointer"
                          style={
                            isSel
                              ? {
                                  backgroundColor: isCalm ? '#FFFFFF' : '#482128',
                                  color: isCalm ? '#073D49' : '#FFFFFF',
                                }
                              : {
                                  backgroundColor: 'transparent',
                                  color: theme.heroInk,
                                }
                          }
                        >
                          <span className="font-display font-extrabold text-[16px] leading-none tabular-nums">
                            {variant.packSize}{' '}
                            <span className="text-[9px] font-extrabold uppercase tracking-[0.08em]">
                              {language === 'hi' ? 'बाइट्स' : 'BITES'}
                            </span>
                          </span>
                          <span className="text-[9.5px] font-bold opacity-85 mt-1 leading-tight">
                            {language === 'hi' ? variant.packNameHi : variant.packName}
                          </span>
                          <span className="font-display font-extrabold text-[11.5px] leading-none mt-1 tabular-nums">
                            {variantPrice}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p
                    className="text-[12.5px] font-semibold leading-snug"
                    style={{ color: heroMutedInk }}
                  >
                    {language === 'hi'
                      ? activeVariant.emotionalTaglineHi
                      : activeVariant.emotionalTagline}
                  </p>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span
                        data-testid="pd-unit-price"
                        className="font-display font-extrabold text-[clamp(1.85rem,6.5vw,2.5rem)] leading-none tabular-nums"
                      >
                        {unitPriceDisplay}
                      </span>
                      {variantCanPurchase && quantity > 1 && (
                        <span
                          data-testid="pd-line-total"
                          className="font-display font-extrabold text-lg tabular-nums opacity-90"
                        >
                          · {quantity} × {unitPriceDisplay} = {totalDisplay}
                        </span>
                      )}
                    </div>
                    {!variantCanPurchase ? (
                      <p
                        className="text-[11px] font-bold tracking-[0.04em] opacity-85"
                        style={{ color: heroMutedInk }}
                      >
                        {language === 'hi'
                          ? 'विज़ुअल प्रीव्यू · इस पैक की कीमत अभी लंबित है'
                          : 'Selectable for visual preview · Verified price pending before checkout'}
                      </p>
                    ) : !HAPPIME_PRICING_CONFIG.pricingApproved ? (
                      <p
                        className="text-[11px] font-bold tracking-[0.08em] uppercase opacity-80"
                        style={{ color: heroMutedInk }}
                      >
                        {ui.previewPriceNote}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Quantity Selector + Primary Add to Bag CTA */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[11px] font-extrabold tracking-[0.14em] uppercase">
                      {ui.quantityLabel}
                    </span>

                    <div
                      className="inline-flex items-center rounded-full p-0.5"
                      style={{
                        backgroundColor: heroControlBg,
                        border: `1px solid ${heroBorderColor}`,
                        opacity: variantCanPurchase ? 1 : 0.5,
                      }}
                    >
                      <button
                        type="button"
                        data-testid="pd-qty-minus"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={!variantCanPurchase || quantity <= 1}
                        aria-label={`Decrease ${productCopy.name} quantity`}
                        className="w-11 h-11 rounded-full inline-flex items-center justify-center cursor-pointer disabled:opacity-35 transition-opacity"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <span
                        key={quantity}
                        data-testid="pd-qty-value"
                        className="w-11 text-center font-display font-extrabold text-base tabular-nums pairing-qty-tick"
                      >
                        {quantity}
                      </span>
                      <button
                        type="button"
                        data-testid="pd-qty-plus"
                        onClick={() => setQuantity((q) => Math.min(12, q + 1))}
                        disabled={!variantCanPurchase || quantity >= 12}
                        aria-label={`Increase ${productCopy.name} quantity`}
                        className="w-11 h-11 rounded-full inline-flex items-center justify-center cursor-pointer disabled:opacity-35 transition-opacity"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <button
                    ref={heroCtaRef}
                    type="button"
                    data-testid="pd-add-to-bag"
                    disabled={!variantCanPurchase}
                    onClick={handleAddToBagClick}
                    className={`w-full min-h-[56px] px-6 py-4 rounded-full inline-flex items-center justify-center gap-2.5 text-[13px] font-extrabold tracking-[0.1em] uppercase transition-[background-color,transform] duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed tabular-nums ${heroPrimaryBtnClass}`}
                  >
                    {!variantCanPurchase ? (
                      <span>
                        {language === 'hi'
                          ? 'कीमत जल्द आ रही है · जल्द उपलब्ध'
                          : 'Price Pending · Coming Soon'}
                      </span>
                    ) : addedFeedback ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{ui.addedToBagLabel}</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {ui.addToBagPrefix} — {totalDisplay}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* Compact Direct Links to Product Information */}
                <div
                  className="pt-4 border-t flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] font-bold tracking-[0.09em] uppercase"
                  style={{ borderColor: heroBorderColor }}
                >
                  <button
                    type="button"
                    onClick={() => scrollToSection('ingredients')}
                    className="hover:underline underline-offset-4 cursor-pointer"
                  >
                    {ui.quickLinks.ingredients} ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('details', 'nutrition')}
                    className="hover:underline underline-offset-4 cursor-pointer"
                  >
                    {ui.quickLinks.nutritionPack} ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('details', 'faqs')}
                    className="hover:underline underline-offset-4 cursor-pointer"
                  >
                    {ui.quickLinks.faqs} ↓
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION 02 — INSIDE EVERY BITE (Visual Reveal + 4 Editorial Ingredients)
         ================================================================ */}
      <section
        id="pd-ingredients"
        ref={insideSectionRef}
        data-testid="pd-ingredients-section"
        className="py-16 sm:py-20 lg:py-24 bg-[#FFFFFF] text-[#073D49]"
      >
        <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 space-y-10 sm:space-y-12 lg:space-y-14">
          {/* Editorial Section Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2.5">
              <p
                className="text-[11px] sm:text-xs font-extrabold tracking-[0.18em] uppercase"
                style={{ color: accentColor }}
              >
                {experience.storyEyebrow}
              </p>
              <h2 className="font-display font-extrabold text-[clamp(1.95rem,7.5vw,3.3rem)] leading-[0.99] tracking-[-0.035em] text-[#073D49]">
                <span className="block">{experience.storyHeadlineLines[0]}</span>
                <span className="block" style={{ color: accentColor }}>
                  {experience.storyHeadlineLines[1]}
                </span>
              </h2>
            </div>

            <p className="text-[15.5px] sm:text-[17px] leading-[1.6] text-[#475569] max-w-[42ch] lg:text-right">
              {experience.storyBody}
            </p>
          </div>

          {/* Balanced Editorial Composition: LEFT Signature Chocolate Reveal | RIGHT 2×2 Numbered Ingredients */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 xl:gap-14 items-center">
            {/* LEFT (5 cols): Short Signature Chocolate Reveal inside Dedicated Visual Stage */}
            <div className="lg:col-span-5 min-w-0">
              <div
                data-testid="pd-chocolate-reveal-stage"
                className="relative overflow-hidden p-6 sm:p-8 flex flex-col items-center justify-between gap-6"
                style={{
                  backgroundColor: isCalm ? '#073D49' : '#482128',
                }}
              >
                {/* Restrained atmospheric dark-chocolate texture backdrop */}
                <img
                  src={DARK_CHOCOLATE_ACCENT_IMG}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-18 mix-blend-luminosity"
                />

                <div className="relative z-10 w-full flex items-center justify-between gap-3">
                  <span
                    className="text-[10.5px] font-extrabold tracking-[0.16em] uppercase"
                    style={{ color: isCalm ? '#65C4CF' : '#F7B5AD' }}
                  >
                    {experience.wrapperArtworkName}
                  </span>

                  {/* Minimal 2-state Sealed / Unwrap Replay Toggle */}
                  <div
                    role="group"
                    aria-label="Wrapper reveal control"
                    className="inline-flex items-center p-0.5 border border-[#FFFFFF]/25 bg-[#000000]/20"
                  >
                    <button
                      type="button"
                      data-testid="pd-unwrap-sealed"
                      aria-pressed={unwrapStage === 0}
                      onClick={() => {
                        clearUnwrapTimers();
                        setUnwrapStage(0);
                      }}
                      className={`px-2.5 py-1 text-[10px] font-extrabold tracking-[0.1em] uppercase transition-colors cursor-pointer ${
                        unwrapStage === 0
                          ? 'bg-[#FFFFFF] text-[#073D49]'
                          : 'text-[#FFFFFF]/80 hover:text-[#FFFFFF]'
                      }`}
                    >
                      {ui.unwrapActionSealed}
                    </button>
                    <button
                      type="button"
                      data-testid="pd-unwrap-open"
                      aria-pressed={unwrapStage > 0}
                      onClick={() => triggerUnwrapSequence(true)}
                      className={`px-2.5 py-1 text-[10px] font-extrabold tracking-[0.1em] uppercase transition-colors cursor-pointer ${
                        unwrapStage > 0
                          ? 'bg-[#FFFFFF] text-[#073D49]'
                          : 'text-[#FFFFFF]/80 hover:text-[#FFFFFF]'
                      }`}
                    >
                      {ui.unwrapActionOpen}
                    </button>
                  </div>
                </div>

                {/* Authentic Individual Wrapper Seam-First Unwrap */}
                <div
                  className="relative z-10 py-3 sm:py-5 flex items-center justify-center"
                  style={{
                    opacity: insideVisible ? 1 : 0,
                    transform: insideVisible
                      ? 'translate3d(0, 0, 0) scale(1)'
                      : 'translate3d(0, 14px, 0) scale(0.96)',
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 560ms ${EASE_OUT_EXPO}, transform 640ms ${EASE_OUT_EXPO}`,
                  }}
                >
                  <ProductWrapperShowcase
                    flavourId={productId}
                    stage={unwrapStage}
                    size="compact"
                    reducedMotion={reducedMotion}
                  />
                </div>

                <p className="relative z-10 text-[11px] font-medium text-[#FFFFFF]/75 text-center">
                  {ui.unwrapCaptionPrefix} · {experience.wrapperArtworkName}
                </p>
              </div>
            </div>

            {/* RIGHT (7 cols): Four Numbered Editorial Ingredient Highlights (Zero Generic Cards) */}
            <div className="lg:col-span-7 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-x-8 lg:gap-x-10 gap-y-8 sm:gap-y-10">
              {experience.ingredients.map((item, idx) => (
                <article
                  key={item.index}
                  data-testid={`pd-ingredient-${idx}`}
                  className="min-w-0 pt-5 border-t border-[#E2E8F0] space-y-2.5"
                  style={{
                    opacity: insideVisible ? 1 : 0,
                    transform: insideVisible
                      ? 'translate3d(0, 0, 0)'
                      : 'translate3d(0, 16px, 0)',
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 500ms ${EASE_OUT_EXPO} ${100 + idx * 80}ms, transform 560ms ${EASE_OUT_EXPO} ${100 + idx * 80}ms`,
                  }}
                >
                  <span
                    className="block font-display font-extrabold text-[13px] tracking-[0.14em] tabular-nums"
                    style={{ color: accentColor }}
                  >
                    {item.index}
                  </span>
                  <h3 className="font-display font-extrabold text-[22px] sm:text-[25px] leading-[1.12] tracking-[-0.02em] text-[#073D49]">
                    {item.title}
                  </h3>
                  <p className="text-[15px] sm:text-[15.5px] leading-[1.6] text-[#475569]">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION 03 — THE LITTLE DETAILS (Compact Expandable Product Information)
         ================================================================ */}
      <section
        id="pd-details"
        data-testid="pd-details-section"
        className="py-16 sm:py-20 lg:py-22 text-[#073D49] border-t border-[#E2E8F0]"
        style={{ backgroundColor: isCalm ? '#E5F3F5' : '#FFF0EB' }}
      >
        <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Masthead + Always-Visible Compact Essential Summary */}
            <div className="lg:col-span-4 min-w-0 space-y-5">
              <h2 className="font-display font-extrabold text-[clamp(1.95rem,7vw,3.05rem)] leading-[0.99] tracking-[-0.035em] text-[#073D49]">
                <span className="block">{experience.infoHeadlineLines[0]}</span>
                <span className="block" style={{ color: accentColor }}>
                  {experience.infoHeadlineLines[1]}
                </span>
              </h2>

              <ul className="space-y-2.5 pt-1">
                {experience.packSummaryPoints.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-[14px] font-semibold text-[#334155]"
                  >
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 mt-1.5 shrink-0"
                      style={{ backgroundColor: accentColor }}
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right: 4 Clean Editorial Expandable Information Groups */}
            <div
              className="lg:col-span-8 min-w-0 divide-y border-y"
              style={{
                borderColor: isCalm ? '#C4E2E7' : '#F2D5CE',
              }}
            >
              {ACCORDION_ORDER.map(({ id, num }) => {
                const isOpen = openAccordionId === id;
                const title = ui.detailsAccordionTitles[id];
                const panelId = `pd-detail-panel-${id}`;

                return (
                  <div
                    key={id}
                    data-testid={`pd-accordion-${id}`}
                    style={{ borderColor: isCalm ? '#C4E2E7' : '#F2D5CE' }}
                  >
                    <button
                      type="button"
                      data-testid={`pd-accordion-trigger-${id}`}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() =>
                        setOpenAccordionId((cur) => (cur === id ? null : id))
                      }
                      className="w-full min-h-[64px] py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <div className="flex items-baseline gap-4 min-w-0">
                        <span
                          className="font-display font-extrabold text-xs tracking-[0.14em] tabular-nums shrink-0"
                          style={{ color: accentColor }}
                        >
                          {num}
                        </span>
                        <span className="font-display font-extrabold text-[18px] sm:text-[21px] leading-snug text-[#073D49] group-hover:opacity-80 transition-opacity">
                          {title}
                        </span>
                      </div>

                      <span
                        aria-hidden="true"
                        className="w-9 h-9 inline-flex items-center justify-center shrink-0 border border-[#CBD5E1] text-[#073D49] bg-[#FFFFFF] transition-colors"
                      >
                        {isOpen ? (
                          <Minus className="w-4 h-4" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {/* Smooth Natural-Height CSS Grid Accordion Panel (Zero Clipping) */}
                    <div
                      id={panelId}
                      role="region"
                      aria-label={title}
                      className="grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        gridTemplateRows: isOpen ? '1fr' : '0fr',
                        opacity: isOpen ? 1 : 0,
                      }}
                    >
                      <div className="overflow-hidden">
                        <div className="pb-6 sm:pb-7 pl-0 sm:pl-9 space-y-4">
                          {id === 'ingredients-allergens' && (
                            <div className="space-y-3 text-[14.5px] leading-[1.65] text-[#334155]">
                              <p>{experience.completeIngredientsDeclaration}</p>
                              <div className="pt-2 border-t border-[#E2E8F0]">
                                <p className="text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#073D49] mb-1">
                                  {ui.allergensLabel}
                                </p>
                                <p className="text-[13.5px] text-[#475569]">
                                  {experience.allergenNotice}
                                </p>
                              </div>
                            </div>
                          )}

                          {id === 'nutrition' && (
                            <div className="space-y-3">
                              <p className="text-[13.5px] leading-[1.6] text-[#475569]">
                                {experience.nutritionSummaryNote}
                              </p>
                              <div className="overflow-x-auto bg-[#FFFFFF] border border-[#E2E8F0]">
                                <table
                                  data-testid="pd-nutrition-table"
                                  className="w-full min-w-[420px] text-left border-collapse"
                                >
                                  <thead>
                                    <tr className="bg-[#F7FAFA] border-b border-[#E2E8F0]">
                                      <th
                                        scope="col"
                                        className="px-4 py-3 text-[11px] font-extrabold tracking-[0.12em] uppercase text-[#073D49]"
                                      >
                                        {ui.nutritionCols.nutrient}
                                      </th>
                                      <th
                                        scope="col"
                                        className="px-4 py-3 text-[11px] font-extrabold tracking-[0.12em] uppercase text-[#073D49]"
                                      >
                                        {ui.nutritionCols.per100g}
                                      </th>
                                      <th
                                        scope="col"
                                        className="px-4 py-3 text-[11px] font-extrabold tracking-[0.12em] uppercase text-[#073D49]"
                                      >
                                        {ui.nutritionCols.perServing}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#E2E8F0] text-[13.5px]">
                                    {experience.nutritionRows.map((row) => (
                                      <tr
                                        key={row.id}
                                        className={
                                          row.highlight ? 'bg-[#F7FAFA]' : ''
                                        }
                                      >
                                        <th
                                          scope="row"
                                          className="px-4 py-3 font-bold text-[#073D49]"
                                        >
                                          {row.nutrient}
                                        </th>
                                        <td className="px-4 py-3 text-[#475569] tabular-nums">
                                          {row.per100g}
                                        </td>
                                        <td className="px-4 py-3 text-[#475569] tabular-nums">
                                          {row.perServing}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}

                          {id === 'pack-storage' && (
                            <dl
                              data-testid="pd-pack-specs-list"
                              className="divide-y divide-[#E2E8F0] bg-[#FFFFFF] border border-[#E2E8F0]"
                            >
                              {experience.packSpecs.map((spec) => (
                                <div
                                  key={spec.id}
                                  className="px-4 py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4"
                                >
                                  <dt className="sm:col-span-4 text-[11.5px] font-extrabold tracking-[0.1em] uppercase text-[#475569]">
                                    {spec.label}
                                  </dt>
                                  <dd className="sm:col-span-8 text-[14px] leading-[1.55] text-[#073D49]">
                                    {spec.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          )}

                          {id === 'faqs' && (
                            <div
                              data-testid="pd-faqs-list"
                              className="space-y-4"
                            >
                              {experience.faqs.map((faq) => (
                                <div
                                  key={faq.id}
                                  className="pb-4 border-b border-[#E2E8F0] last:border-b-0 last:pb-0 space-y-1.5"
                                >
                                  <h3 className="font-display font-extrabold text-[15.5px] text-[#073D49]">
                                    {faq.question}
                                  </h3>
                                  <p className="text-[14px] leading-[1.6] text-[#475569]">
                                    {faq.answer}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          PRODUCT EMOTIONAL CLOSING STATEMENT
         ================================================================ */}
      <section
        data-testid="pd-emotional-closing"
        className="py-12 sm:py-16 bg-[#FFFFFF] text-[#073D49] border-t border-[#E2E8F0]"
      >
        <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2.5">
            <span className="inline-flex items-center" aria-hidden="true">
              <span
                className="block w-8 h-[3px]"
                style={{ backgroundColor: accentColor }}
              />
            </span>
            <h2 className="font-display font-extrabold text-[clamp(1.95rem,7.4vw,3.2rem)] leading-[0.99] tracking-[-0.035em] text-[#073D49]">
              <span className="block">{experience.closingHeadlineLines[0]}</span>
              <span className="block" style={{ color: accentColor }}>
                {experience.closingHeadlineLines[1]}
              </span>
            </h2>
          </div>
          <p className="text-[15.5px] sm:text-[17px] leading-[1.6] text-[#475569] max-w-[40ch] lg:text-right">
            {experience.closingSupporting}
          </p>
        </div>
      </section>

      {/* ================================================================
          SECTION 04 — DISCOVER THE OTHER SIDE (Compact Opposite Brand Campaign)
         ================================================================ */}
      <section
        data-testid="pd-discover-other"
        className="relative overflow-hidden py-14 sm:py-16 lg:py-20 chromatic-transition"
        style={{
          backgroundColor: otherProduct.theme.heroBg,
          color: otherProduct.theme.heroInk,
        }}
      >
        <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Authentic Other Product Jar + Oversized Background Wordmark */}
            <div className="lg:col-span-5 relative flex items-center justify-center py-4">
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute font-display font-extrabold uppercase tracking-[-0.04em] leading-none"
                style={{
                  fontSize: 'clamp(4.4rem, 13vw, 8.2rem)',
                  color:
                    otherId === 'bergamot'
                      ? 'rgba(255, 255, 255, 0.13)'
                      : 'rgba(99, 46, 54, 0.13)',
                }}
              >
                {otherExperience.displayWord}
              </span>
              <div className="relative z-10 h-[210px] sm:h-[250px] flex items-center justify-center">
                {otherJarSrc ? (
                  <img
                    src={otherJarSrc}
                    alt={`${otherCopy.name} jar`}
                    className="h-full w-auto object-contain drop-shadow-[0_20px_28px_rgba(5,45,54,0.3)]"
                  />
                ) : (
                  <div className="w-36 h-52">
                    <BottleFallbackSvg flavourId={otherId} />
                  </div>
                )}
              </div>
            </div>

            {/* Editorial Pitch + Explore & Quick Add Actions */}
            <div className="lg:col-span-7 space-y-4">
              <p
                className="text-[11px] sm:text-xs font-extrabold tracking-[0.18em] uppercase"
                style={{
                  color: otherId === 'bergamot' ? '#A4E5EC' : '#632E36',
                }}
              >
                <BrandText text={ui.discoverOtherEyebrow} />
              </p>
              <h2 className="font-display font-extrabold text-[clamp(2rem,7vw,3.4rem)] leading-[0.98] tracking-[-0.035em]">
                {otherCopy.name}
              </h2>
              <p className="text-[16px] sm:text-[17.5px] leading-[1.55] opacity-90 max-w-[40ch]">
                {otherExperience.heroTagline} — {otherUnitDisplay}
              </p>

              <div className="pt-2 pb-[calc(var(--mobile-shell-bottom-height,124px)+24px)] lg:pb-0 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  data-testid="pd-explore-other"
                  onClick={() => onSwitchProduct(otherId)}
                  className={`w-full sm:w-auto min-h-[52px] px-7 py-3.5 inline-flex items-center justify-center gap-2.5 text-[12.5px] font-extrabold tracking-[0.1em] uppercase transition-colors cursor-pointer ${
                    otherId === 'bergamot'
                      ? 'bg-[#FFFFFF] text-[#073D49] hover:bg-[#E5F3F5]'
                      : 'bg-[#632E36] text-[#FFFFFF] hover:bg-[#482128]'
                  }`}
                >
                  <span>
                    {ui.exploreOtherPrefix} {otherCopy.name}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  data-testid="pd-quick-add-other"
                  onClick={() => onAddToCart(otherId, 1)}
                  className="w-full sm:w-auto min-h-[52px] px-6 py-3.5 inline-flex items-center justify-center gap-2 text-[12.5px] font-extrabold tracking-[0.09em] uppercase transition-opacity hover:opacity-85 cursor-pointer tabular-nums"
                  style={{
                    backgroundColor:
                      otherId === 'bergamot'
                        ? 'rgba(7, 61, 73, 0.36)'
                        : 'rgba(255, 240, 235, 0.52)',
                    border: `1px solid ${
                      otherId === 'bergamot'
                        ? 'rgba(101, 196, 207, 0.36)'
                        : 'rgba(99, 46, 54, 0.28)'
                    }`,
                    color: otherProduct.theme.heroInk,
                  }}
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {ui.addToBagPrefix} — {otherUnitDisplay}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          ACCESSIBLE GALLERY LIGHTBOX MODAL
         ================================================================ */}
      {lightboxOpen && (
        <div
          data-testid="pd-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeFrame.alt}
          className="fixed inset-0 z-50 bg-[#052D36]/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative w-full max-w-[920px] max-h-[88vh] flex flex-col items-center justify-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={ui.closeLightboxAria}
              className="self-end w-11 h-11 inline-flex items-center justify-center bg-[#FFFFFF] text-[#052D36] cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="w-full max-h-[74vh] flex items-center justify-center bg-[#FFFFFF]/6 border border-[#FFFFFF]/15 p-4 sm:p-8">
              {activeFrame.kind === 'wrapper' ? (
                <ProductWrapperShowcase
                  flavourId={productId}
                  stage={0}
                  reducedMotion={reducedMotion}
                />
              ) : (
                <img
                  src={
                    activeFrame.kind === 'hero-duo'
                      ? activePackHeroSrc
                      : activeFrame.imageSrc
                  }
                  alt={activeFrame.alt}
                  className="max-w-full max-h-[66vh] object-contain"
                />
              )}
            </div>

            <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#FFFFFF]/80 text-center">
              {activeFrame.label} · {productCopy.name}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

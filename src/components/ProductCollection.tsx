import { useEffect, useMemo, useRef, useState } from 'react';
import { FLAVOUR_LIST, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import {
  getBoutiqueSectionCopy,
  type PackSize,
} from '../utils/productVariants';
import { BoutiqueProductPanel } from './BoutiqueProductPanel';
import { HappiMePairingBuilder } from './HappiMePairingBuilder';
import {
  ProductInformationDisclosure,
  type ProductInfoSectionRequest,
} from './ProductInformationDisclosure';
import { BrandText } from './BrandText';
import type { LittleMomentId } from '../utils/littleMoments';

interface ProductCollectionProps {
  activeFlavour: FlavourId;
  selectedPackByFlavour: Record<FlavourId, PackSize>;
  selectedQtyByFlavour: Record<FlavourId, number>;
  collectionHandoffAlpha: number;
  reducedMotion?: boolean;
  snapshots: Record<FlavourId, string> | null;
  productInfoRequest?: ProductInfoSectionRequest | null;
  onSelectFlavour: (id: FlavourId) => void;
  onSelectPackSize: (id: FlavourId, packSize: PackSize) => void;
  onChangePackQuantity: (id: FlavourId, quantity: number) => void;
  onAddToCart: (id: FlavourId, quantity: number, packSize?: PackSize) => void;
  onBuyNow: (id: FlavourId, quantity: number, packSize?: PackSize) => void;
  onAddDuo: (bergamotQty: number, figQty: number) => void;
  onPairingSelectionChange?: (selection: { calmQty: number; periodQty: number }) => void;
  onLittleMomentChange?: (combinationId: LittleMomentId) => void;
  onPairingInViewChange?: (inView: boolean) => void;
}

export function ProductCollection({
  activeFlavour,
  selectedPackByFlavour,
  selectedQtyByFlavour,
  collectionHandoffAlpha,
  reducedMotion = false,
  snapshots,
  productInfoRequest = null,
  onSelectFlavour,
  onSelectPackSize,
  onChangePackQuantity,
  onAddToCart,
  onBuyNow,
  onAddDuo,
  onPairingSelectionChange,
  onLittleMomentChange,
  onPairingInViewChange,
}: ProductCollectionProps) {
  const { language } = useHappiMeLocale();
  const copy = useMemo(() => getBoutiqueSectionCopy(language), [language]);

  const boutiqueRef = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(reducedMotion);
  const [inView, setInView] = useState(false);

  // Pause decorative floating motion offscreen and trigger directional section reveal once
  useEffect(() => {
    if (reducedMotion) {
      setRevealed(true);
    }

    const node = boutiqueRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setRevealed(true);
        }
      },
      { threshold: 0.08, rootMargin: '80px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const revealClass = reducedMotion
    ? 'boutique-revealed boutique-reduced-motion'
    : revealed
      ? 'boutique-revealed'
      : 'boutique-waiting';

  return (
    <section
      id="collection"
      data-stage-scene="collection"
      data-testid="happime-product-boutique"
      className="relative z-10 scroll-mt-[56px] sm:scroll-mt-[62px] pt-14 pb-16 sm:py-20 lg:pt-20 lg:pb-24 bg-[#FFFFFF] text-[#111827]"
    >
      <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 space-y-12 sm:space-y-14 lg:space-y-16">
        {/* ================================================================
            THE HappiMe PRODUCT BOUTIQUE — Primary Shopping Experience
           ================================================================ */}
        <div
          ref={boutiqueRef}
          className={`boutique-shell space-y-8 sm:space-y-10 lg:space-y-12 ${revealClass}`}
        >
          {/* Editorial Section Masthead */}
          <div className="pb-7 sm:pb-8 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-8">
            <div className="space-y-3 max-w-[680px]">
              <p
                data-testid="boutique-eyebrow"
                className="boutique-reveal-eyebrow text-[11px] sm:text-xs font-extrabold tracking-[0.18em] uppercase text-[#0B6477]"
              >
                <BrandText text={copy.eyebrow} />
              </p>

              <h2
                data-testid="boutique-headline"
                className="font-display font-extrabold text-[clamp(2.05rem,8vw,3.75rem)] lg:text-[clamp(2.55rem,3.9vw,3.7rem)] leading-[0.98] tracking-[-0.035em] text-[#073D49] [text-wrap:balance]"
              >
                <span className="block overflow-hidden pb-1">
                  <span className="boutique-mask-line-1 block">
                    {copy.headlineLines[0]}
                  </span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <span className="boutique-mask-line-2 block text-[#0B6477]">
                    {copy.headlineLines[1]}
                  </span>
                </span>
              </h2>
            </div>

            <div className="boutique-reveal-desc space-y-2 max-w-[430px] lg:text-right">
              <p className="text-[15px] sm:text-[16px] leading-[1.58] text-[#334155] font-medium">
                {copy.supportingDescription}
              </p>
              <p className="text-[12px] font-bold tracking-[0.06em] text-[#64748B]">
                {copy.closingSignature}
              </p>
            </div>
          </div>

          {/* Two Equal-Importance Expansive Product Worlds */}
          <div className="boutique-grid">
            {FLAVOUR_LIST.map((product, index) => {
              const isActive = product.id === activeFlavour;
              const bottleOpacity = isActive ? collectionHandoffAlpha : 1;

              return (
                <BoutiqueProductPanel
                  key={product.id}
                  flavourId={product.id}
                  selectedPackSize={selectedPackByFlavour[product.id]}
                  packQuantity={selectedQtyByFlavour[product.id]}
                  isActiveFlavour={isActive}
                  bottleOpacity={bottleOpacity}
                  snapshotUrl={snapshots ? snapshots[product.id] : null}
                  sectionInView={inView}
                  reducedMotion={reducedMotion}
                  worldIndex={index}
                  onSelectFlavour={onSelectFlavour}
                  onSelectPackSize={onSelectPackSize}
                  onChangeQuantity={onChangePackQuantity}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                />
              );
            })}
          </div>
        </div>

        {/* ================================================================
            PRESERVED: THE HappiMe COLLECTION OF LITTLE MOMENTS (4 Combos)
           ================================================================ */}
        <HappiMePairingBuilder
          snapshots={snapshots}
          reducedMotion={reducedMotion}
          onAddDuo={onAddDuo}
          onSelectionChange={onPairingSelectionChange}
          onLittleMomentChange={onLittleMomentChange}
          onInViewChange={onPairingInViewChange}
        />

        {/* ================================================================
            ESSENTIAL PRODUCT INFORMATION & DISCLOSURES (Inline & Accessible)
           ================================================================ */}
        <ProductInformationDisclosure
          activeFlavour={activeFlavour}
          request={productInfoRequest}
        />
      </div>
    </section>
  );
}

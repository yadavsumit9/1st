import { FLAVOUR_LIST, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { ProductCard } from './ProductCard';
import { HappiMePairingBuilder } from './HappiMePairingBuilder';
import { BrandText } from './BrandText';
import type { LittleMomentId } from '../utils/littleMoments';

interface ProductCollectionProps {
  activeFlavour: FlavourId;
  collectionHandoffAlpha: number;
  reducedMotion?: boolean;
  snapshots: Record<FlavourId, string> | null;
  onSelectFlavour: (id: FlavourId) => void;
  onAddToCart: (id: FlavourId, quantity: number) => void;
  onAddDuo: (bergamotQty: number, figQty: number) => void;
  onOpenProductDetails: (id: FlavourId) => void;
  onPairingSelectionChange?: (selection: { calmQty: number; periodQty: number }) => void;
  onLittleMomentChange?: (combinationId: LittleMomentId) => void;
  onPairingInViewChange?: (inView: boolean) => void;
}

export function ProductCollection({
  activeFlavour,
  collectionHandoffAlpha,
  reducedMotion = false,
  snapshots,
  onSelectFlavour,
  onAddToCart,
  onAddDuo,
  onOpenProductDetails,
  onPairingSelectionChange,
  onLittleMomentChange,
  onPairingInViewChange,
}: ProductCollectionProps) {
  const { locale } = useHappiMeLocale();

  return (
    <section
      id="collection"
      data-stage-scene="collection"
      className="relative z-10 scroll-mt-[56px] sm:scroll-mt-[62px] pt-14 pb-16 sm:py-18 lg:pt-14 lg:pb-20 xl:pt-18 xl:pb-24 bg-[#FFFFFF] text-[#111827]"
    >
      <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 space-y-10 sm:space-y-12 lg:space-y-12">
        {/* Editorial Comparison Masthead */}
        <div className="pb-7 sm:pb-8 border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-[600px]">
            <p className="text-[11px] sm:text-xs font-bold tracking-[0.16em] uppercase text-[#0B6477]">
              <BrandText text={locale.collection.eyebrow} />
            </p>
            <h2 className="font-display font-extrabold text-[clamp(2.1rem,8.4vw,3.55rem)] lg:text-[clamp(2.4rem,3.6vw,3.5rem)] leading-[0.98] tracking-[-0.035em] text-[#073D49] [text-wrap:balance]">
              <span className="block">{locale.collection.headlineLines[0]}</span>
              <span className="block text-[#0B6477]">{locale.collection.headlineLines[1]}</span>
            </h2>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-4 max-w-[440px]">
            <p className="text-[14.5px] sm:text-[15.5px] lg:text-[15px] leading-[1.58] text-[#475569] lg:text-right">
              {locale.collection.description}
            </p>

            {/* Quick Product Focus Segmented Control */}
            <div
              role="group"
              aria-label="Highlight active HappiMe product"
              className="grid grid-cols-2 sm:inline-flex items-center w-full sm:w-auto p-1 bg-[#F7FAFA] border border-[#E2E8F0]"
            >
              {FLAVOUR_LIST.map((item) => {
                const selected = item.id === activeFlavour;
                const isCalm = item.theme.id === 'calm';
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectFlavour(item.id)}
                    className="min-h-[44px] lg:min-h-[38px] px-3 sm:px-4 text-[11px] sm:text-xs font-bold tracking-[0.06em] uppercase transition-colors duration-150 cursor-pointer whitespace-nowrap tabular-nums"
                    style={
                      selected
                        ? {
                            backgroundColor: isCalm ? '#0B6477' : '#632E36',
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: '#475569',
                          }
                    }
                  >
                    {item.indexLabel} · {item.shortName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Two Side-by-Side Signature Campaign Product Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-7 lg:gap-7 items-stretch">
          {FLAVOUR_LIST.map((product) => {
            const isActive = product.id === activeFlavour;
            const bottleOpacity = isActive ? collectionHandoffAlpha : 1;

            return (
              <ProductCard
                key={product.id}
                product={product}
                isActiveFlavour={isActive}
                bottleOpacity={bottleOpacity}
                snapshotUrl={snapshots ? snapshots[product.id] : null}
                onFocusFlavour={onSelectFlavour}
                onAddToCart={onAddToCart}
                onViewDetails={(selectedProduct) =>
                  onOpenProductDetails(selectedProduct.id)
                }
              />
            );
          })}
        </div>

        {/* THE HappiMe COLLECTION OF LITTLE MOMENTS */}
        <HappiMePairingBuilder
          snapshots={snapshots}
          reducedMotion={reducedMotion}
          onAddDuo={onAddDuo}
          onSelectionChange={onPairingSelectionChange}
          onLittleMomentChange={onLittleMomentChange}
          onInViewChange={onPairingInViewChange}
        />
      </div>
    </section>
  );
}

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FLAVOURS, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import {
  getProductExperienceContent,
  getProductInformationUiCopy,
  type ProductInfoAccordionId,
} from '../utils/productExperienceData';
import { BrandText } from './BrandText';
import { SoftMotionSegmentedControl } from './SoftMotionButton';

export interface ProductInfoSectionRequest {
  readonly section: ProductInfoAccordionId;
  readonly flavourId?: FlavourId;
  readonly nonce: number;
}

interface ProductInformationDisclosureProps {
  activeFlavour: FlavourId;
  request?: ProductInfoSectionRequest | null;
}

const ACCORDION_ORDER: readonly ProductInfoAccordionId[] = [
  'ingredients-allergens',
  'nutrition',
  'pack-storage',
  'faqs',
];

/**
 * Compact, accessible inline Product Information & Disclosures panel tucked
 * inside the primary `#collection` shopping section. Keeps all essential
 * ingredient, allergen, nutrition, storage, FSSAI, and FAQ disclosures easy
 * to reach without any separate Product Details page or modal popup.
 */
export function ProductInformationDisclosure({
  activeFlavour,
  request = null,
}: ProductInformationDisclosureProps) {
  const { language } = useHappiMeLocale();
  const ui = getProductInformationUiCopy(language);

  const [selectedFlavour, setSelectedFlavour] =
    useState<FlavourId>(activeFlavour);
  const [openAccordion, setOpenAccordion] =
    useState<ProductInfoAccordionId | null>(null);

  // Sync viewed product tab when the shopper switches products globally
  useEffect(() => {
    setSelectedFlavour(activeFlavour);
  }, [activeFlavour]);

  // Auto-open the requested disclosure panel when navigated from About HappiMe or Footer
  useEffect(() => {
    if (!request) return;
    if (request.flavourId) {
      setSelectedFlavour(request.flavourId);
    }
    setOpenAccordion(request.section);
  }, [request]);

  const content = getProductExperienceContent(selectedFlavour);
  const isCalm = selectedFlavour === 'bergamot';
  const accentColor = isCalm ? '#0B6477' : '#632E36';
  const accentSoftBg = isCalm ? '#E5F3F5' : '#FDF0EE';
  const accentBorder = isCalm
    ? 'rgba(11, 100, 119, 0.22)'
    : 'rgba(99, 46, 54, 0.22)';

  const toggleAccordion = (id: ProductInfoAccordionId) => {
    setOpenAccordion((prev) => (prev === id ? null : id));
  };

  return (
    <div
      id="product-information"
      data-testid="product-information-section"
      className="scroll-mt-[76px] pt-8 sm:pt-10 lg:pt-12 border-t border-[#E2E8F0]"
    >
      <div className="rounded-[24px] sm:rounded-[28px] border border-[#E2E8F0] bg-[#FFFFFF] px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-9">
        {/* Compact Header + Flavour Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
          <div className="space-y-1.5 max-w-[56ch]">
            <p
              className="text-[11px] font-extrabold tracking-[0.18em] uppercase"
              style={{ color: accentColor }}
            >
              {ui.eyebrow}
            </p>
            <h3 className="font-display font-extrabold text-[1.45rem] sm:text-[1.75rem] leading-[1.12] tracking-[-0.03em] text-[#073D49]">
              {ui.heading}
            </h3>
            <p className="text-[13.5px] sm:text-[14.5px] leading-[1.55] text-[#475569]">
              {ui.supporting}
            </p>
          </div>

          <div className="w-full sm:w-auto sm:min-w-[310px] self-start md:self-auto shrink-0">
            <SoftMotionSegmentedControl
              role="tablist"
              ariaLabel={ui.productSwitchAria}
              surface={isCalm ? 'neutral-calm' : 'neutral-period'}
              value={selectedFlavour}
              onChange={setSelectedFlavour}
              size="sm"
              fullWidth
              options={[
                {
                  id: 'bergamot',
                  testId: 'product-info-tab-bergamot',
                  label: FLAVOURS.bergamot.name,
                  activePillBg: '#0B6477',
                  activePillFg: '#FFFFFF',
                },
                {
                  id: 'fig',
                  testId: 'product-info-tab-fig',
                  label: FLAVOURS.fig.name,
                  activePillBg: '#632E36',
                  activePillFg: '#FFFFFF',
                },
              ]}
            />
          </div>
        </div>

        {/* Summary Fact Strip */}
        <div
          className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3.5 text-[12px] font-semibold text-[#334155] border-b border-[#E2E8F0]"
          data-testid="product-info-summary-points"
        >
          {content.packSummaryPoints.map((point, idx) => (
            <span key={idx} className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: accentColor }}
              />
              <span>
                <BrandText text={point} />
              </span>
            </span>
          ))}
        </div>

        {/* Native-Accessible Collapsible Disclosure Accordions */}
        <div className="divide-y divide-[#E2E8F0]">
          {ACCORDION_ORDER.map((id) => {
            const isOpen = openAccordion === id;
            const panelId = `product-info-panel-${id}`;
            const triggerId = `product-info-trigger-${id}`;

            return (
              <div key={id} data-testid={`product-info-accordion-${id}`}>
                <button
                  id={triggerId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  data-testid={`product-info-trigger-${id}`}
                  onClick={() => toggleAccordion(id)}
                  className="w-full py-4 sm:py-5 flex items-center justify-between gap-4 text-left cursor-pointer group focus-visible:rounded-md"
                >
                  <span className="font-display font-extrabold text-[15.5px] sm:text-[17px] tracking-[-0.015em] text-[#073D49] group-hover:opacity-80 transition-opacity">
                    {ui.accordionTitles[id]}
                  </span>
                  <span
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 transition-colors duration-200"
                    style={{
                      backgroundColor: isOpen ? accentSoftBg : '#F8FAFC',
                      color: isOpen ? accentColor : '#475569',
                    }}
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    data-testid={`product-info-panel-${id}`}
                    className="pb-6 pt-1 space-y-5"
                  >
                    {id === 'ingredients-allergens' && (
                      <div className="space-y-5">
                        <div className="space-y-3">
                          <p
                            className="text-[11px] font-extrabold tracking-[0.14em] uppercase"
                            style={{ color: accentColor }}
                          >
                            {ui.keyHighlightsLabel}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {content.ingredients.map((item) => (
                              <div
                                key={item.index}
                                className="rounded-[14px] p-4 border"
                                style={{
                                  backgroundColor: accentSoftBg,
                                  borderColor: accentBorder,
                                }}
                              >
                                <div className="flex items-baseline gap-2.5">
                                  <span
                                    className="font-display text-[11px] font-extrabold tracking-[0.12em] tabular-nums shrink-0"
                                    style={{ color: accentColor }}
                                  >
                                    {item.index}
                                  </span>
                                  <h4 className="font-display font-extrabold text-[14.5px] text-[#073D49]">
                                    {item.title}
                                  </h4>
                                </div>
                                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#334155]">
                                  {item.description}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                          <div className="rounded-[14px] border border-[#E2E8F0] bg-[#FAFBF9] p-4 space-y-1.5">
                            <p className="text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#073D49]">
                              {ui.completeDeclarationLabel}
                            </p>
                            <p className="text-[13.5px] leading-[1.6] text-[#334155]">
                              {content.completeIngredientsDeclaration}
                            </p>
                          </div>

                          <div className="rounded-[14px] border border-[#E2E8F0] bg-[#FAFBF9] p-4 space-y-1.5">
                            <p className="text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#073D49]">
                              {ui.allergensLabel}
                            </p>
                            <p className="text-[13.5px] leading-[1.6] text-[#334155]">
                              {content.allergenNotice}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {id === 'nutrition' && (
                      <div className="space-y-3.5">
                        <p className="text-[13.5px] leading-[1.55] text-[#475569]">
                          {content.nutritionSummaryNote}
                        </p>
                        <div className="overflow-x-auto rounded-[14px] border border-[#E2E8F0]">
                          <table
                            data-testid="product-info-nutrition-table"
                            className="w-full text-left border-collapse text-[13.5px]"
                          >
                            <thead>
                              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-extrabold tracking-[0.12em] uppercase text-[#475569]">
                                <th className="py-3 px-4">
                                  {ui.nutritionCols.nutrient}
                                </th>
                                <th className="py-3 px-4">
                                  {ui.nutritionCols.per100g}
                                </th>
                                <th className="py-3 px-4">
                                  {ui.nutritionCols.perServing}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E2E8F0]">
                              {content.nutritionRows.map((row) => (
                                <tr
                                  key={row.id}
                                  style={
                                    row.highlight
                                      ? { backgroundColor: accentSoftBg }
                                      : undefined
                                  }
                                >
                                  <td className="py-3 px-4 font-bold text-[#073D49]">
                                    {row.nutrient}
                                  </td>
                                  <td className="py-3 px-4 text-[#334155]">
                                    {row.per100g}
                                  </td>
                                  <td className="py-3 px-4 text-[#334155]">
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
                        data-testid="product-info-pack-specs"
                        className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                      >
                        {content.packSpecs.map((spec) => (
                          <div
                            key={spec.id}
                            className="rounded-[14px] border border-[#E2E8F0] bg-[#FAFBF9] p-4 space-y-1"
                          >
                            <dt className="text-[11px] font-extrabold tracking-[0.12em] uppercase text-[#475569]">
                              {spec.label}
                            </dt>
                            <dd className="text-[13.5px] leading-[1.58] font-medium text-[#073D49]">
                              <BrandText text={spec.value} />
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    {id === 'faqs' && (
                      <div
                        data-testid="product-info-faqs"
                        className="grid grid-cols-1 md:grid-cols-2 gap-3.5"
                      >
                        {content.faqs.map((faq) => (
                          <div
                            key={faq.id}
                            className="rounded-[14px] border border-[#E2E8F0] bg-[#FAFBF9] p-4 space-y-1.5"
                          >
                            <h4 className="font-display font-extrabold text-[14.5px] leading-[1.35] text-[#073D49]">
                              {faq.question}
                            </h4>
                            <p className="text-[13.5px] leading-[1.6] text-[#334155]">
                              <BrandText text={faq.answer} />
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

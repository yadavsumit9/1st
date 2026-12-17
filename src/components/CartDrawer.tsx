import { useEffect, useRef } from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { FLAVOURS, FLAVOUR_LIST, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import {
  getCartCount,
  getCartSubtotalPaise,
  getCartTotalIndividualBites,
  resolveCartItemVariantId,
  type CartItem,
} from '../utils/cartLogic';
import {
  formatPricePaise,
  formatUnitPrice,
  HAPPIME_PRICING_CONFIG,
  PRICE_COMING_SOON_LABEL,
} from '../utils/pricing';
import {
  calculateVariantTotalBites,
  formatVariantLineTotal,
  formatVariantUnitPrice,
  getProductVariant,
  getVariantThumbnailSrc,
  type ProductVariantId,
} from '../utils/productVariants';
import { BottleFallbackSvg } from './BottleFallbackSvg';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  activeFlavour: FlavourId;
  snapshots: Record<FlavourId, string> | null;
  onClose: () => void;
  onUpdateQuantity: (key: FlavourId | ProductVariantId, qty: number) => void;
  onRemoveItem: (key: FlavourId | ProductVariantId) => void;
  onQuickAdd: (id: FlavourId) => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  snapshots,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onQuickAdd,
  onProceedToCheckout,
}: CartDrawerProps) {
  const { language, locale } = useHappiMeLocale();
  const isHindi = language === 'hi';
  const continueLabel =
    isHindi ? 'खरीदारी जारी रखें' : 'Continue Shopping';
  const eachLabel = isHindi ? 'प्रति पैक' : 'per pack';
  const totalCount = getCartCount(items);
  const totalBites = getCartTotalIndividualBites(items);
  const subtotalPaise = getCartSubtotalPaise(items);
  const subtotalDisplay =
    subtotalPaise === null
      ? PRICE_COMING_SOON_LABEL
      : formatPricePaise(subtotalPaise);

  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-stretch justify-end"
      style={{ backgroundColor: 'rgba(5, 45, 54, 0.56)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      data-testid="cart-drawer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] lg:max-w-[395px] max-h-[92svh] sm:max-h-none sm:h-full rounded-t-2xl sm:rounded-none flex flex-col bg-[#FFFFFF] text-[#111827] border-t sm:border-t-0 sm:border-l border-[#E2E8F0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Mobile Bottom-Sheet Drag Handle */}
        <div aria-hidden="true" className="sm:hidden flex justify-center pt-2.5 pb-0.5">
          <span className="w-10 h-1 rounded-full bg-[#CBD5E1]" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-5 lg:py-4 flex items-center justify-between border-b border-[#E2E8F0]">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2
              id="cart-drawer-title"
              className="font-display text-xl sm:text-2xl lg:text-xl font-extrabold tracking-[-0.02em] text-[#073D49]"
            >
              {locale.cart.title}
            </h2>
            <span className="text-xs font-bold tabular-nums text-[#475569]">
              ({totalCount}{' '}
              {totalCount === 1
                ? locale.collection.packSingular.toLowerCase()
                : locale.collection.packPlural.toLowerCase()}
              {totalBites > 0 ? ` · ${totalBites} ${isHindi ? 'बाइट्स' : 'bites'}` : ''})
            </span>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={locale.cart.closeAria}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#E2E8F0] text-[#073D49] cursor-pointer hover:bg-[#F7FAFA] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 sm:py-6">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center space-y-6 py-8">
              <ShoppingBag
                className="w-8 h-8 text-[#073D49]/35"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <p className="font-display text-2xl font-extrabold text-[#073D49]">
                  {locale.cart.emptyHeadline}
                </p>
                <p className="text-sm max-w-[30ch] leading-[1.6] text-[#475569]">
                  {locale.cart.emptyDescription}
                </p>
              </div>
              <div className="w-full space-y-2.5 pt-2">
                {FLAVOUR_LIST.map((flavour) => (
                  <button
                    key={flavour.id}
                    type="button"
                    onClick={() => onQuickAdd(flavour.id)}
                    className="w-full min-h-[48px] px-5 py-2.5 rounded-full text-xs font-extrabold tracking-[0.06em] uppercase flex items-center justify-between gap-3 cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: flavour.theme.posterBg,
                      color: flavour.theme.posterInk,
                    }}
                  >
                    <span className="text-left">
                      {locale.cart.addPrefix} {locale.products[flavour.id].name} (28 Bites)
                    </span>
                    <span className="tabular-nums shrink-0">
                      {formatUnitPrice(flavour.id)}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  data-testid="cart-continue-shopping"
                  onClick={onClose}
                  className="w-full min-h-[44px] px-4 py-2 rounded-full text-xs font-bold tracking-[0.08em] uppercase text-[#073D49] border border-[#CBD5E1] hover:bg-[#F7FAFA] transition-colors cursor-pointer"
                >
                  {continueLabel}
                </button>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {items.map((item) => {
                const product = FLAVOURS[item.flavourId];
                const variantId = resolveCartItemVariantId(item);
                const variant = getProductVariant(variantId);
                const thumbSrc = getVariantThumbnailSrc(variant, snapshots);
                const lineBites = calculateVariantTotalBites(variantId, item.quantity);
                const packTierLabel = isHindi ? variant.packNameHi : variant.packName;

                return (
                  <li
                    key={variantId}
                    data-testid={`cart-line-${variantId}`}
                    className="py-5 first:pt-0 flex gap-4 items-center"
                  >
                    <div
                      className="w-16 h-24 rounded-xl shrink-0 flex items-center justify-center p-1.5"
                      style={{ backgroundColor: product.theme.posterBg }}
                    >
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt={`${product.name} — ${variant.packSize} Bites`}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <BottleFallbackSvg flavourId={item.flavourId} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className="text-[10.5px] font-bold tracking-[0.1em] uppercase"
                            style={{
                              color:
                                product.theme.id === 'calm'
                                  ? '#0B6477'
                                  : '#632E36',
                            }}
                          >
                            {variant.packSize} {isHindi ? 'बाइट्स' : 'Bites'} · {packTierLabel}
                          </p>
                          <p className="font-display text-[16.5px] sm:text-lg font-extrabold leading-snug text-[#073D49]">
                            {locale.products[item.flavourId].name}
                          </p>
                          <p className="text-[11.5px] font-semibold text-[#475569] tabular-nums mt-0.5">
                            {formatVariantUnitPrice(variantId, language)} {eachLabel} · {lineBites}{' '}
                            {isHindi ? 'बाइट्स' : 'bites'}
                          </p>
                        </div>
                        <p className="font-display text-base font-extrabold tabular-nums shrink-0 text-[#073D49] pt-0.5">
                          {formatVariantLineTotal(variantId, item.quantity, language)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-[#F7FAFA] p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(variantId, item.quantity - 1)
                            }
                            aria-label={`Decrease ${product.name} ${variant.packSize}-bite pack quantity`}
                            className="w-10 h-10 rounded-full inline-flex items-center justify-center text-[#073D49] hover:bg-[#E5F3F5] transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <span
                            data-testid={`cart-item-qty-${variantId}`}
                            className="w-8 text-center text-xs font-extrabold tabular-nums text-[#073D49]"
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(variantId, item.quantity + 1)
                            }
                            aria-label={`Increase ${product.name} ${variant.packSize}-bite pack quantity`}
                            className="w-10 h-10 rounded-full inline-flex items-center justify-center text-[#073D49] hover:bg-[#E5F3F5] transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(variantId)}
                          aria-label={`Remove ${product.name} ${variant.packSize}-bite pack from bag`}
                          className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[40px] px-2 text-xs font-semibold text-[#475569] hover:text-[#632E36] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{locale.cart.removeLabel}</span>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Subtotal & Honest Checkout Integration Notice */}
        {items.length > 0 && (
          <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-[max(1.1rem,env(safe-area-inset-bottom))] space-y-3.5 bg-[#F7FAFA] border-t border-[#E2E8F0]">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold tracking-[0.12em] uppercase text-[#475569]">
                {locale.cart.subtotalLabel}
              </span>
              <span
                data-testid="cart-subtotal"
                className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums text-[#073D49]"
              >
                {subtotalDisplay}
              </span>
            </div>

            <p className="text-xs leading-[1.55] text-[#475569]">
              {HAPPIME_PRICING_CONFIG.pricingApproved
                ? locale.cart.approvedNotice
                : locale.cart.previewNotice}
            </p>

            <div className="space-y-2">
              <button
                type="button"
                data-testid="cart-proceed-checkout"
                onClick={onProceedToCheckout}
                className="w-full min-h-[50px] px-5 py-3 text-xs font-extrabold tracking-[0.08em] uppercase bg-[#0B6477] hover:bg-[#073D49] text-[#FFFFFF] transition-colors cursor-pointer tabular-nums"
              >
                {language === 'hi'
                  ? `चेकआउट समीक्षा — ${subtotalDisplay}`
                  : `Proceed to Checkout — ${subtotalDisplay}`}
              </button>

              <button
                type="button"
                data-testid="cart-continue-shopping"
                onClick={onClose}
                className="w-full min-h-[44px] px-5 py-2 text-xs font-bold tracking-[0.08em] uppercase text-[#073D49] border border-[#CBD5E1] bg-[#FFFFFF] hover:bg-[#E5F3F5] transition-colors cursor-pointer"
              >
                {continueLabel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

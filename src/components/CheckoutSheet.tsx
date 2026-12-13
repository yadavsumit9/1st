import { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Info,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { FLAVOURS, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { BrandText } from './BrandText';
import { HAPPIME_VERIFIED_BUSINESS } from '../utils/footerConfig';
import {
  getCartCount,
  getCartSubtotalPaise,
  getCartTotalIndividualBites,
  resolveCartItemVariantId,
  type CartItem,
} from '../utils/cartLogic';
import {
  formatPricePaise,
  isLiveCheckoutAllowed,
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

interface CheckoutSheetProps {
  open: boolean;
  items: CartItem[];
  snapshots: Record<FlavourId, string> | null;
  onClose: () => void;
  onBackToBag: () => void;
  onUpdateQty: (key: FlavourId | ProductVariantId, qty: number) => void;
  onRemove: (key: FlavourId | ProductVariantId) => void;
}

export function CheckoutSheet({
  open,
  items,
  snapshots,
  onClose,
  onBackToBag,
  onUpdateQty,
  onRemove,
}: CheckoutSheetProps) {
  const { language, locale } = useHappiMeLocale();
  const isHindi = language === 'hi';
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const subtotalPaise = getCartSubtotalPaise(items);
  const totalPacks = getCartCount(items);
  const totalBites = getCartTotalIndividualBites(items);
  const liveCheckoutEnabled = isLiveCheckoutAllowed() && items.length > 0;
  const formattedSubtotal =
    subtotalPaise !== null ? formatPricePaise(subtotalPaise) : '—';

  return (
    <div
      className="fixed inset-0 z-[65] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={isHindi ? 'ऑर्डर समीक्षा' : 'Order Review & Checkout'}
      data-testid="checkout-sheet"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#052D36]/60 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Focused Order Review Sheet (Mobile Full-Screen Native Sheet / Desktop Side Sheet) */}
      <div className="mobile-drawer-enter relative z-10 w-full max-w-lg bg-[#FFFFFF] text-[#073D49] h-full flex flex-col shadow-2xl border-l border-[#E2E8F0]">
        {/* Top App Bar */}
        <div
          className="px-4 sm:px-6 pb-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#FFFFFF]"
          style={{
            paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              data-testid="checkout-back-to-bag"
              onClick={onBackToBag}
              className="w-11 h-11 -ml-2 rounded-full inline-flex items-center justify-center text-[#073D49] hover:bg-[#E5F3F5] transition-colors cursor-pointer shrink-0"
              aria-label={isHindi ? 'बैग पर वापस जाएं' : 'Back to Shopping Bag'}
            >
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-[10.5px] font-extrabold tracking-[0.14em] uppercase text-[#0B6477]">
                <BrandText
                  text={isHindi ? 'HappiMe चेकआउट' : 'HappiMe Checkout'}
                />
              </p>
              <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-[-0.02em] text-[#073D49]">
                {isHindi ? 'ऑर्डर समीक्षा' : 'Order Summary'}
              </h2>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            data-testid="checkout-close"
            onClick={onClose}
            className="w-11 h-11 rounded-full inline-flex items-center justify-center border border-[#E2E8F0] text-[#073D49] hover:bg-[#073D49] hover:text-[#FFFFFF] transition-colors cursor-pointer shrink-0"
            aria-label={isHindi ? 'ऑर्डर समीक्षा बंद करें' : 'Close Order Summary'}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Review Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
          {/* Honest Payment Gateway Status Banner (Confirmed INR Prices Shown) */}
          {!isLiveCheckoutAllowed() && (
            <div
              data-testid="checkout-preview-notice"
              className="p-3.5 rounded-xl bg-[#E5F3F5] border border-[#C4E2E7] flex items-start gap-2.5"
            >
              <Info
                className="w-4 h-4 text-[#0B6477] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1 text-[12.5px] leading-[1.5] text-[#073D49]">
                <p className="font-extrabold">
                  {isHindi
                    ? 'ऑर्डर समीक्षा — लाइव पेमेंट गेटवे अभी सक्रिय नहीं'
                    : 'Order Summary — Live Payment Gateway Pending'}
                </p>
                <p className="text-[#334155]">
                  {isHindi
                    ? 'नीचे HappiMe की पुष्ट INR खुदरा कीमतें दिखाई गई हैं। लाइव पेमेंट गेटवे और शिपिंग एकीकरण पूरा होने तक कोई शुल्क नहीं लिया जाता।'
                    : 'Confirmed HappiMe INR retail prices are shown below. No payment is charged until live Indian payment gateway and shipping checkout are connected.'}
                </p>
              </div>
            </div>
          )}

          {/* Selected Products List */}
          {items.length === 0 ? (
            <div className="py-14 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-[#F7FAFA] flex items-center justify-center text-[#073D49]">
                <ShoppingBag className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="font-display font-bold text-lg text-[#073D49]">
                {locale.cart.emptyHeadline}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-6 rounded-full bg-[#073D49] text-[#FFFFFF] text-xs font-extrabold tracking-[0.1em] uppercase cursor-pointer"
              >
                {isHindi ? 'खरीदारी जारी रखें' : 'Continue Shopping'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#475569]">
                  {isHindi
                    ? `चुने गए आइटम (${totalPacks} पैक · ${totalBites} बाइट्स)`
                    : `Selected Items (${totalPacks} ${totalPacks === 1 ? 'Pack' : 'Packs'} · ${totalBites} Bites)`}
                </h3>
                <button
                  type="button"
                  onClick={onBackToBag}
                  className="text-[11px] font-bold tracking-[0.08em] uppercase text-[#0B6477] hover:underline cursor-pointer"
                >
                  {isHindi ? 'बैग संपादित करें' : 'Edit Bag'}
                </button>
              </div>

              <ul data-testid="checkout-items-list" className="space-y-3">
                {items.map((item) => {
                  const product = FLAVOURS[item.flavourId];
                  const productCopy = locale.products[item.flavourId];
                  const variantId = resolveCartItemVariantId(item);
                  const variant = getProductVariant(variantId);
                  const thumbSrc = getVariantThumbnailSrc(variant, snapshots);
                  const lineBites = calculateVariantTotalBites(variantId, item.quantity);
                  const isCalm = product.theme.id === 'calm';
                  return (
                    <li
                      key={variantId}
                      data-testid={`checkout-item-${variantId}`}
                      className="flex gap-3.5 p-3.5 rounded-2xl bg-[#FCFBF9] border border-[#E2E8F0]"
                    >
                      <div
                        className="w-16 h-20 rounded-xl shrink-0 flex items-center justify-center p-1.5"
                        style={{ backgroundColor: product.theme.posterBg }}
                      >
                        {thumbSrc ? (
                          <img
                            src={thumbSrc}
                            alt={`${productCopy.name} — ${variant.packSize} Bites`}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="w-10 h-16">
                            <BottleFallbackSvg flavourId={item.flavourId} />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p
                              className="text-[10px] font-extrabold tracking-[0.12em] uppercase"
                              style={{ color: isCalm ? '#0B6477' : '#632E36' }}
                            >
                              {variant.packSize} {isHindi ? 'बाइट्स' : 'Bites'} ·{' '}
                              {isHindi ? variant.packNameHi : variant.packName}
                            </p>
                            <p className="font-display font-extrabold text-[15px] leading-snug text-[#073D49]">
                              {productCopy.name}
                            </p>
                            <p className="text-[12px] font-semibold text-[#64748B] tabular-nums">
                              {formatVariantUnitPrice(variantId, language)}{' '}
                              {isHindi ? 'प्रति पैक' : 'per pack'} · {lineBites}{' '}
                              {isHindi ? 'बाइट्स' : 'bites'}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemove(variantId)}
                            aria-label={`Remove ${productCopy.name} ${variant.packSize}-bite pack from order`}
                            className="w-9 h-9 -mr-1 inline-flex items-center justify-center text-[#64748B] hover:text-[#632E36] transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center rounded-full border border-[#CBD5E1] bg-[#FFFFFF] p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQty(variantId, item.quantity - 1)
                              }
                              aria-label={`Decrease ${productCopy.name} ${variant.packSize}-bite quantity`}
                              className="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-[#F1F5F9] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span
                              data-testid={`checkout-qty-${variantId}`}
                              className="w-8 text-center text-xs font-extrabold tabular-nums"
                            >
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQty(variantId, item.quantity + 1)
                              }
                              aria-label={`Increase ${productCopy.name} ${variant.packSize}-bite quantity`}
                              className="w-9 h-9 rounded-full inline-flex items-center justify-center hover:bg-[#F1F5F9] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <span
                            data-testid={`checkout-line-total-${variantId}`}
                            className="font-display font-extrabold text-[15px] text-[#073D49] tabular-nums"
                          >
                            {formatVariantLineTotal(variantId, item.quantity, language)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Price Breakdown */}
          {items.length > 0 && (
            <div className="p-4 bg-[#FCFBF9] border border-[#E2E8F0] space-y-2.5 text-[13.5px]">
              <div className="flex items-center justify-between text-[#475569]">
                <span>{locale.cart.subtotalLabel}</span>
                <span className="font-bold text-[#073D49] tabular-nums">
                  {formattedSubtotal}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#475569]">
                <span>{isHindi ? 'शिपिंग व कर' : 'Shipping & Taxes'}</span>
                <span className="text-[12px] font-semibold text-[#64748B]">
                  {isHindi ? 'लाइव चेकआउट पर गणना' : 'Calculated at live checkout'}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[#E2E8F0] flex items-baseline justify-between">
                <span className="font-display font-extrabold text-[15px] text-[#073D49]">
                  {isHindi ? 'अनुमानित कुल (INR)' : 'Estimated Total (INR)'}
                </span>
                <span
                  data-testid="checkout-subtotal"
                  className="font-display font-extrabold text-xl text-[#073D49] tabular-nums"
                >
                  {formattedSubtotal}
                </span>
              </div>
            </div>
          )}

          {/* Verified HappiMe Direct Assistance */}
          <div className="p-4 bg-[#F7FAFA] border border-[#E2E8F0] space-y-2 text-[12.5px] text-[#475569]">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.12em] uppercase text-[#073D49]">
              <ShieldCheck className="w-4 h-4 text-[#0B6477] shrink-0" aria-hidden="true" />
              <span>
                <BrandText
                  text={
                    isHindi
                      ? 'सत्यापित HappiMe सहायता'
                      : 'Verified HappiMe Support'
                  }
                />
              </span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#0B6477] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{HAPPIME_VERIFIED_BUSINESS.addressLine}</span>
            </p>
            <a
              href={HAPPIME_VERIFIED_BUSINESS.phoneHref}
              className="inline-flex items-center gap-2 font-bold text-[#0B6477] hover:underline"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{HAPPIME_VERIFIED_BUSINESS.phoneDisplay}</span>
            </a>
          </div>
        </div>

        {/* Sticky Checkout Action Footer */}
        <div
          className="px-4 sm:px-6 pt-4 border-t border-[#E2E8F0] bg-[#FFFFFF] space-y-2.5"
          style={{
            paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <button
            type="button"
            disabled={!liveCheckoutEnabled}
            data-testid="checkout-confirm-payment"
            className="w-full min-h-[50px] px-4 py-3 text-[12px] font-extrabold tracking-[0.08em] uppercase bg-[#073D49] text-[#FFFFFF] disabled:opacity-50 disabled:cursor-not-allowed tabular-nums"
          >
            {liveCheckoutEnabled
              ? `${isHindi ? 'भुगतान पूरा करें' : 'Complete Payment'} — ${formattedSubtotal}`
              : isHindi
                ? `लाइव भुगतान अभी बंद है (${formattedSubtotal})`
                : `Live Payment Pending Gateway (${formattedSubtotal})`}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] text-xs font-extrabold tracking-[0.1em] uppercase text-[#073D49] border border-[#CBD5E1] hover:bg-[#E5F3F5] transition-colors cursor-pointer"
          >
            {isHindi ? 'खरीदारी जारी रखें' : 'Continue Shopping'}
          </button>
        </div>
      </div>
    </div>
  );
}

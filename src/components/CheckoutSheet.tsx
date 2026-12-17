import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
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
import { formatPricePaise } from '../utils/pricing';
import {
  calculateVariantTotalBites,
  formatVariantLineTotal,
  formatVariantUnitPrice,
  getProductVariant,
  getVariantThumbnailSrc,
  type ProductVariantId,
} from '../utils/productVariants';
import { BottleFallbackSvg } from './BottleFallbackSvg';

export interface StorefrontCommerceCapabilities {
  catalogSource?: 'woocommerce_synced' | 'local_catalogue';
  woocommerceConnected?: boolean;
  razorpayEnabled: boolean;
  razorpayMode?: string;
  razorpayKeyId?: string | null;
  shiprocketConnected?: boolean;
  whatsappConnected?: boolean;
  liveOperationsEnabled?: boolean;
  codEnabled: boolean;
  codMinOrderPaise?: number;
  codMaxOrderPaise?: number;
  codFeePaise?: number;
}

interface CheckoutSheetProps {
  open: boolean;
  items: CartItem[];
  snapshots: Record<FlavourId, string> | null;
  commerceCapabilities?: StorefrontCommerceCapabilities | null;
  onClose: () => void;
  onBackToBag: () => void;
  onUpdateQty: (key: FlavourId | ProductVariantId, qty: number) => void;
  onRemove: (key: FlavourId | ProductVariantId) => void;
  onClearCart?: () => void;
  onTrackOrder?: (orderNumber: string, trackingToken: string) => void;
}

interface PlacedOrderConfirmation {
  orderNumber: string;
  trackingToken: string;
  totalPaise: number;
  paymentMethod: string;
  customerEmail: string;
}

export function CheckoutSheet({
  open,
  items,
  snapshots,
  commerceCapabilities,
  onClose,
  onBackToBag,
  onUpdateQty,
  onRemove,
  onClearCart,
  onTrackOrder,
}: CheckoutSheetProps) {
  const { language, locale } = useHappiMeLocale();
  const isHindi = language === 'hi';
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'razorpay'>('cod');
  const [whatsappConsent, setWhatsappConsent] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountPaise: number;
  } | null>(null);
  const [couponMessage, setCouponMessage] = useState('');

  const [pincodeStatus, setPincodeStatus] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmation, setConfirmation] = useState<PlacedOrderConfirmation | null>(null);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open) return null;

  const subtotalPaise = getCartSubtotalPaise(items) ?? 0;
  const discountPaise = appliedCoupon?.discountPaise ?? 0;
  const totalPacks = getCartCount(items);
  const totalBites = getCartTotalIndividualBites(items);
  const finalTotalPaise = Math.max(0, subtotalPaise - discountPaise);

  const razorpayEnabled = Boolean(commerceCapabilities?.razorpayEnabled);
  const codEnabled = commerceCapabilities ? Boolean(commerceCapabilities.codEnabled) : true;

  const handleApplyCoupon = async () => {
    setCouponMessage('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    try {
      const res = await fetch('/api/storefront/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          subtotalPaise,
          itemIds: items.map((it) => resolveCartItemVariantId(it)),
        }),
      });
      const data = await res.json();
      if (!data.valid) {
        setAppliedCoupon(null);
        setCouponMessage(data.error || 'Invalid coupon code.');
        return;
      }
      setAppliedCoupon({ code: data.code, discountPaise: data.discountPaise });
      setCouponMessage(`Applied ${data.code} (-${formatPricePaise(data.discountPaise)})`);
    } catch {
      setCouponMessage('Unable to validate coupon right now.');
    }
  };

  const handleCheckPincode = async () => {
    if (!/^\d{6}$/.test(pincode.trim())) {
      setPincodeStatus('Enter a valid 6-digit Indian pincode.');
      return;
    }
    try {
      const res = await fetch('/api/storefront/serviceability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pincode: pincode.trim(), cod: paymentMethod === 'cod' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPincodeStatus(data.error || 'Pincode check failed.');
        return;
      }
      setPincodeStatus(
        data.serviceable
          ? data.message || `Serviceable (${data.couriers?.length || 1} courier option available).`
          : data.message || 'Not currently serviceable.',
      );
    } catch {
      setPincodeStatus('Unable to check pincode right now.');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await fetch('/api/storefront/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: {
            fullName: customerName.trim(),
            phone: customerPhone.trim(),
            line1: addressLine1.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pincode: pincode.trim(),
          },
          items: items.map((item) => ({
            kind: 'variant',
            id: resolveCartItemVariantId(item),
            quantity: item.quantity,
          })),
          couponCode: appliedCoupon?.code ?? null,
          paymentMethod,
          whatsappConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to place order.');
      }

      setConfirmation({
        orderNumber: data.order.orderNumber,
        trackingToken: data.order.trackingToken,
        totalPaise: data.order.totalPaise,
        paymentMethod,
        customerEmail: customerEmail.trim(),
      });
      setAppliedCoupon(null);
      setCouponInput('');
      onClearCart?.();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={isHindi ? 'ऑर्डर चेकआउट' : 'HappiMe Order Checkout'}
      data-testid="checkout-sheet"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#052D36]/60 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Side Sheet */}
      <div className="mobile-drawer-enter relative z-10 w-full max-w-lg bg-[#FFFFFF] text-[#073D49] h-full flex flex-col shadow-2xl border-l border-[#E2E8F0]">
        {/* Top App Bar */}
        <div
          className="px-4 sm:px-6 pb-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#FFFFFF]"
          style={{
            paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {!confirmation && (
              <button
                type="button"
                data-testid="checkout-back-to-bag"
                onClick={onBackToBag}
                className="w-11 h-11 -ml-2 rounded-full inline-flex items-center justify-center text-[#073D49] hover:bg-[#E5F3F5] transition-colors cursor-pointer shrink-0"
                aria-label={isHindi ? 'बैग पर वापस जाएं' : 'Back to Shopping Bag'}
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
            <div className="min-w-0">
              <p className="text-[10.5px] font-extrabold tracking-[0.14em] uppercase text-[#0B6477]">
                <BrandText text={isHindi ? 'HappiMe चेकआउट' : 'HappiMe Checkout'} />
              </p>
              <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-[-0.02em] text-[#073D49]">
                {confirmation
                  ? isHindi
                    ? 'ऑर्डर पुष्ट हुआ'
                    : 'Order Confirmed'
                  : isHindi
                    ? 'ऑर्डर समीक्षा व डिलीवरी'
                    : 'Order Summary & Delivery'}
              </h2>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            data-testid="checkout-close"
            onClick={() => {
              setConfirmation(null);
              onClose();
            }}
            className="w-11 h-11 rounded-full inline-flex items-center justify-center border border-[#E2E8F0] text-[#073D49] hover:bg-[#073D49] hover:text-[#FFFFFF] transition-colors cursor-pointer shrink-0"
            aria-label={isHindi ? 'बंद करें' : 'Close Checkout'}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        {confirmation ? (
          <div
            data-testid="checkout-order-confirmed"
            className="flex-1 overflow-y-auto px-6 py-8 flex flex-col items-center text-center space-y-5"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0B6477]">
                Thank you for choosing HappiMe
              </p>
              <h3 className="font-display text-2xl font-extrabold text-[#073D49]">
                Your order has been received.
              </h3>
              <p className="text-xs text-[#475569] max-w-sm">
                Save your Order Number below to check live packing and delivery status anytime.
              </p>
            </div>

            <div className="w-full rounded-2xl border border-[#C4E2E7] bg-[#F7FAFA] p-4 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">Order Number</span>
                <span
                  data-testid="confirmed-order-number"
                  className="font-mono font-extrabold text-sm text-[#073D49]"
                >
                  {confirmation.orderNumber}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">Total (INR)</span>
                <span className="font-extrabold tabular-nums text-[#073D49]">
                  {formatPricePaise(confirmation.totalPaise)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">Payment Mode</span>
                <span className="font-bold">
                  {confirmation.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay Online'}
                </span>
              </div>
            </div>

            <div className="w-full space-y-2.5 pt-2">
              {onTrackOrder && (
                <button
                  type="button"
                  data-testid="confirmed-track-order-btn"
                  onClick={() => {
                    const num = confirmation.orderNumber;
                    const tok = confirmation.trackingToken;
                    setConfirmation(null);
                    onClose();
                    onTrackOrder(num, tok);
                  }}
                  className="w-full min-h-[48px] rounded-full bg-[#073D49] hover:bg-[#0B6477] text-white text-xs font-extrabold uppercase tracking-[0.1em] cursor-pointer"
                >
                  Track This Order
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setConfirmation(null);
                  onClose();
                }}
                className="w-full min-h-[44px] rounded-full border border-[#CBD5E1] text-xs font-extrabold uppercase tracking-[0.1em] text-[#073D49] hover:bg-[#E5F3F5] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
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
                <>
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

                    <ul data-testid="checkout-items-list" className="space-y-2.5">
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
                            className="flex gap-3 p-3 rounded-2xl bg-[#FCFBF9] border border-[#E2E8F0]"
                          >
                            <div
                              className="w-14 h-16 rounded-xl shrink-0 flex items-center justify-center p-1.5"
                              style={{ backgroundColor: product.theme.posterBg }}
                            >
                              {thumbSrc ? (
                                <img
                                  src={thumbSrc}
                                  alt={`${productCopy.name} — ${variant.packSize} Bites`}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                <div className="w-9 h-14">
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
                                  <p className="font-display font-extrabold text-[14px] leading-snug text-[#073D49]">
                                    {productCopy.name}
                                  </p>
                                  <p className="text-[11.5px] font-semibold text-[#64748B] tabular-nums">
                                    {formatVariantUnitPrice(variantId, language)} · {lineBites} bites
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemove(variantId)}
                                  aria-label={`Remove ${productCopy.name}`}
                                  className="w-8 h-8 inline-flex items-center justify-center text-[#64748B] hover:text-[#632E36] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="mt-2 flex items-center justify-between gap-2">
                                <div className="inline-flex items-center rounded-full border border-[#CBD5E1] bg-white p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(variantId, item.quantity - 1)}
                                    aria-label="Decrease quantity"
                                    className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-[#F1F5F9] cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span
                                    data-testid={`checkout-qty-${variantId}`}
                                    className="w-7 text-center text-xs font-extrabold tabular-nums"
                                  >
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(variantId, item.quantity + 1)}
                                    aria-label="Increase quantity"
                                    className="w-7 h-7 rounded-full inline-flex items-center justify-center hover:bg-[#F1F5F9] cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>
                                <span
                                  data-testid={`checkout-line-total-${variantId}`}
                                  className="font-display font-extrabold text-sm text-[#073D49] tabular-nums"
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

                  {commerceCapabilities && commerceCapabilities.woocommerceConnected === false && (
                    <div
                      data-testid="checkout-local-catalog-notice"
                      className="rounded-2xl border border-[#CBDDE2] bg-[#F3F9FA] px-4 py-3 text-[11.5px] text-[#35555F] leading-relaxed"
                    >
                      <span className="font-bold text-[#073D49]">Local Store Catalogue Active · </span>
                      Live WooCommerce sync is currently pending setup. Orders placed here are saved in HappiMe&apos;s order ledger and online Razorpay payments remain disabled until connected.
                    </div>
                  )}

                  {/* Delivery Details Form */}
                  <div className="rounded-2xl border border-[#E2E8F0] bg-[#FCFBF9] p-4 space-y-3 text-xs">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0B6477]">
                      Delivery Details (India)
                    </p>
                    <input
                      required
                      data-testid="checkout-name"
                      placeholder="Full Name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 focus:outline-none focus:border-[#0B6477]"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        required
                        type="email"
                        data-testid="checkout-email"
                        placeholder="Email Address"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 focus:outline-none focus:border-[#0B6477]"
                      />
                      <input
                        required
                        data-testid="checkout-phone"
                        placeholder="Mobile Number (10 digits)"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 focus:outline-none focus:border-[#0B6477]"
                      />
                    </div>
                    <input
                      required
                      data-testid="checkout-address"
                      placeholder="House / Flat, Street, Landmark"
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 focus:outline-none focus:border-[#0B6477]"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        required
                        data-testid="checkout-city"
                        placeholder="City"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 focus:outline-none focus:border-[#0B6477]"
                      />
                      <input
                        required
                        data-testid="checkout-state"
                        placeholder="State"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 focus:outline-none focus:border-[#0B6477]"
                      />
                      <input
                        required
                        data-testid="checkout-pincode"
                        maxLength={6}
                        placeholder="Pincode"
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/[^\d]/g, ''))}
                        onBlur={() => {
                          if (pincode.length === 6) void handleCheckPincode();
                        }}
                        className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 font-mono focus:outline-none focus:border-[#0B6477]"
                      />
                    </div>
                    {pincodeStatus && (
                      <p className="text-[11px] text-[#0B6477] flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 shrink-0" /> {pincodeStatus}
                      </p>
                    )}

                    {/* Coupon Code */}
                    <div className="pt-1 flex gap-2">
                      <input
                        placeholder="Coupon code (optional)"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        className="flex-1 rounded-full border border-[#CBD5E1] bg-white px-3.5 py-2 font-mono uppercase text-[11.5px]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleApplyCoupon()}
                        className="rounded-full border border-[#0B6477] text-[#0B6477] hover:bg-[#0B6477] hover:text-white px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Tag className="w-3 h-3" /> Apply
                      </button>
                    </div>
                    {couponMessage && (
                      <p className="text-[11px] font-semibold text-[#0B6477]">{couponMessage}</p>
                    )}

                    {/* Payment Method Selection */}
                    <div className="pt-2 space-y-2">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#475569]">
                        Payment Method
                      </p>
                      <label
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 cursor-pointer ${
                          paymentMethod === 'cod'
                            ? 'border-[#0B6477] bg-[#E5F3F5]/60'
                            : 'border-[#E2E8F0] bg-white'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-bold">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === 'cod'}
                            disabled={!codEnabled}
                            onChange={() => setPaymentMethod('cod')}
                          />
                          Cash on Delivery (COD)
                        </span>
                        <span className="text-[11px] font-semibold text-[#0B6477]">
                          {codEnabled ? 'Available' : 'Disabled'}
                        </span>
                      </label>

                      <label
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                          razorpayEnabled ? 'cursor-pointer' : 'opacity-65 cursor-not-allowed'
                        } ${
                          paymentMethod === 'razorpay'
                            ? 'border-[#0B6477] bg-[#E5F3F5]/60'
                            : 'border-[#E2E8F0] bg-white'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-bold">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === 'razorpay'}
                            disabled={!razorpayEnabled}
                            onChange={() => setPaymentMethod('razorpay')}
                          />
                          <CreditCard className="w-3.5 h-3.5 text-[#0B6477]" />
                          Razorpay UPI / Cards / Netbanking
                        </span>
                        <span className="text-[10.5px] font-semibold text-[#64748B]">
                          {razorpayEnabled ? 'Active' : 'Not Connected'}
                        </span>
                      </label>
                      {!codEnabled && !razorpayEnabled && (
                        <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                          Online checkout is currently unavailable while store payment methods are being configured.
                        </p>
                      )}
                    </div>

                    <label className="flex items-start gap-2 pt-1 text-[11.5px] text-[#475569]">
                      <input
                        type="checkbox"
                        checked={whatsappConsent}
                        onChange={(e) => setWhatsappConsent(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>Send me order confirmation and delivery updates on WhatsApp (optional).</span>
                    </label>
                  </div>

                  {/* Price Breakdown */}
                  <div className="p-4 rounded-2xl bg-[#FCFBF9] border border-[#E2E8F0] space-y-2 text-[13px]">
                    <div className="flex items-center justify-between text-[#475569]">
                      <span>{locale.cart.subtotalLabel}</span>
                      <span className="font-bold text-[#073D49] tabular-nums">
                        {formatPricePaise(subtotalPaise)}
                      </span>
                    </div>
                    {discountPaise > 0 && (
                      <div className="flex items-center justify-between text-emerald-700">
                        <span>Coupon ({appliedCoupon?.code})</span>
                        <span className="font-bold tabular-nums">
                          -{formatPricePaise(discountPaise)}
                        </span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-[#E2E8F0] flex items-baseline justify-between">
                      <span className="font-display font-extrabold text-[15px] text-[#073D49]">
                        Total Payable (INR)
                      </span>
                      <span
                        data-testid="checkout-subtotal"
                        className="font-display font-extrabold text-xl text-[#073D49] tabular-nums"
                      >
                        {formatPricePaise(finalTotalPaise)}
                      </span>
                    </div>
                  </div>

                  {submitError && (
                    <div
                      data-testid="checkout-error"
                      className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700"
                    >
                      {submitError}
                    </div>
                  )}

                  {/* Verified HappiMe Direct Assistance */}
                  <div className="p-3.5 rounded-2xl bg-[#F7FAFA] border border-[#E2E8F0] space-y-1.5 text-[12px] text-[#475569]">
                    <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.12em] uppercase text-[#073D49]">
                      <ShieldCheck className="w-4 h-4 text-[#0B6477] shrink-0" aria-hidden="true" />
                      <span>Verified HappiMe Support</span>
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
                </>
              )}
            </div>

            {/* Sticky Checkout Action Footer */}
            {items.length > 0 && (
              <div
                className="px-4 sm:px-6 pt-4 border-t border-[#E2E8F0] bg-[#FFFFFF] space-y-2.5"
                style={{
                  paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))',
                }}
              >
                <button
                  type="submit"
                  disabled={submitting || (!codEnabled && !razorpayEnabled)}
                  data-testid="checkout-confirm-payment"
                  className="w-full min-h-[50px] rounded-full px-5 py-3 text-[12px] font-extrabold tracking-[0.08em] uppercase bg-[#073D49] hover:bg-[#0B6477] text-[#FFFFFF] disabled:opacity-50 disabled:cursor-not-allowed tabular-nums transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Placing Order...'
                    : `Place Order (${paymentMethod === 'cod' ? 'COD' : 'Razorpay'}) — ${formatPricePaise(finalTotalPaise)}`}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full min-h-[44px] rounded-full text-xs font-extrabold tracking-[0.1em] uppercase text-[#073D49] border border-[#CBD5E1] hover:bg-[#E5F3F5] transition-colors cursor-pointer"
                >
                  {isHindi ? 'खरीदारी जारी रखें' : 'Continue Shopping'}
                </button>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

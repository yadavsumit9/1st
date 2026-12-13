import { Check, ShoppingBag, X } from 'lucide-react';
import { FLAVOURS, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { BottleFallbackSvg } from './BottleFallbackSvg';

import {
  getVariantForFlavourAndPack,
  getVariantThumbnailSrc,
  type PackSize,
} from '../utils/productVariants';

export interface BagToastPayload {
  seq: number;
  kind: 'single' | 'duo';
  flavourId?: FlavourId;
  packSize?: PackSize;
  quantityAdded: number;
  bergamotAdded?: number;
  figAdded?: number;
}

interface AddToBagToastProps {
  payload: BagToastPayload | null;
  cartCount: number;
  snapshots: Record<FlavourId, string> | null;
  liftForStickyBar: boolean;
  onViewBag: () => void;
  onDismiss: () => void;
}

export function AddToBagToast({
  payload,
  cartCount,
  snapshots,
  liftForStickyBar,
  onViewBag,
  onDismiss,
}: AddToBagToastProps) {
  const { language, locale } = useHappiMeLocale();

  if (!payload) return null;

  const isSingle = payload.kind === 'single' && payload.flavourId;
  const singleProduct = isSingle ? FLAVOURS[payload.flavourId!] : null;
  const singleCopy = isSingle ? locale.products[payload.flavourId!] : null;
  const singleThumbSrc = isSingle
    ? getVariantThumbnailSrc(
        getVariantForFlavourAndPack(payload.flavourId!, payload.packSize),
        snapshots,
      )
    : null;

  const titleText = isSingle
    ? `${singleCopy?.name ?? singleProduct?.name}${payload.packSize ? ` · ${payload.packSize} ${language === 'hi' ? 'बाइट्स' : 'Bites'}` : ''}`
    : language === 'hi'
      ? 'HappiMe कॉम्बो जोड़ा गया'
      : 'HappiMe Selection Added';

  const subtitleText =
    language === 'hi'
      ? `+${payload.quantityAdded} पैक · बैग में ${cartCount}`
      : `+${payload.quantityAdded} ${payload.quantityAdded === 1 ? 'pack' : 'packs'} · ${cartCount} in bag`;

  const accentBg = isSingle
    ? payload.flavourId === 'bergamot'
      ? '#0B6477'
      : '#632E36'
    : '#073D49';

  const thumbBg = isSingle
    ? singleProduct!.theme.posterBg
    : '#E5F3F5';

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="add-to-bag-toast"
      className={`toast-enter fixed inset-x-3 sm:inset-x-auto sm:right-5 sm:w-[388px] z-[55] ${
        liftForStickyBar
          ? 'bottom-[calc(var(--mobile-shell-bottom-height,124px)+12px)] lg:bottom-5'
          : 'bottom-[calc(16px+env(safe-area-inset-bottom,0px))] lg:bottom-5'
      }`}
    >
      <div
        className="flex items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3 bg-[#FFFFFF] text-[#073D49] border border-[#CBD5E1]"
        style={{
          boxShadow: '0 20px 40px -16px rgba(5, 45, 54, 0.34)',
          borderLeft: `4px solid ${accentBg}`,
        }}
      >
        {/* Authentic Product Thumbnail */}
        <div
          className="w-10 h-11 sm:w-11 sm:h-12 shrink-0 flex items-center justify-center p-1"
          style={{ backgroundColor: thumbBg }}
        >
          {isSingle ? (
            singleThumbSrc ? (
              <img
                src={singleThumbSrc}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-contain"
              />
            ) : (
              <BottleFallbackSvg flavourId={payload.flavourId!} />
            )
          ) : (
            <div className="flex items-center justify-center -space-x-2 w-full h-full">
              {snapshots?.bergamot ? (
                <img
                  src={snapshots.bergamot}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-auto object-contain"
                />
              ) : (
                <BottleFallbackSvg flavourId="bergamot" />
              )}
              {snapshots?.fig ? (
                <img
                  src={snapshots.fig}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-auto object-contain"
                />
              ) : (
                <BottleFallbackSvg flavourId="fig" />
              )}
            </div>
          )}
        </div>

        {/* Message */}
        <div className="flex-1 min-w-0">
          <p
            className="flex items-center gap-1.5 text-[10.5px] font-extrabold tracking-[0.12em] uppercase"
            style={{ color: accentBg }}
          >
            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{language === 'hi' ? 'बैग में जोड़ा गया' : 'Added to Bag'}</span>
          </p>
          <p className="font-display font-extrabold text-[14px] leading-snug text-[#073D49]">
            {titleText}
          </p>
          <p className="text-[11.5px] font-semibold text-[#475569] tabular-nums">
            {subtitleText}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-testid="toast-view-bag"
            onClick={onViewBag}
            className="min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 text-[11px] font-extrabold tracking-[0.08em] uppercase text-[#FFFFFF] whitespace-nowrap cursor-pointer transition-opacity hover:opacity-90 active:scale-[0.985]"
            style={{ backgroundColor: accentBg }}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{language === 'hi' ? 'बैग देखें' : 'View Bag'}</span>
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label={language === 'hi' ? 'सूचना बंद करें' : 'Dismiss notification'}
            className="w-10 h-11 inline-flex items-center justify-center text-[#475569] hover:text-[#073D49] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import { FLAVOURS, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { formatUnitPrice } from '../utils/pricing';
import { BottleFallbackSvg } from './BottleFallbackSvg';

interface MobileStickyBarProps {
  visible: boolean;
  activeFlavour: FlavourId;
  snapshots: Record<FlavourId, string> | null;
  onQuickAdd: (id: FlavourId) => void;
}

/**
 * Compact, mobile-only (lg:hidden) sticky purchase bar.
 * Respects the <= 15% aggregate sticky height budget (56px bar + 56px header)
 * and safe-area bottom insets, and hides automatically when Hero CTA, Chocolate Ritual,
 * Collection, Pairing Builder, Footer, drawers, or modals are active.
 */
export function MobileStickyBar({
  visible,
  activeFlavour,
  snapshots,
  onQuickAdd,
}: MobileStickyBarProps) {
  const { language, locale } = useHappiMeLocale();
  const product = FLAVOURS[activeFlavour];
  const productCopy = locale.products[activeFlavour];
  const isCalm = product.theme.id === 'calm';
  const snapshotUrl = snapshots?.[activeFlavour] ?? null;

  const [addedFeedback, setAddedFeedback] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const ctaBg = isCalm ? '#0B6477' : '#632E36';
  const accentBorder = isCalm
    ? 'rgba(11, 100, 119, 0.18)'
    : 'rgba(99, 46, 54, 0.18)';

  const handleBuyClick = () => {
    onQuickAdd(activeFlavour);
    setAddedFeedback(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
    }, 1400);
  };

  return (
    <div
      data-testid="mobile-sticky-bar"
      data-visible={visible ? 'true' : 'false'}
      aria-hidden={!visible}
      className={`lg:hidden fixed bottom-0 inset-x-0 z-35 bg-[#FFFFFF]/96 backdrop-blur-md safe-pb transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'translate-y-0' : 'translate-y-full pointer-events-none'
      }`}
      style={{
        borderTop: `1px solid ${accentBorder}`,
        boxShadow: '0 -10px 26px -12px rgba(5, 45, 54, 0.18)',
      }}
    >
      <div className="h-[56px] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-10 shrink-0 flex items-center justify-center p-1"
            style={{ backgroundColor: product.theme.posterBg }}
          >
            {snapshotUrl ? (
              <img
                src={snapshotUrl}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-contain"
              />
            ) : (
              <BottleFallbackSvg flavourId={activeFlavour} />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-display text-[13.5px] font-extrabold leading-tight text-[#073D49]">
              {productCopy.name}
            </p>
            <p className="text-[11.5px] font-bold tabular-nums text-[#475569] leading-tight mt-0.5">
              {formatUnitPrice(activeFlavour)} · {locale.mobileSticky.categoryLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          tabIndex={visible ? 0 : -1}
          onClick={handleBuyClick}
          data-testid="mobile-sticky-buy-btn"
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 text-[11.5px] font-extrabold tracking-[0.07em] uppercase text-[#FFFFFF] whitespace-nowrap shrink-0 cursor-pointer transition-opacity active:scale-[0.985]"
          style={{ backgroundColor: ctaBg }}
        >
          {addedFeedback ? (
            <>
              <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{language === 'hi' ? 'जोड़ा गया' : 'Added'}</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{locale.mobileSticky.buyNow}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

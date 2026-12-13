import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Gift,
  Home,
  ShoppingBag,
  Store,
  Zap,
} from 'lucide-react';
import { FLAVOURS } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import type {
  MobileAppShellState,
  MobileNavTab,
} from '../utils/mobileAppShell';

interface MobileAppShellProps {
  shellState: MobileAppShellState;
  cartCount: number;
  onNavigateTab: (tab: MobileNavTab) => void;
  onPrimaryAddToBag: () => void;
  onPrimaryBuyNow: () => void;
}

export function MobileAppShell({
  shellState,
  cartCount,
  onNavigateTab,
  onPrimaryAddToBag,
  onPrimaryBuyNow,
}: MobileAppShellProps) {
  const { language, locale } = useHappiMeLocale();
  const shellRef = useRef<HTMLDivElement>(null);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const feedbackTimerRef = useRef<number | null>(null);

  const isVisible = shellState.showBottomNav || shellState.showPurchaseBar;

  // Publish exact rendered mobile bottom shell height to :root so Footer,
  // Product Details, and AddToBagToast always reserve mathematically exact clearance.
  useEffect(() => {
    const root = document.documentElement;
    if (!isVisible) {
      root.style.setProperty('--mobile-shell-bottom-height', '0px');
      return;
    }

    const el = shellRef.current;
    if (!el) return;

    const publishHeight = () => {
      const rect = el.getBoundingClientRect();
      const px = Math.max(0, Math.ceil(rect.height));
      root.style.setProperty('--mobile-shell-bottom-height', `${px}px`);
    };

    publishHeight();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', publishHeight, { passive: true });
      return () => {
        window.removeEventListener('resize', publishHeight);
        root.style.setProperty('--mobile-shell-bottom-height', '0px');
      };
    }

    const observer = new ResizeObserver(publishHeight);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.setProperty('--mobile-shell-bottom-height', '0px');
    };
  }, [isVisible, shellState.showPurchaseBar, shellState.showBottomNav, shellState.purchaseMode]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  if (!isVisible) return null;

  const isLittleMomentsMode = shellState.purchaseMode === 'little-moments';
  const isBundleMode =
    shellState.purchaseMode === 'bundle-builder' || isLittleMomentsMode;
  const isCalmAccent = isBundleMode
    ? true
    : shellState.targetFlavourId === 'bergamot';

  const brandAccent = isCalmAccent ? '#0B6477' : '#632E36';
  const buyButtonBg = isBundleMode
    ? '#073D49'
    : isCalmAccent
      ? '#0B6477'
      : '#632E36';
  const targetProductCopy = locale.products[shellState.targetFlavourId];
  const targetProduct = FLAVOURS[shellState.targetFlavourId];

  const contextLabel = isLittleMomentsMode
    ? `${shellState.littleMomentName ?? 'All of Me.'} · ${shellState.littleMomentTotalBites ?? 48} Bites`
    : shellState.purchaseMode === 'bundle-builder'
      ? shellState.totalPacks > 0
        ? language === 'hi'
          ? `बंडल चयन · ${shellState.totalPacks} पैक`
          : `Your Bundle · ${shellState.totalPacks} ${shellState.totalPacks === 1 ? 'Pack' : 'Packs'}`
        : language === 'hi'
          ? 'बंडल के लिए पैक चुनें'
          : 'Select packs for your bundle'
      : shellState.targetQuantity > 1
        ? `${targetProductCopy.name} · ${shellState.targetPackSize} Bites × ${shellState.targetQuantity}`
        : `${targetProductCopy.name} · ${shellState.targetPackSize} Bites`;

  const isPendingVariant =
    !isBundleMode && shellState.actionDisabled && shellState.totalPaise === null;

  const addLabel = addedFeedback
    ? language === 'hi'
      ? 'जोड़ा गया'
      : 'Added'
    : isLittleMomentsMode || isPendingVariant
      ? shellState.actionDisabled
        ? language === 'hi'
          ? 'जल्द उपलब्ध'
          : 'Coming Soon'
        : language === 'hi'
          ? 'बैग में जोड़ें'
          : 'Add to Bag'
      : shellState.purchaseMode === 'bundle-builder'
        ? language === 'hi'
          ? 'चयन जोड़ें'
          : 'Add Bundle'
        : language === 'hi'
          ? 'बैग में जोड़ें'
          : 'Add to Bag';

  const buyLabel = isLittleMomentsMode || isPendingVariant
    ? shellState.actionDisabled
      ? language === 'hi'
        ? 'कीमत जल्द'
        : 'Price Pending'
      : `Buy Now — ${shellState.totalDisplay}`
    : shellState.purchaseMode === 'bundle-builder'
      ? language === 'hi'
        ? `बंडल खरीदें — ${shellState.totalDisplay}`
        : `Buy Bundle — ${shellState.totalDisplay}`
      : language === 'hi'
        ? `खरीदें — ${shellState.totalDisplay}`
        : `Buy Now — ${shellState.totalDisplay}`;

  const handleAddClick = () => {
    if (shellState.actionDisabled) return;
    onPrimaryAddToBag();
    setAddedFeedback(true);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
    }, 1400);
  };

  const navItems: {
    id: MobileNavTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }[] = [
    {
      id: 'home',
      label: language === 'hi' ? 'होम' : 'Home',
      icon: Home,
    },
    {
      id: 'shop',
      label: language === 'hi' ? 'शॉप' : 'Shop',
      icon: Store,
    },
    {
      id: 'combos',
      label: language === 'hi' ? 'कॉम्बो' : 'Combos',
      icon: Gift,
    },
    {
      id: 'bag',
      label: language === 'hi' ? 'बैग' : 'Bag',
      icon: ShoppingBag,
      badge: cartCount,
    },
  ];

  return (
    <div
      ref={shellRef}
      data-testid="mobile-app-shell"
      data-purchase-mode={shellState.purchaseMode}
      data-active-tab={shellState.activeTab}
      className="lg:hidden fixed inset-x-0 bottom-0 z-[52] bg-[#FFFFFF]/98 backdrop-blur-md border-t border-[#CBD5E1]/90 shadow-[0_-10px_30px_-14px_rgba(5,45,54,0.24)]"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* TIER 1: CONTEXT-AWARE INSTANT SHOPPING BAR */}
      {shellState.showPurchaseBar && (
        <div
          data-testid="mobile-instant-shopping-bar"
          className="px-3 pt-2 pb-2 border-b border-[#E2E8F0]/90 bg-[#FCFBF9]/95"
        >
          {/* Compact unambiguous context strip */}
          <div className="flex items-center justify-between gap-2 pb-1.5 px-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              {isBundleMode ? (
                <span className="inline-flex items-center shrink-0" aria-hidden="true">
                  <span className="w-2 h-2 bg-[#0B6477]" />
                  <span className="w-2 h-2 bg-[#F7B5AD]" />
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="w-2 h-2 shrink-0"
                  style={{
                    backgroundColor:
                      targetProduct.theme.id === 'calm' ? '#0B6477' : '#F7B5AD',
                    boxShadow:
                      targetProduct.theme.id === 'period'
                        ? 'inset 0 0 0 1px rgba(99, 46, 54, 0.25)'
                        : undefined,
                  }}
                />
              )}
              <span
                data-testid="mobile-shell-context-name"
                className="text-[11px] font-extrabold tracking-[0.04em] text-[#073D49] truncate"
              >
                {contextLabel}
              </span>
            </div>

            <span
              data-testid="mobile-shell-context-price"
              className="text-[11px] font-extrabold text-[#475569] tabular-nums shrink-0"
            >
              {isLittleMomentsMode
                ? `${shellState.bundleCalmQty} Calm + ${shellState.bundlePeriodQty} Period`
                : shellState.totalDisplay}
            </span>
          </div>

          {/* Two-action high-conversion bar: ADD TO BAG | BUY NOW — ₹TOTAL */}
          <div className="grid grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] gap-2">
            <button
              type="button"
              data-testid="mobile-shell-add-to-bag"
              disabled={shellState.actionDisabled}
              onClick={handleAddClick}
              className="min-h-[46px] px-2.5 rounded-full inline-flex items-center justify-center gap-1.5 text-[11px] min-[375px]:text-[11.5px] font-extrabold tracking-[0.06em] uppercase whitespace-nowrap border transition-colors duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
              style={{
                backgroundColor: addedFeedback ? '#E5F3F5' : '#FFFFFF',
                borderColor: addedFeedback ? brandAccent : '#CBD5E1',
                color: '#073D49',
              }}
            >
              {addedFeedback ? (
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{addLabel}</span>
            </button>

            <button
              type="button"
              data-testid="mobile-shell-buy-now"
              disabled={shellState.actionDisabled}
              onClick={onPrimaryBuyNow}
              className="min-h-[46px] px-2.5 rounded-full inline-flex items-center justify-center gap-1.5 text-[11px] min-[375px]:text-[11.5px] font-extrabold tracking-[0.06em] uppercase text-[#FFFFFF] whitespace-nowrap tabular-nums transition-opacity duration-150 hover:opacity-95 active:scale-[0.985] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
              style={{ backgroundColor: buyButtonBg }}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{buyLabel}</span>
            </button>
          </div>
        </div>
      )}

      {/* TIER 2: PERMANENT NATIVE-APP BOTTOM NAVIGATION (Home · Shop · Combos · Bag) */}
      {shellState.showBottomNav && (
        <nav
          data-testid="mobile-bottom-nav"
          aria-label={language === 'hi' ? 'मुख्य मोबाइल नेविगेशन' : 'Primary mobile navigation'}
          className="grid grid-cols-4 bg-[#FFFFFF]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = shellState.activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`mobile-nav-${item.id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigateTab(item.id)}
                className="relative min-h-[54px] pt-1.5 pb-1.5 px-1 flex flex-col items-center justify-center gap-1 transition-colors duration-150 cursor-pointer active:bg-[#F8FAFC]"
                style={{
                  color: isActive ? brandAccent : '#475569',
                }}
              >
                {/* Crisp top active destination indicator */}
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-[2.5px] transition-opacity duration-200"
                  style={{
                    backgroundColor: brandAccent,
                    opacity: isActive ? 1 : 0,
                  }}
                />

                <span className="relative inline-flex items-center justify-center">
                  <Icon
                    className="w-[19px] h-[19px]"
                    strokeWidth={isActive ? 2.3 : 1.85}
                    aria-hidden="true"
                  />
                  {item.id === 'bag' && typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      data-testid="mobile-nav-bag-count"
                      className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 inline-flex items-center justify-center text-[10px] font-extrabold leading-none text-[#FFFFFF] tabular-nums"
                      style={{ backgroundColor: brandAccent }}
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>

                <span className="text-[10px] font-extrabold tracking-[0.08em] uppercase leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}

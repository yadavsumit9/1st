import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type FlavourId } from './data/products';
import { getThemeForSlot, getThemeWorldId } from './theme/happimeTheme';
import {
  addDuoSelectionToCart,
  addToCart,
  CART_STORAGE_KEY,
  getCartCount,
  loadPersistedCart,
  prepareBuyNowCart,
  removeFromCart,
  serializeCart,
  updateCartQuantity,
  type CartItem,
} from './utils/cartLogic';
import type { StageSceneId } from './utils/stageChoreography';
import {
  isVirtualKeyboardLikelyOpen,
  resolveMobileAppShellState,
  type MobileNavTab,
} from './utils/mobileAppShell';
import {
  DEFAULT_LITTLE_MOMENT_ID,
  type LittleMomentId,
} from './utils/littleMoments';
import {
  DEFAULT_PACK_SIZE,
  getVariantForFlavourAndPack,
  type PackSize,
  type ProductVariantId,
} from './utils/productVariants';
import type { QualityTier } from './utils/mobilePerformance';
import {
  parseLegacyProductRedirect,
  type ProductInfoAccordionId,
} from './utils/productExperienceData';
import { HAPPIME_FALLBACK_RENDERS } from './three/happimeAssetLoader';
import { Header } from './components/Header';
import { MobileNavigation } from './components/MobileNavigation';
import { MobileAppShell } from './components/MobileAppShell';
import { ProductStage } from './components/ProductStage';
import { HeroSection } from './components/HeroSection';
import { ProductStory } from './components/ProductStory';
import { IngredientsOrbit } from './components/IngredientsOrbit';
import { ProductBenefits } from './components/ProductBenefits';
import { ProductFamilyShowcase } from './components/ProductFamilyShowcase';
import { ProductCollection } from './components/ProductCollection';
import type { ProductInfoSectionRequest } from './components/ProductInformationDisclosure';
import { BrandFinale } from './components/BrandFinale';
import { Footer } from './components/Footer';
import { LanguageProvider } from './data/languageContext';
import { CartDrawer } from './components/CartDrawer';
import {
  CheckoutSheet,
  type StorefrontCommerceCapabilities,
} from './components/CheckoutSheet';
import { CustomerAccountAndTrackingModal } from './components/CustomerAccountAndTrackingModal';
import { AddToBagToast, type BagToastPayload } from './components/AddToBagToast';

function readInitialLegacyTarget() {
  if (typeof window === 'undefined') return null;
  try {
    return parseLegacyProductRedirect(
      window.location.search,
      window.location.pathname,
    );
  } catch {
    return null;
  }
}

export default function App() {
  const initialLegacyTargetRef = useRef(readInitialLegacyTarget());

  const [activeFlavour, setActiveFlavour] = useState<FlavourId>(
    () => initialLegacyTargetRef.current?.flavourId ?? 'bergamot',
  );
  const [activeScene, setActiveScene] = useState<StageSceneId>('hero');
  const [ingredientBurst, setIngredientBurst] = useState(0);
  const [collectionHandoffAlpha, setCollectionHandoffAlpha] = useState(1);
  const [scrolled, setScrolled] = useState(false);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      return loadPersistedCart(window.localStorage);
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [trackingModal, setTrackingModal] = useState<{
    open: boolean;
    orderNumber?: string;
    trackingToken?: string;
  }>({ open: false });
  const [commerceCapabilities, setCommerceCapabilities] =
    useState<StorefrontCommerceCapabilities | null>(null);

  useEffect(() => {
    fetch('/api/storefront/bootstrap')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.commerce) setCommerceCapabilities(data.commerce);
      })
      .catch(() => {
        // Fallback gracefully to confirmed defaults
      });
  }, []);

  const [productInfoRequest, setProductInfoRequest] =
    useState<ProductInfoSectionRequest | null>(null);
  const productInfoNonceRef = useRef(0);

  const [pairingInView, setPairingInView] = useState(false);
  const [pairingSelection, setPairingSelection] = useState({
    calmQty: 1,
    periodQty: 1,
  });
  const [selectedLittleMomentId, setSelectedLittleMomentId] =
    useState<LittleMomentId>(DEFAULT_LITTLE_MOMENT_ID);

  // Independent pack-size & pack-quantity selections per product world (6 variants total)
  const [selectedPackByFlavour, setSelectedPackByFlavour] = useState<
    Record<FlavourId, PackSize>
  >(() => {
    const initial: Record<FlavourId, PackSize> = {
      bergamot: DEFAULT_PACK_SIZE,
      fig: DEFAULT_PACK_SIZE,
    };
    const legacy = initialLegacyTargetRef.current;
    if (legacy?.packSize) {
      initial[legacy.flavourId] = legacy.packSize;
    }
    return initial;
  });

  const [selectedQtyByFlavour, setSelectedQtyByFlavour] = useState<
    Record<FlavourId, number>
  >({
    bergamot: 1,
    fig: 1,
  });

  const [webglAvailable, setWebglAvailable] = useState(true);
  const [modelsReady, setModelsReady] = useState(false);
  const [qualityTier, setQualityTier] = useState<QualityTier>('high');
  const [bagToast, setBagToast] = useState<BagToastPayload | null>(null);
  const toastSeqRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const [viewportMetrics, setViewportMetrics] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    layoutHeight: typeof window !== 'undefined' ? window.innerHeight : 900,
    visualHeight:
      typeof window !== 'undefined'
        ? (window.visualViewport?.height ?? window.innerHeight)
        : 900,
    editableFocused: false,
  }));
  const [snapshots, setSnapshots] = useState<Record<FlavourId, string> | null>({
    ...HAPPIME_FALLBACK_RENDERS,
  });

  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const activeThemeId = getThemeWorldId(activeFlavour);

  // Sync system prefers-reduced-motion changes
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Track viewport & visualViewport for mobile application shell and keyboard detection
  useEffect(() => {
    const isEditableElement = (el: Element | null): boolean => {
      if (!el || !(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        el.isContentEditable
      );
    };

    const syncViewport = () => {
      const width = window.innerWidth;
      const layoutHeight = window.innerHeight;
      const visualHeight = window.visualViewport?.height ?? window.innerHeight;
      const editableFocused = isEditableElement(document.activeElement);
      setViewportMetrics((prev) =>
        prev.width === width &&
        prev.layoutHeight === layoutHeight &&
        prev.visualHeight === visualHeight &&
        prev.editableFocused === editableFocused
          ? prev
          : { width, layoutHeight, visualHeight, editableFocused },
      );
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.addEventListener('focusin', syncViewport);
    window.addEventListener('focusout', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.removeEventListener('focusin', syncViewport);
      window.removeEventListener('focusout', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Persist cart safely to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(cartItems));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [cartItems]);

  // Synchronize HappiMe data-theme and all centralized semantic CSS custom properties
  useEffect(() => {
    const world = getThemeForSlot(activeFlavour);
    const root = document.documentElement;
    root.setAttribute('data-theme', world.id);
    for (const [token, value] of Object.entries(world.cssVars)) {
      root.style.setProperty(token, value);
    }
  }, [activeFlavour]);

  // Track subtle header scroll state
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSelectFlavour = useCallback((id: FlavourId) => {
    setActiveFlavour(id);
  }, []);

  const scrollToProductInCollection = useCallback(
    (id: FlavourId, packSize?: PackSize, instant = false) => {
      setActiveFlavour(id);
      if (packSize) {
        setSelectedPackByFlavour((prev) =>
          prev[id] === packSize ? prev : { ...prev, [id]: packSize },
        );
      }
      setMobileMenuOpen(false);
      const behavior: ScrollBehavior =
        instant || reducedMotion ? 'auto' : 'smooth';
      window.requestAnimationFrame(() => {
        const panel = document.querySelector<HTMLElement>(
          `[data-testid="boutique-world-${id}"]`,
        );
        if (panel) {
          panel.scrollIntoView({ behavior, block: 'start' });
        } else {
          document.getElementById('collection')?.scrollIntoView({ behavior });
        }
      });
    },
    [reducedMotion],
  );

  // Redirect any previously accessible Product Details URL cleanly to the primary product collection
  useEffect(() => {
    const cleanLegacyUrl = () => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('product');
        url.searchParams.delete('pack');
        const nextSearch = url.searchParams.toString();
        const nextUrl = `/${nextSearch ? `?${nextSearch}` : ''}#collection`;
        window.history.replaceState({}, '', nextUrl);
      } catch {
        // Ignore history API restrictions in sandboxed environments
      }
    };

    const initialTarget = initialLegacyTargetRef.current;
    if (initialTarget) {
      initialLegacyTargetRef.current = null;
      cleanLegacyUrl();
      scrollToProductInCollection(
        initialTarget.flavourId,
        initialTarget.packSize ?? undefined,
        true,
      );
    }

    const onPopState = () => {
      try {
        const legacy = parseLegacyProductRedirect(
          window.location.search,
          window.location.pathname,
        );
        if (legacy) {
          cleanLegacyUrl();
          scrollToProductInCollection(
            legacy.flavourId,
            legacy.packSize ?? undefined,
            false,
          );
        }
      } catch {
        // Ignore URL parsing errors
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [scrollToProductInCollection]);

  const showBagToast = useCallback((next: Omit<BagToastPayload, 'seq'>) => {
    toastSeqRef.current += 1;
    const seq = toastSeqRef.current;
    setBagToast({ ...next, seq });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setBagToast((cur) => (cur && cur.seq === seq ? null : cur));
    }, 4200);
  }, []);

  const dismissBagToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setBagToast(null);
  }, []);

  const handleSelectPackSize = useCallback(
    (id: FlavourId, packSize: PackSize) => {
      setSelectedPackByFlavour((prev) =>
        prev[id] === packSize ? prev : { ...prev, [id]: packSize },
      );
    },
    [],
  );

  const handleChangePackQuantity = useCallback(
    (id: FlavourId, quantity: number) => {
      const safeQty = Math.max(1, Math.min(12, Math.floor(quantity)));
      setSelectedQtyByFlavour((prev) =>
        prev[id] === safeQty ? prev : { ...prev, [id]: safeQty },
      );
    },
    [],
  );

  const handleAddToCart = useCallback(
    (id: FlavourId, qty = 1, packSize: PackSize = DEFAULT_PACK_SIZE) => {
      const variant = getVariantForFlavourAndPack(id, packSize);
      if (!variant.purchaseEligible) return;
      setCartItems((prev) => addToCart(prev, id, qty, packSize));
      showBagToast({
        kind: 'single',
        flavourId: id,
        packSize,
        quantityAdded: qty,
      });
    },
    [showBagToast],
  );

  const handleAddFromCartDrawer = useCallback((id: FlavourId, qty = 1) => {
    setCartItems((prev) => addToCart(prev, id, qty, DEFAULT_PACK_SIZE));
  }, []);

  const handleAddDuo = useCallback(
    (bergamotQty: number, figQty: number) => {
      const total = bergamotQty + figQty;
      if (total <= 0) return;
      setCartItems((prev) => addDuoSelectionToCart(prev, bergamotQty, figQty));
      showBagToast({
        kind: 'duo',
        quantityAdded: total,
        bergamotAdded: bergamotQty,
        figAdded: figQty,
      });
    },
    [showBagToast],
  );

  const handleBuyNowSingle = useCallback(
    (flavourId: FlavourId, qty = 1, packSize: PackSize = DEFAULT_PACK_SIZE) => {
      const result = prepareBuyNowCart(cartItems, {
        kind: 'single',
        flavourId,
        packSize,
        quantity: qty,
      });
      if (!result.valid) return;
      setCartItems(result.items);
      dismissBagToast();
      setCartOpen(false);
      setMobileMenuOpen(false);
      setCheckoutOpen(true);
    },
    [cartItems, dismissBagToast],
  );

  const handleBuyNowBundle = useCallback(
    (calmQty: number, periodQty: number) => {
      const result = prepareBuyNowCart(cartItems, {
        kind: 'bundle',
        calmQty,
        periodQty,
      });
      if (!result.valid) return;
      setCartItems(result.items);
      dismissBagToast();
      setCartOpen(false);
      setMobileMenuOpen(false);
      setCheckoutOpen(true);
    },
    [cartItems, dismissBagToast],
  );

  const handleProceedToCheckout = useCallback(() => {
    if (cartItems.length === 0) return;
    dismissBagToast();
    setCartOpen(false);
    setCheckoutOpen(true);
  }, [cartItems.length, dismissBagToast]);

  const handleCheckoutBackToBag = useCallback(() => {
    setCheckoutOpen(false);
    setCartOpen(true);
  }, []);

  const handleUpdateQty = useCallback(
    (key: FlavourId | ProductVariantId, qty: number) => {
      setCartItems((prev) => updateCartQuantity(prev, key, qty));
    },
    [],
  );

  const handleRemoveItem = useCallback((key: FlavourId | ProductVariantId) => {
    setCartItems((prev) => removeFromCart(prev, key));
  }, []);

  const handleSnapshotsReady = useCallback((rendered: Record<FlavourId, string>) => {
    setSnapshots(rendered);
  }, []);

  const scrollToCollection = useCallback(() => {
    document.getElementById('collection')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [reducedMotion]);

  const scrollToPairing = useCallback(() => {
    document.getElementById('pairing-builder')?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [reducedMotion]);

  const handleOpenProductInfo = useCallback(
    (section: ProductInfoAccordionId = 'pack-storage', flavourId?: FlavourId) => {
      productInfoNonceRef.current += 1;
      setProductInfoRequest({
        section,
        flavourId,
        nonce: productInfoNonceRef.current,
      });
      setMobileMenuOpen(false);
      window.requestAnimationFrame(() => {
        document.getElementById('product-information')?.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      });
    },
    [reducedMotion],
  );

  const openCartDrawer = useCallback(() => {
    dismissBagToast();
    setCheckoutOpen(false);
    setCartOpen(true);
  }, [dismissBagToast]);

  // Native-app-style bottom tab navigation (Home · Shop · Combos · Bag)
  const handleNavigateMobileTab = useCallback(
    (tab: MobileNavTab) => {
      if (tab === 'bag') {
        openCartDrawer();
        return;
      }

      setCartOpen(false);
      setCheckoutOpen(false);
      setMobileMenuOpen(false);

      if (tab === 'home') {
        window.scrollTo({
          top: 0,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      } else if (tab === 'shop') {
        document.getElementById('collection')?.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      } else if (tab === 'combos') {
        document.getElementById('pairing-builder')?.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }
    },
    [openCartDrawer, reducedMotion],
  );

  const cartCount = getCartCount(cartItems);
  const keyboardOpen =
    viewportMetrics.editableFocused &&
    isVirtualKeyboardLikelyOpen(
      viewportMetrics.layoutHeight,
      viewportMetrics.visualHeight,
    );

  const mobileShellState = useMemo(
    () =>
      resolveMobileAppShellState({
        viewportWidth: viewportMetrics.width,
        activeScene,
        activeFlavour,
        selectedPackByFlavour,
        selectedQtyByFlavour,
        pairingInView,
        pairingCalmQty: pairingSelection.calmQty,
        pairingPeriodQty: pairingSelection.periodQty,
        selectedLittleMomentId,
        cartOpen,
        checkoutOpen,
        mobileMenuOpen,
        keyboardOpen,
      }),
    [
      viewportMetrics.width,
      activeScene,
      activeFlavour,
      selectedPackByFlavour,
      selectedQtyByFlavour,
      pairingInView,
      pairingSelection.calmQty,
      pairingSelection.periodQty,
      selectedLittleMomentId,
      cartOpen,
      checkoutOpen,
      mobileMenuOpen,
      keyboardOpen,
    ],
  );

  const handleShellAddToBag = useCallback(() => {
    if (mobileShellState.actionDisabled) {
      return;
    }
    if (mobileShellState.purchaseMode === 'bundle-builder') {
      handleAddDuo(
        mobileShellState.bundleCalmQty,
        mobileShellState.bundlePeriodQty,
      );
      return;
    }
    handleAddToCart(
      mobileShellState.targetFlavourId,
      mobileShellState.targetQuantity,
      mobileShellState.targetPackSize,
    );
  }, [handleAddDuo, handleAddToCart, mobileShellState]);

  const handleShellBuyNow = useCallback(() => {
    if (mobileShellState.actionDisabled) {
      return;
    }
    if (mobileShellState.purchaseMode === 'bundle-builder') {
      handleBuyNowBundle(
        mobileShellState.bundleCalmQty,
        mobileShellState.bundlePeriodQty,
      );
      return;
    }
    handleBuyNowSingle(
      mobileShellState.targetFlavourId,
      mobileShellState.targetQuantity,
      mobileShellState.targetPackSize,
    );
  }, [handleBuyNowBundle, handleBuyNowSingle, mobileShellState]);

  const handleOpenMobileMenu = useCallback(() => {
    setMobileMenuOpen(true);
  }, []);

  const handleCloseMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  const handleCloseCart = useCallback(() => {
    setCartOpen(false);
  }, []);

  const handleCloseCheckout = useCallback(() => {
    setCheckoutOpen(false);
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleOpenOrderTracking = useCallback(() => {
    setTrackingModal({ open: true });
  }, []);

  const handleTrackOrder = useCallback(
    (orderNumber: string, trackingToken: string) => {
      setTrackingModal({ open: true, orderNumber, trackingToken });
    },
    [],
  );

  const handleCloseTrackingModal = useCallback(() => {
    setTrackingModal({ open: false });
  }, []);

  const liftToastForShell =
    mobileShellState.showBottomNav || mobileShellState.showPurchaseBar;

  return (
    <LanguageProvider>
      <div
        data-theme={activeThemeId}
        data-active-flavour={activeFlavour}
        data-active-scene={activeScene}
        className={`min-h-screen relative ${reducedMotion ? 'reduced-motion' : ''}`}
      >
        {/* Persistent Transparent Three.js Product Stage */}
        <ProductStage
          activeFlavour={activeFlavour}
          reducedMotion={reducedMotion}
          onSelectFlavour={handleSelectFlavour}
          onSceneChange={setActiveScene}
          onIngredientBurstChange={setIngredientBurst}
          onCollectionHandoffChange={setCollectionHandoffAlpha}
          onWebGLStatus={setWebglAvailable}
          onModelsReady={setModelsReady}
          onQualityTierChange={setQualityTier}
          onSnapshotsReady={handleSnapshotsReady}
        />

        {/* Minimal Adaptive Header */}
        <Header
          activeFlavour={activeFlavour}
          activeScene={activeScene}
          cartCount={cartCount}
          scrolled={scrolled}
          onOpenCart={openCartDrawer}
          onOpenMobileMenu={handleOpenMobileMenu}
        />

        {/* Mobile Navigation Drawer */}
        <MobileNavigation
          open={mobileMenuOpen}
          activeFlavour={activeFlavour}
          activeScene={activeScene}
          onSelectFlavour={handleSelectFlavour}
          onClose={handleCloseMobileMenu}
        />

        {/* Main Editorial Flagship Flow */}
        <main>
          <HeroSection
            activeFlavour={activeFlavour}
            reducedMotion={reducedMotion}
            webglAvailable={webglAvailable}
            modelsReady={modelsReady}
            snapshots={snapshots}
            onSelectFlavour={handleSelectFlavour}
            onQuickAdd={(id) => handleAddToCart(id, 1)}
            onBuyNow={(id) => handleBuyNowSingle(id, 1)}
          />

          <ProductStory
            activeFlavour={activeFlavour}
            reducedMotion={reducedMotion}
            webglAvailable={webglAvailable}
            modelsReady={modelsReady}
            snapshots={snapshots}
          />

          <IngredientsOrbit
            activeFlavour={activeFlavour}
            burstProgress={ingredientBurst}
            reducedMotion={reducedMotion}
            webglAvailable={webglAvailable}
            modelsReady={modelsReady}
            qualityTier={qualityTier}
            snapshots={snapshots}
            onSelectFlavour={handleSelectFlavour}
          />

          <ProductFamilyShowcase
            activeFlavour={activeFlavour}
            reducedMotion={reducedMotion}
            webglAvailable={webglAvailable}
            modelsReady={modelsReady}
            onSelectFlavour={handleSelectFlavour}
            onExploreProduct={(id) => scrollToProductInCollection(id)}
          />

          <ProductCollection
            activeFlavour={activeFlavour}
            selectedPackByFlavour={selectedPackByFlavour}
            selectedQtyByFlavour={selectedQtyByFlavour}
            collectionHandoffAlpha={collectionHandoffAlpha}
            reducedMotion={reducedMotion}
            snapshots={snapshots}
            productInfoRequest={productInfoRequest}
            onSelectFlavour={handleSelectFlavour}
            onSelectPackSize={handleSelectPackSize}
            onChangePackQuantity={handleChangePackQuantity}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNowSingle}
            onAddDuo={handleAddDuo}
            onPairingSelectionChange={setPairingSelection}
            onLittleMomentChange={setSelectedLittleMomentId}
            onPairingInViewChange={setPairingInView}
          />

          <BrandFinale
            snapshots={snapshots}
            reducedMotion={reducedMotion}
            onSelectFlavour={handleSelectFlavour}
            onShopNow={scrollToCollection}
          />

          <ProductBenefits
            activeFlavour={activeFlavour}
            snapshots={snapshots}
            reducedMotion={reducedMotion}
            onSelectFlavour={handleSelectFlavour}
            onDiscoverBites={scrollToCollection}
            onOpenProductInfo={() =>
              handleOpenProductInfo('ingredients-allergens', activeFlavour)
            }
          />
        </main>

        <Footer
          activeFlavour={activeFlavour}
          reducedMotion={reducedMotion}
          snapshots={snapshots}
          onSetReducedMotion={setReducedMotion}
          onDiscoverBites={scrollToCollection}
          onSelectProductInCollection={(id) => scrollToProductInCollection(id)}
          onOpenProductInfo={handleOpenProductInfo}
          onScrollToPairing={scrollToPairing}
          onOpenOrderTracking={handleOpenOrderTracking}
        />

        {/* Authoritative Mobile-Only Native Application Shell (Context Purchase Bar + Permanent Bottom Nav) */}
        <MobileAppShell
          shellState={mobileShellState}
          cartCount={cartCount}
          onNavigateTab={handleNavigateMobileTab}
          onPrimaryAddToBag={handleShellAddToBag}
          onPrimaryBuyNow={handleShellBuyNow}
        />

        {/* Non-Blocking Tactile Add-to-Bag Toast (Floats cleanly above measured Mobile App Shell) */}
        {!cartOpen && !checkoutOpen && (
          <AddToBagToast
            payload={bagToast}
            cartCount={cartCount}
            snapshots={snapshots}
            liftForStickyBar={liftToastForShell}
            onViewBag={openCartDrawer}
            onDismiss={dismissBagToast}
          />
        )}

        {/* Slide-Over Accessible Shopping Bag Drawer */}
        <CartDrawer
          open={cartOpen}
          items={cartItems}
          activeFlavour={activeFlavour}
          snapshots={snapshots}
          onClose={handleCloseCart}
          onUpdateQuantity={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onQuickAdd={(id) => handleAddFromCartDrawer(id, 1)}
          onProceedToCheckout={handleProceedToCheckout}
        />

        {/* Real Checkout & Order Summary Sheet */}
        <CheckoutSheet
          open={checkoutOpen}
          items={cartItems}
          snapshots={snapshots}
          commerceCapabilities={commerceCapabilities}
          onClose={handleCloseCheckout}
          onBackToBag={handleCheckoutBackToBag}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemoveItem}
          onClearCart={handleClearCart}
          onTrackOrder={handleTrackOrder}
        />

        {/* Protected Customer Order Tracking & Isolated Customer Account */}
        <CustomerAccountAndTrackingModal
          open={trackingModal.open}
          initialOrderNumber={trackingModal.orderNumber}
          initialTrackingToken={trackingModal.trackingToken}
          onClose={handleCloseTrackingModal}
        />
      </div>
    </LanguageProvider>
  );
}

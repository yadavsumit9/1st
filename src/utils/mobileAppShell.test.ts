import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isVirtualKeyboardLikelyOpen,
  resolveActiveMobileTab,
  resolveMobileAppShellState,
  type MobileAppShellInputs,
} from './mobileAppShell';

const BASE_MOBILE: MobileAppShellInputs = {
  viewportWidth: 390,
  activeScene: 'hero',
  activeFlavour: 'bergamot',
  detailProductId: null,
  detailQuantity: 1,
  pairingInView: false,
  pairingCalmQty: 1,
  pairingPeriodQty: 1,
  cartOpen: false,
  checkoutOpen: false,
  mobileMenuOpen: false,
  keyboardOpen: false,
};

test('mobile app shell is strictly disabled on desktop (>= 1024px)', () => {
  for (const width of [1024, 1366, 1440, 1920]) {
    const state = resolveMobileAppShellState({
      ...BASE_MOBILE,
      viewportWidth: width,
    });
    assert.equal(state.isMobileShellActive, false);
    assert.equal(state.showBottomNav, false);
    assert.equal(state.showPurchaseBar, false);
    assert.equal(state.purchaseMode, 'hidden');
  }
});

test('mobile app shell shows permanent bottom nav + active homepage product across all scroll scenes', () => {
  const calmHome = resolveMobileAppShellState(BASE_MOBILE);
  assert.equal(calmHome.showBottomNav, true);
  assert.equal(calmHome.showPurchaseBar, true);
  assert.equal(calmHome.activeTab, 'home');
  assert.equal(calmHome.purchaseMode, 'homepage-product');
  assert.equal(calmHome.targetFlavourId, 'bergamot');
  assert.equal(calmHome.totalDisplay, '₹1,199');

  const periodStory = resolveMobileAppShellState({
    ...BASE_MOBILE,
    activeScene: 'story',
    activeFlavour: 'fig',
  });
  assert.equal(periodStory.showBottomNav, true);
  assert.equal(periodStory.showPurchaseBar, true);
  assert.equal(periodStory.activeTab, 'home');
  assert.equal(periodStory.targetFlavourId, 'fig');
  assert.equal(periodStory.totalDisplay, '₹1,499');

  const collectionView = resolveMobileAppShellState({
    ...BASE_MOBILE,
    activeScene: 'collection',
    activeFlavour: 'bergamot',
  });
  assert.equal(collectionView.showBottomNav, true);
  assert.equal(collectionView.activeTab, 'shop');
  assert.equal(collectionView.purchaseMode, 'homepage-product');
});

test('mobile app shell adapts purchase bar to Product Details product and live quantity', () => {
  const pdpState = resolveMobileAppShellState({
    ...BASE_MOBILE,
    activeFlavour: 'bergamot',
    detailProductId: 'fig',
    detailQuantity: 2,
  });

  assert.equal(pdpState.showBottomNav, true);
  assert.equal(pdpState.showPurchaseBar, true);
  assert.equal(pdpState.activeTab, 'shop');
  assert.equal(pdpState.purchaseMode, 'pdp-product');
  assert.equal(pdpState.targetFlavourId, 'fig');
  assert.equal(pdpState.targetQuantity, 2);
  assert.equal(pdpState.totalPaise, 299800);
  assert.equal(pdpState.totalDisplay, '₹2,998');
});

test('mobile app shell adapts purchase bar to live Bundle Builder selection and disables empty bundle', () => {
  const bundleState = resolveMobileAppShellState({
    ...BASE_MOBILE,
    activeScene: 'collection',
    pairingInView: true,
    pairingCalmQty: 2,
    pairingPeriodQty: 1,
  });

  assert.equal(bundleState.showBottomNav, true);
  assert.equal(bundleState.showPurchaseBar, true);
  assert.equal(bundleState.activeTab, 'combos');
  assert.equal(bundleState.purchaseMode, 'bundle-builder');
  assert.equal(bundleState.totalPacks, 3);
  assert.equal(bundleState.totalPaise, 389700);
  assert.equal(bundleState.totalDisplay, '₹3,897');
  assert.equal(bundleState.actionDisabled, false);

  const emptyBundle = resolveMobileAppShellState({
    ...BASE_MOBILE,
    activeScene: 'collection',
    pairingInView: true,
    pairingCalmQty: 0,
    pairingPeriodQty: 0,
  });
  assert.equal(emptyBundle.totalPacks, 0);
  assert.equal(emptyBundle.actionDisabled, true);
  assert.equal(emptyBundle.totalDisplay, '₹0');
});

test('mobile app shell suspends cleanly during Cart, Checkout, Menu Drawer, or virtual keyboard', () => {
  for (const override of [
    { cartOpen: true },
    { checkoutOpen: true },
    { mobileMenuOpen: true },
    { keyboardOpen: true },
  ]) {
    const state = resolveMobileAppShellState({
      ...BASE_MOBILE,
      ...override,
    });
    assert.equal(state.showBottomNav, false);
    assert.equal(state.showPurchaseBar, false);
    assert.equal(state.purchaseMode, 'hidden');
  }

  assert.equal(
    resolveActiveMobileTab({
      activeScene: 'story',
      pairingInView: false,
      detailProductId: null,
      cartOpen: true,
      checkoutOpen: false,
    }),
    'bag',
  );
  assert.equal(
    resolveActiveMobileTab({
      activeScene: 'story',
      pairingInView: false,
      detailProductId: null,
      cartOpen: false,
      checkoutOpen: true,
    }),
    'bag',
  );
});

test('virtual keyboard detector ignores minor browser chrome shifts and triggers on real keyboard resize', () => {
  assert.equal(isVirtualKeyboardLikelyOpen(844, 780), false);
  assert.equal(isVirtualKeyboardLikelyOpen(844, 520), true);
  assert.equal(isVirtualKeyboardLikelyOpen(0, 520), false);
});

test('mobile app shell reflects Little Moments combination with honest Price Pending state', () => {
  const lmState = resolveMobileAppShellState({
    ...BASE_MOBILE,
    activeScene: 'collection',
    pairingInView: true,
    selectedLittleMomentId: 'all-of-me',
  });

  assert.equal(lmState.showBottomNav, true);
  assert.equal(lmState.showPurchaseBar, true);
  assert.equal(lmState.activeTab, 'combos');
  assert.equal(lmState.purchaseMode, 'little-moments');
  assert.equal(lmState.littleMomentName, 'All of Me.');
  assert.equal(lmState.littleMomentTotalBites, 48);
  assert.equal(lmState.bundleCalmQty, 28);
  assert.equal(lmState.bundlePeriodQty, 20);
  assert.equal(lmState.totalPaise, null);
  assert.equal(lmState.totalDisplay, 'Price Pending');
  assert.equal(lmState.actionDisabled, true);
});

test('mobile app shell tracks selected boutique pack sizes with confirmed INR totals and pack names', () => {
  const calmTrial = resolveMobileAppShellState({
    ...BASE_MOBILE,
    activeScene: 'collection',
    activeFlavour: 'bergamot',
    selectedPackByFlavour: { bergamot: 10, fig: 28 },
    selectedQtyByFlavour: { bergamot: 2, fig: 1 },
  });
  assert.equal(calmTrial.targetVariantId, 'calm-10');
  assert.equal(calmTrial.targetPackSize, 10);
  assert.equal(calmTrial.targetPackName, 'Trial Pack');
  assert.equal(calmTrial.targetQuantity, 2);
  assert.equal(calmTrial.totalPaise, 90000);
  assert.equal(calmTrial.totalDisplay, '₹900');
  assert.equal(calmTrial.actionDisabled, false);

  const calmRitual = resolveMobileAppShellState({
    ...BASE_MOBILE,
    activeScene: 'collection',
    activeFlavour: 'bergamot',
    selectedPackByFlavour: { bergamot: 15, fig: 28 },
    selectedQtyByFlavour: { bergamot: 2, fig: 1 },
  });
  assert.equal(calmRitual.targetVariantId, 'calm-15');
  assert.equal(calmRitual.targetPackName, 'Little Ritual Pack');
  assert.equal(calmRitual.totalPaise, 129800);
  assert.equal(calmRitual.totalDisplay, '₹1,298');
  assert.equal(calmRitual.actionDisabled, false);

  const periodEveryday = resolveMobileAppShellState({
    ...BASE_MOBILE,
    activeScene: 'collection',
    activeFlavour: 'fig',
    selectedPackByFlavour: { bergamot: 10, fig: 28 },
    selectedQtyByFlavour: { bergamot: 2, fig: 2 },
  });
  assert.equal(periodEveryday.targetVariantId, 'period-28');
  assert.equal(periodEveryday.targetPackSize, 28);
  assert.equal(periodEveryday.targetPackName, 'Everyday Pack');
  assert.equal(periodEveryday.targetQuantity, 2);
  assert.equal(periodEveryday.totalPaise, 299800);
  assert.equal(periodEveryday.totalDisplay, '₹2,998');
  assert.equal(periodEveryday.actionDisabled, false);
});



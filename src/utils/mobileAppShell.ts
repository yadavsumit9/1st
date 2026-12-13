import type { FlavourId } from '../data/products';
import {
  computeLittleMomentOrderSummary,
  type LittleMomentId,
} from './littleMoments';
import { calculateBundleTotalPaise, formatPricePaise } from './pricing';
import {
  calculateVariantLineTotalPaise,
  DEFAULT_PACK_SIZE,
  getVariantForFlavourAndPack,
  type PackSize,
  type PackTierName,
  type ProductVariantId,
} from './productVariants';
import type { StageSceneId } from './stageChoreography';

export type MobileNavTab = 'home' | 'shop' | 'combos' | 'bag';

export type MobilePurchaseBarMode =
  | 'homepage-product'
  | 'pdp-product'
  | 'bundle-builder'
  | 'little-moments'
  | 'hidden';

export interface MobileAppShellInputs {
  viewportWidth: number;
  activeScene: StageSceneId;
  activeFlavour: FlavourId;
  /** Independently selected pack size per product world (defaults to 28 when omitted). */
  selectedPackByFlavour?: Partial<Record<FlavourId, PackSize>>;
  /** Selected pack quantity per product world in the boutique (defaults to 1). */
  selectedQtyByFlavour?: Partial<Record<FlavourId, number>>;
  detailProductId: FlavourId | null;
  detailQuantity: number;
  pairingInView: boolean;
  pairingCalmQty: number;
  pairingPeriodQty: number;
  selectedLittleMomentId?: LittleMomentId | null;
  cartOpen: boolean;
  checkoutOpen: boolean;
  mobileMenuOpen: boolean;
  keyboardOpen: boolean;
}

export interface MobileAppShellState {
  isMobileShellActive: boolean;
  showBottomNav: boolean;
  showPurchaseBar: boolean;
  activeTab: MobileNavTab;
  purchaseMode: MobilePurchaseBarMode;
  targetFlavourId: FlavourId;
  targetVariantId: ProductVariantId;
  targetPackSize: PackSize;
  targetPackName: PackTierName;
  targetQuantity: number;
  bundleCalmQty: number;
  bundlePeriodQty: number;
  totalPacks: number;
  totalPaise: number | null;
  totalDisplay: string;
  actionDisabled: boolean;
  littleMomentName?: string;
  littleMomentTotalBites?: number;
}

/**
 * Detects whether an on-screen virtual keyboard is likely open on mobile by
 * comparing layout viewport height against visualViewport height.
 */
export function isVirtualKeyboardLikelyOpen(
  layoutHeight: number,
  visualViewportHeight: number,
): boolean {
  if (
    !Number.isFinite(layoutHeight) ||
    !Number.isFinite(visualViewportHeight) ||
    layoutHeight <= 0 ||
    visualViewportHeight <= 0
  ) {
    return false;
  }
  return layoutHeight - visualViewportHeight > 160;
}

/**
 * Resolves the active destination tab for the permanent mobile bottom navigation.
 */
export function resolveActiveMobileTab(params: {
  activeScene: StageSceneId;
  pairingInView: boolean;
  detailProductId: FlavourId | null;
  cartOpen: boolean;
  checkoutOpen: boolean;
}): MobileNavTab {
  if (params.cartOpen || params.checkoutOpen) {
    return 'bag';
  }
  if (params.detailProductId !== null) {
    return 'shop';
  }
  if (params.pairingInView) {
    return 'combos';
  }
  if (params.activeScene === 'collection') {
    return 'shop';
  }
  return 'home';
}

/**
 * Pure state machine governing the unified mobile-only (< 1024px) native
 * application shell: permanent 4-tab bottom navigation + context-aware
 * instant shopping bar synchronized with the focused product's exact pack variant.
 */
export function resolveMobileAppShellState(
  inputs: MobileAppShellInputs,
): MobileAppShellState {
  const activeTab = resolveActiveMobileTab({
    activeScene: inputs.activeScene,
    pairingInView: inputs.pairingInView,
    detailProductId: inputs.detailProductId,
    cartOpen: inputs.cartOpen,
    checkoutOpen: inputs.checkoutOpen,
  });

  const safeFlavour = inputs.detailProductId ?? inputs.activeFlavour;
  const targetPackSize: PackSize =
    inputs.selectedPackByFlavour?.[safeFlavour] ?? DEFAULT_PACK_SIZE;
  const targetVariant = getVariantForFlavourAndPack(safeFlavour, targetPackSize);

  const fallbackUnitPaise = calculateVariantLineTotalPaise(
    targetVariant.variantId,
    1,
  );
  const fallbackUnitDisplay =
    fallbackUnitPaise !== null
      ? formatPricePaise(fallbackUnitPaise)
      : 'Price Pending';

  // Strict desktop protection: never render mobile bottom shell at >= 1024px
  if (inputs.viewportWidth >= 1024) {
    return {
      isMobileShellActive: false,
      showBottomNav: false,
      showPurchaseBar: false,
      activeTab,
      purchaseMode: 'hidden',
      targetFlavourId: safeFlavour,
      targetVariantId: targetVariant.variantId,
      targetPackSize: targetVariant.packSize,
      targetPackName: targetVariant.packName,
      targetQuantity: 1,
      bundleCalmQty: inputs.pairingCalmQty,
      bundlePeriodQty: inputs.pairingPeriodQty,
      totalPacks: 1,
      totalPaise: fallbackUnitPaise,
      totalDisplay: fallbackUnitDisplay,
      actionDisabled: !targetVariant.purchaseEligible,
    };
  }

  // Suspend bottom shell while Checkout, Cart drawer, Menu drawer, or virtual keyboard is open
  if (
    inputs.checkoutOpen ||
    inputs.cartOpen ||
    inputs.mobileMenuOpen ||
    inputs.keyboardOpen
  ) {
    return {
      isMobileShellActive: true,
      showBottomNav: false,
      showPurchaseBar: false,
      activeTab,
      purchaseMode: 'hidden',
      targetFlavourId: safeFlavour,
      targetVariantId: targetVariant.variantId,
      targetPackSize: targetVariant.packSize,
      targetPackName: targetVariant.packName,
      targetQuantity: 1,
      bundleCalmQty: inputs.pairingCalmQty,
      bundlePeriodQty: inputs.pairingPeriodQty,
      totalPacks: 1,
      totalPaise: fallbackUnitPaise,
      totalDisplay: fallbackUnitDisplay,
      actionDisabled: !targetVariant.purchaseEligible,
    };
  }

  // Context 1: Product Details Experience — locked to viewed product, selected pack & live qty
  if (inputs.detailProductId !== null) {
    const qty = Math.max(1, Math.min(24, Math.floor(inputs.detailQuantity || 1)));
    const totalPaise = calculateVariantLineTotalPaise(
      targetVariant.variantId,
      qty,
    );
    return {
      isMobileShellActive: true,
      showBottomNav: true,
      showPurchaseBar: true,
      activeTab,
      purchaseMode: 'pdp-product',
      targetFlavourId: inputs.detailProductId,
      targetVariantId: targetVariant.variantId,
      targetPackSize: targetVariant.packSize,
      targetPackName: targetVariant.packName,
      targetQuantity: qty,
      bundleCalmQty: inputs.pairingCalmQty,
      bundlePeriodQty: inputs.pairingPeriodQty,
      totalPacks: qty,
      totalPaise,
      totalDisplay:
        totalPaise !== null ? formatPricePaise(totalPaise) : 'Price Pending',
      actionDisabled: !targetVariant.purchaseEligible || totalPaise === null,
    };
  }

  // Context 2A: Inside THE HappiMe COLLECTION OF LITTLE MOMENTS (individual bite combinations)
  if (inputs.pairingInView && inputs.selectedLittleMomentId) {
    const summary = computeLittleMomentOrderSummary(
      inputs.selectedLittleMomentId,
      1,
    );
    return {
      isMobileShellActive: true,
      showBottomNav: true,
      showPurchaseBar: true,
      activeTab,
      purchaseMode: 'little-moments',
      targetFlavourId: inputs.activeFlavour,
      targetVariantId: targetVariant.variantId,
      targetPackSize: targetVariant.packSize,
      targetPackName: targetVariant.packName,
      targetQuantity: summary.units,
      bundleCalmQty: summary.totalCalmBites,
      bundlePeriodQty: summary.totalPeriodBites,
      totalPacks: summary.units,
      totalPaise: summary.lineTotalPaise,
      totalDisplay: summary.lineTotalDisplay,
      actionDisabled: !summary.isPurchasable,
      littleMomentName: summary.name,
      littleMomentTotalBites: summary.totalBites,
    };
  }

  // Context 2B: Legacy Bundle Builder fallback (when selectedLittleMomentId is omitted)
  if (inputs.pairingInView) {
    const calmQty = Math.max(0, Math.min(12, Math.floor(inputs.pairingCalmQty || 0)));
    const periodQty = Math.max(0, Math.min(12, Math.floor(inputs.pairingPeriodQty || 0)));
    const totalPacks = calmQty + periodQty;
    const totalPaise =
      totalPacks > 0 ? calculateBundleTotalPaise(calmQty, periodQty) : 0;
    return {
      isMobileShellActive: true,
      showBottomNav: true,
      showPurchaseBar: true,
      activeTab,
      purchaseMode: 'bundle-builder',
      targetFlavourId: inputs.activeFlavour,
      targetVariantId: targetVariant.variantId,
      targetPackSize: targetVariant.packSize,
      targetPackName: targetVariant.packName,
      targetQuantity: totalPacks,
      bundleCalmQty: calmQty,
      bundlePeriodQty: periodQty,
      totalPacks,
      totalPaise,
      totalDisplay:
        totalPacks > 0 && totalPaise !== null ? formatPricePaise(totalPaise) : '₹0',
      actionDisabled: totalPacks <= 0 || totalPaise === null,
    };
  }

  // Context 3: Homepage & Product Boutique — focused product + exact selected pack & qty
  const boutiqueQty =
    inputs.activeScene === 'collection'
      ? Math.max(
          1,
          Math.min(
            12,
            Math.floor(inputs.selectedQtyByFlavour?.[inputs.activeFlavour] ?? 1),
          ),
        )
      : 1;
  const totalPaise = calculateVariantLineTotalPaise(
    targetVariant.variantId,
    boutiqueQty,
  );
  return {
    isMobileShellActive: true,
    showBottomNav: true,
    showPurchaseBar: true,
    activeTab,
    purchaseMode: 'homepage-product',
    targetFlavourId: inputs.activeFlavour,
    targetVariantId: targetVariant.variantId,
    targetPackSize: targetVariant.packSize,
    targetPackName: targetVariant.packName,
    targetQuantity: boutiqueQty,
    bundleCalmQty: inputs.pairingCalmQty,
    bundlePeriodQty: inputs.pairingPeriodQty,
    totalPacks: boutiqueQty,
    totalPaise,
    totalDisplay:
      totalPaise !== null ? formatPricePaise(totalPaise) : 'Price Pending',
    actionDisabled: !targetVariant.purchaseEligible || totalPaise === null,
  };
}

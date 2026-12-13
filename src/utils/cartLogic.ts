import { type FlavourId } from '../data/products';
import {
  calculateBundleTotalPaise,
  HAPPIME_PRICING_CONFIG,
} from './pricing';
import {
  calculateVariantLineTotalPaise,
  calculateVariantTotalBites,
  DEFAULT_PACK_SIZE,
  getDefaultVariantIdForFlavour,
  getProductVariant,
  getVariantId,
  isProductVariantId,
  PRODUCT_VARIANTS,
  type PackSize,
  type ProductVariantId,
  type ProductVariantRecord,
} from './productVariants';

export interface CartItem {
  flavourId: FlavourId;
  /** Distinct pack variant identifier so e.g. calm-10 and calm-28 never merge. */
  variantId?: ProductVariantId;
  /** Individual chocolate bite count per pack (10, 15, or 28). */
  packSize?: PackSize;
  /** Number of selected packs in the bag (not individual bite count). */
  quantity: number;
}

export const MAX_ITEM_QUANTITY = 24;
export const CART_STORAGE_KEY = 'happime_cart_v1';
export const LEGACY_CART_STORAGE_KEY = 'solere_cart_v1';

interface PersistedCartPayload {
  version: 3;
  currency: 'INR';
  items: CartItem[];
}

export function resolveCartItemVariantId(item: Pick<CartItem, 'flavourId' | 'variantId' | 'packSize'>): ProductVariantId {
  if (item.variantId && isProductVariantId(item.variantId)) {
    return item.variantId;
  }
  if (item.packSize === 10 || item.packSize === 15 || item.packSize === 28) {
    return getVariantId(item.flavourId, item.packSize);
  }
  return getDefaultVariantIdForFlavour(item.flavourId);
}

export function resolveCartItemPackSize(item: Pick<CartItem, 'flavourId' | 'variantId' | 'packSize'>): PackSize {
  if (item.packSize === 10 || item.packSize === 15 || item.packSize === 28) {
    return item.packSize;
  }
  const vid = resolveCartItemVariantId(item);
  return PRODUCT_VARIANTS[vid].packSize;
}

function matchesCartKey(
  item: CartItem,
  targetKey: FlavourId | ProductVariantId,
): boolean {
  if (isProductVariantId(targetKey)) {
    return resolveCartItemVariantId(item) === targetKey;
  }
  return (
    item.flavourId === targetKey &&
    resolveCartItemVariantId(item) === getDefaultVariantIdForFlavour(targetKey)
  );
}

/**
 * Adds a specific pack variant to the shopping bag while keeping different
 * pack sizes of the same product as distinct cart lines (e.g. calm-10 vs calm-28).
 * Refuses to add unconfigured / non-purchasable variants.
 */
export function addVariantToCart(
  items: CartItem[],
  variantId: ProductVariantId,
  amount = 1,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): CartItem[] {
  const safeAmount = Math.max(0, Math.floor(amount));
  if (safeAmount === 0) return items;

  const variant = getProductVariant(variantId, catalog);
  if (!variant || !variant.purchaseEligible) {
    return items;
  }

  const existing = items.find(
    (item) => resolveCartItemVariantId(item) === variantId,
  );
  if (existing) {
    return items.map((item) =>
      resolveCartItemVariantId(item) === variantId
        ? {
            ...item,
            flavourId: variant.flavourId,
            variantId: variant.variantId,
            packSize: variant.packSize,
            quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity + safeAmount),
          }
        : item,
    );
  }

  return [
    ...items,
    {
      flavourId: variant.flavourId,
      variantId: variant.variantId,
      packSize: variant.packSize,
      quantity: Math.min(MAX_ITEM_QUANTITY, safeAmount),
    },
  ];
}

/**
 * Backward-compatible product adder that defaults to the configured Everyday Pack (28 Bites)
 * when `packSize` is omitted, or routes directly to the requested pack variant.
 */
export function addToCart(
  items: CartItem[],
  flavourId: FlavourId,
  amount = 1,
  packSize: PackSize = DEFAULT_PACK_SIZE,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): CartItem[] {
  return addVariantToCart(
    items,
    getVariantId(flavourId, packSize),
    amount,
    catalog,
  );
}

export function addDuoSelectionToCart(
  items: CartItem[],
  bergamotQty: number,
  figQty: number,
): CartItem[] {
  let next = items;
  if (bergamotQty > 0) {
    next = addToCart(next, 'bergamot', bergamotQty);
  }
  if (figQty > 0) {
    next = addToCart(next, 'fig', figQty);
  }
  return next;
}

export function updateCartQuantity(
  items: CartItem[],
  targetKey: FlavourId | ProductVariantId,
  quantity: number,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): CartItem[] {
  const safeQty = Math.floor(quantity);
  if (safeQty <= 0) {
    return items.filter((item) => !matchesCartKey(item, targetKey));
  }
  const clamped = Math.min(MAX_ITEM_QUANTITY, safeQty);
  const exists = items.some((item) => matchesCartKey(item, targetKey));
  if (!exists) {
    const variantId = isProductVariantId(targetKey)
      ? targetKey
      : getDefaultVariantIdForFlavour(targetKey);
    const variant = getProductVariant(variantId, catalog);
    if (!variant || !variant.purchaseEligible) {
      return items;
    }
    return [
      ...items,
      {
        flavourId: variant.flavourId,
        variantId: variant.variantId,
        packSize: variant.packSize,
        quantity: clamped,
      },
    ];
  }
  return items.map((item) =>
    matchesCartKey(item, targetKey) ? { ...item, quantity: clamped } : item,
  );
}

export function removeFromCart(
  items: CartItem[],
  targetKey: FlavourId | ProductVariantId,
): CartItem[] {
  return items.filter((item) => !matchesCartKey(item, targetKey));
}

export type BuyNowIntent =
  | {
      kind: 'single';
      flavourId: FlavourId;
      packSize?: PackSize;
      variantId?: ProductVariantId;
      quantity: number;
    }
  | { kind: 'bundle'; calmQty: number; periodQty: number };

export interface BuyNowPreparationResult {
  valid: boolean;
  items: CartItem[];
  totalPaise: number | null;
}

/**
 * Prepares the shopping bag for an immediate Buy Now checkout review.
 * - Validates selected quantities (>= 1 pack total) AND variant purchase eligibility.
 * - Ensures the exact selected variant is included at least at the requested pack quantity
 *   without duplicating unintentionally or merging into a different pack size.
 * - Strictly preserves any unrelated items already in the user's cart.
 */
export function prepareBuyNowCart(
  items: CartItem[],
  intent: BuyNowIntent,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): BuyNowPreparationResult {
  const ensureVariantAtLeast = (
    list: CartItem[],
    variantId: ProductVariantId,
    requestedQty: number,
  ): { ok: boolean; list: CartItem[] } => {
    const safeQty = Math.min(
      MAX_ITEM_QUANTITY,
      Math.max(0, Math.floor(requestedQty)),
    );
    if (safeQty <= 0) return { ok: true, list };
    const variant = getProductVariant(variantId, catalog);
    if (!variant || !variant.purchaseEligible) {
      return { ok: false, list };
    }
    const existing = list.find(
      (entry) => resolveCartItemVariantId(entry) === variantId,
    );
    if (!existing) {
      return {
        ok: true,
        list: [
          ...list,
          {
            flavourId: variant.flavourId,
            variantId: variant.variantId,
            packSize: variant.packSize,
            quantity: safeQty,
          },
        ],
      };
    }
    const targetQty = Math.max(existing.quantity, safeQty);
    return {
      ok: true,
      list: list.map((entry) =>
        resolveCartItemVariantId(entry) === variantId
          ? {
              ...entry,
              flavourId: variant.flavourId,
              variantId: variant.variantId,
              packSize: variant.packSize,
              quantity: targetQty,
            }
          : entry,
      ),
    };
  };

  if (intent.kind === 'single') {
    const safeQty = Math.floor(intent.quantity);
    if (!Number.isFinite(safeQty) || safeQty < 1) {
      return {
        valid: false,
        items,
        totalPaise: getCartSubtotalPaise(items, catalog),
      };
    }
    const variantId =
      intent.variantId ??
      getVariantId(intent.flavourId, intent.packSize ?? DEFAULT_PACK_SIZE);
    const updated = ensureVariantAtLeast(items, variantId, safeQty);
    if (!updated.ok) {
      return {
        valid: false,
        items,
        totalPaise: getCartSubtotalPaise(items, catalog),
      };
    }
    return {
      valid: true,
      items: updated.list,
      totalPaise: getCartSubtotalPaise(updated.list, catalog),
    };
  }

  const safeCalm = Math.max(0, Math.floor(intent.calmQty));
  const safePeriod = Math.max(0, Math.floor(intent.periodQty));
  if (safeCalm + safePeriod < 1) {
    return {
      valid: false,
      items,
      totalPaise: getCartSubtotalPaise(items, catalog),
    };
  }

  let nextItems = items;
  if (safeCalm > 0) {
    const res = ensureVariantAtLeast(
      nextItems,
      getDefaultVariantIdForFlavour('bergamot'),
      safeCalm,
    );
    if (!res.ok) {
      return {
        valid: false,
        items,
        totalPaise: getCartSubtotalPaise(items, catalog),
      };
    }
    nextItems = res.list;
  }
  if (safePeriod > 0) {
    const res = ensureVariantAtLeast(
      nextItems,
      getDefaultVariantIdForFlavour('fig'),
      safePeriod,
    );
    if (!res.ok) {
      return {
        valid: false,
        items,
        totalPaise: getCartSubtotalPaise(items, catalog),
      };
    }
    nextItems = res.list;
  }

  return {
    valid: true,
    items: nextItems,
    totalPaise: getCartSubtotalPaise(nextItems, catalog),
  };
}

export function getCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotalIndividualBites(
  items: CartItem[],
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): number {
  return items.reduce(
    (sum, item) =>
      sum +
      calculateVariantTotalBites(
        resolveCartItemVariantId(item),
        item.quantity,
        catalog,
      ),
    0,
  );
}

/**
 * Computes cart subtotal in integer paise from the authoritative variant catalogue.
 * Returns null if any item in the cart has no configured price.
 */
export function getCartSubtotalPaise(
  items: CartItem[],
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): number | null {
  let total = 0;
  for (const item of items) {
    const linePaise = calculateVariantLineTotalPaise(
      resolveCartItemVariantId(item),
      item.quantity,
      catalog,
    );
    if (linePaise === null) return null;
    total += linePaise;
  }
  return total;
}

/**
 * Computes cart subtotal in rupees (exact conversion from integer paise).
 */
export function getCartSubtotal(
  items: CartItem[],
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): number {
  const paise = getCartSubtotalPaise(items, catalog);
  return paise === null ? 0 : paise / 100;
}

/**
 * Computes duo bundle total in integer paise from the centralized INR pricing config.
 */
export function getDuoTotalPaise(bergamotQty: number, figQty: number): number | null {
  return calculateBundleTotalPaise(bergamotQty, figQty);
}

/**
 * Computes duo bundle total in rupees (exact conversion from integer paise).
 */
export function getDuoTotal(bergamotQty: number, figQty: number): number {
  const paise = getDuoTotalPaise(bergamotQty, figQty);
  return paise === null ? 0 : paise / 100;
}

export function serializeCart(items: CartItem[]): string {
  const payload: PersistedCartPayload = {
    version: 3,
    currency: HAPPIME_PRICING_CONFIG.currency,
    items,
  };
  return JSON.stringify(payload);
}

function sanitizeCartEntries(
  rawEntries: unknown[],
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): CartItem[] {
  const merged: CartItem[] = [];
  for (const entry of rawEntries) {
    if (
      entry &&
      typeof entry === 'object' &&
      'flavourId' in entry &&
      'quantity' in entry &&
      (entry.flavourId === 'bergamot' || entry.flavourId === 'fig') &&
      typeof entry.quantity === 'number' &&
      Number.isFinite(entry.quantity) &&
      entry.quantity > 0
    ) {
      const rawVariantId =
        'variantId' in entry && isProductVariantId(entry.variantId)
          ? entry.variantId
          : 'packSize' in entry &&
              (entry.packSize === 10 ||
                entry.packSize === 15 ||
                entry.packSize === 28)
            ? getVariantId(entry.flavourId, entry.packSize)
            : getDefaultVariantIdForFlavour(entry.flavourId);

      const next = addVariantToCart(
        merged,
        rawVariantId,
        Math.floor(entry.quantity),
        catalog,
      );
      merged.length = 0;
      merged.push(...next);
    }
  }
  return merged;
}

export function deserializeCart(
  raw: string | null,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return sanitizeCartEntries(parsed, catalog);
    }
    if (
      parsed &&
      typeof parsed === 'object' &&
      'items' in parsed &&
      Array.isArray((parsed as { items: unknown }).items)
    ) {
      return sanitizeCartEntries((parsed as { items: unknown[] }).items, catalog);
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Loads the persisted cart from storage, safely migrating any legacy
 * pre-HappiMe or v2 selection record so product choices survive while stale USD
 * amounts are never interpreted as INR and unconfigured variants are never injected.
 */
export function loadPersistedCart(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): CartItem[] {
  try {
    const currentRaw = storage.getItem(CART_STORAGE_KEY);
    if (currentRaw !== null) {
      return deserializeCart(currentRaw, catalog);
    }
    const legacyRaw = storage.getItem(LEGACY_CART_STORAGE_KEY);
    if (legacyRaw !== null) {
      const migrated = deserializeCart(legacyRaw, catalog);
      storage.setItem(CART_STORAGE_KEY, serializeCart(migrated));
      storage.removeItem(LEGACY_CART_STORAGE_KEY);
      return migrated;
    }
    return [];
  } catch {
    return [];
  }
}

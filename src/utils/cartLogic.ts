import { type FlavourId } from '../data/products';
import {
  calculateBundleTotalPaise,
  calculateLineTotalPaise,
  HAPPIME_PRICING_CONFIG,
} from './pricing';

export interface CartItem {
  flavourId: FlavourId;
  quantity: number;
}

export const MAX_ITEM_QUANTITY = 24;
export const CART_STORAGE_KEY = 'happime_cart_v1';
export const LEGACY_CART_STORAGE_KEY = 'solere_cart_v1';

interface PersistedCartPayload {
  version: 2;
  currency: 'INR';
  items: CartItem[];
}

export function addToCart(items: CartItem[], flavourId: FlavourId, amount = 1): CartItem[] {
  const safeAmount = Math.max(0, Math.floor(amount));
  if (safeAmount === 0) return items;

  const existing = items.find((item) => item.flavourId === flavourId);
  if (existing) {
    return items.map((item) =>
      item.flavourId === flavourId
        ? { ...item, quantity: Math.min(MAX_ITEM_QUANTITY, item.quantity + safeAmount) }
        : item,
    );
  }
  return [
    ...items,
    { flavourId, quantity: Math.min(MAX_ITEM_QUANTITY, safeAmount) },
  ];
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
  flavourId: FlavourId,
  quantity: number,
): CartItem[] {
  const safeQty = Math.floor(quantity);
  if (safeQty <= 0) {
    return items.filter((item) => item.flavourId !== flavourId);
  }
  const clamped = Math.min(MAX_ITEM_QUANTITY, safeQty);
  const exists = items.some((item) => item.flavourId === flavourId);
  if (!exists) {
    return [...items, { flavourId, quantity: clamped }];
  }
  return items.map((item) =>
    item.flavourId === flavourId ? { ...item, quantity: clamped } : item,
  );
}

export function removeFromCart(items: CartItem[], flavourId: FlavourId): CartItem[] {
  return items.filter((item) => item.flavourId !== flavourId);
}

export type BuyNowIntent =
  | { kind: 'single'; flavourId: FlavourId; quantity: number }
  | { kind: 'bundle'; calmQty: number; periodQty: number };

export interface BuyNowPreparationResult {
  valid: boolean;
  items: CartItem[];
  totalPaise: number | null;
}

/**
 * Prepares the shopping bag for an immediate Buy Now checkout review.
 * - Validates selected quantities (>= 1 pack total).
 * - Ensures the intended product(s) are included at least at the requested quantity
 *   without duplicating unintentionally if already present at the same quantity.
 * - Strictly preserves any unrelated items already in the user's cart.
 */
export function prepareBuyNowCart(
  items: CartItem[],
  intent: BuyNowIntent,
): BuyNowPreparationResult {
  const ensureAtLeast = (
    list: CartItem[],
    flavourId: FlavourId,
    requestedQty: number,
  ): CartItem[] => {
    const safeQty = Math.min(MAX_ITEM_QUANTITY, Math.max(0, Math.floor(requestedQty)));
    if (safeQty <= 0) return list;
    const existing = list.find((entry) => entry.flavourId === flavourId);
    if (!existing) {
      return [...list, { flavourId, quantity: safeQty }];
    }
    const targetQty = Math.max(existing.quantity, safeQty);
    return list.map((entry) =>
      entry.flavourId === flavourId ? { ...entry, quantity: targetQty } : entry,
    );
  };

  if (intent.kind === 'single') {
    const safeQty = Math.floor(intent.quantity);
    if (!Number.isFinite(safeQty) || safeQty < 1) {
      return { valid: false, items, totalPaise: getCartSubtotalPaise(items) };
    }
    const nextItems = ensureAtLeast(items, intent.flavourId, safeQty);
    return {
      valid: true,
      items: nextItems,
      totalPaise: getCartSubtotalPaise(nextItems),
    };
  }

  const safeCalm = Math.max(0, Math.floor(intent.calmQty));
  const safePeriod = Math.max(0, Math.floor(intent.periodQty));
  if (safeCalm + safePeriod < 1) {
    return { valid: false, items, totalPaise: getCartSubtotalPaise(items) };
  }

  let nextItems = items;
  if (safeCalm > 0) {
    nextItems = ensureAtLeast(nextItems, 'bergamot', safeCalm);
  }
  if (safePeriod > 0) {
    nextItems = ensureAtLeast(nextItems, 'fig', safePeriod);
  }

  return {
    valid: true,
    items: nextItems,
    totalPaise: getCartSubtotalPaise(nextItems),
  };
}

export function getCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

/**
 * Computes cart subtotal in integer paise from the centralized INR pricing config.
 * Returns null if any item in the cart has no configured price.
 */
export function getCartSubtotalPaise(items: CartItem[]): number | null {
  let total = 0;
  for (const item of items) {
    const linePaise = calculateLineTotalPaise(item.flavourId, item.quantity);
    if (linePaise === null) return null;
    total += linePaise;
  }
  return total;
}

/**
 * Computes cart subtotal in rupees (exact conversion from integer paise).
 */
export function getCartSubtotal(items: CartItem[]): number {
  const paise = getCartSubtotalPaise(items);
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
    version: 2,
    currency: HAPPIME_PRICING_CONFIG.currency,
    items,
  };
  return JSON.stringify(payload);
}

function sanitizeCartEntries(rawEntries: unknown[]): CartItem[] {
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
      // Strip any stale monetary fields (e.g. legacy USD price/currency) and retain only valid product selection
      const next = addToCart(merged, entry.flavourId, Math.floor(entry.quantity));
      merged.length = 0;
      merged.push(...next);
    }
  }
  return merged;
}

export function deserializeCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return sanitizeCartEntries(parsed);
    }
    if (
      parsed &&
      typeof parsed === 'object' &&
      'items' in parsed &&
      Array.isArray((parsed as { items: unknown }).items)
    ) {
      return sanitizeCartEntries((parsed as { items: unknown[] }).items);
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Loads the persisted cart from storage, safely migrating any legacy
 * pre-HappiMe selection record so product choices survive while stale USD
 * amounts are never interpreted as INR.
 */
export function loadPersistedCart(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): CartItem[] {
  try {
    const currentRaw = storage.getItem(CART_STORAGE_KEY);
    if (currentRaw !== null) {
      return deserializeCart(currentRaw);
    }
    const legacyRaw = storage.getItem(LEGACY_CART_STORAGE_KEY);
    if (legacyRaw !== null) {
      const migrated = deserializeCart(legacyRaw);
      storage.setItem(CART_STORAGE_KEY, serializeCart(migrated));
      storage.removeItem(LEGACY_CART_STORAGE_KEY);
      return migrated;
    }
    return [];
  } catch {
    return [];
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addToCart,
  addDuoSelectionToCart,
  updateCartQuantity,
  removeFromCart,
  prepareBuyNowCart,
  getCartCount,
  getCartSubtotal,
  getCartSubtotalPaise,
  getDuoTotal,
  getDuoTotalPaise,
  serializeCart,
  deserializeCart,
  loadPersistedCart,
  CART_STORAGE_KEY,
  LEGACY_CART_STORAGE_KEY,
  MAX_ITEM_QUANTITY,
} from './cartLogic';
import { getUnitPricePaise } from './pricing';

const CALM_PAISE = getUnitPricePaise('bergamot') ?? 0;
const PERIOD_PAISE = getUnitPricePaise('fig') ?? 0;

test('adds items and merges duplicate product additions with exact INR paise totals', () => {
  let cart = addToCart([], 'bergamot', 1);
  assert.equal(getCartCount(cart), 1);
  assert.equal(getCartSubtotalPaise(cart), CALM_PAISE);
  assert.equal(getCartSubtotal(cart), CALM_PAISE / 100);

  cart = addToCart(cart, 'bergamot', 2);
  assert.equal(cart.length, 1);
  assert.equal(getCartCount(cart), 3);
  assert.equal(getCartSubtotalPaise(cart), CALM_PAISE * 3);

  cart = addToCart(cart, 'fig', 1);
  assert.equal(cart.length, 2);
  assert.equal(getCartCount(cart), 4);
  assert.equal(getCartSubtotalPaise(cart), CALM_PAISE * 3 + PERIOD_PAISE);
});

test('clamps quantity to max limit and removes on zero or negative', () => {
  let cart = addToCart([], 'fig', 99);
  assert.equal(cart[0].quantity, MAX_ITEM_QUANTITY);

  cart = updateCartQuantity(cart, 'fig', 3);
  assert.equal(cart[0].quantity, 3);
  assert.equal(getCartSubtotalPaise(cart), PERIOD_PAISE * 3);

  cart = updateCartQuantity(cart, 'fig', 0);
  assert.equal(cart.length, 0);
  assert.equal(getCartSubtotalPaise(cart), 0);
});

test('removes specific product without affecting the other', () => {
  let cart = addDuoSelectionToCart([], 2, 1);
  assert.equal(getCartCount(cart), 3);
  assert.equal(getCartSubtotalPaise(cart), 2 * CALM_PAISE + PERIOD_PAISE);

  cart = removeFromCart(cart, 'bergamot');
  assert.equal(cart.length, 1);
  assert.equal(cart[0].flavourId, 'fig');
  assert.equal(getCartSubtotalPaise(cart), PERIOD_PAISE);
});

test('calculates duo bundle total with exact INR unit prices (no fabricated discounts)', () => {
  assert.equal(getDuoTotalPaise(1, 1), CALM_PAISE + PERIOD_PAISE);
  assert.equal(getDuoTotal(1, 1), (CALM_PAISE + PERIOD_PAISE) / 100);
  assert.equal(getDuoTotalPaise(2, 2), 2 * (CALM_PAISE + PERIOD_PAISE));
  assert.equal(getDuoTotalPaise(0, 0), 0);
  assert.equal(getDuoTotalPaise(-3, 1), PERIOD_PAISE);
});

test('serializes with INR metadata and safely migrates legacy persisted selections without stale USD prices', () => {
  const original = addDuoSelectionToCart([], 1, 2);
  const raw = serializeCart(original);
  const restored = deserializeCart(raw);
  assert.deepEqual(restored, original);

  // Legacy array payload with stale USD price fields must retain only product selections
  const legacyPayload = JSON.stringify([
    { flavourId: 'bergamot', quantity: 2, price: 42, currency: 'USD' },
    { flavourId: 'bergamot', quantity: 1 },
    { flavourId: 'fig', quantity: -4 },
  ]);
  const migrated = deserializeCart(legacyPayload);
  assert.deepEqual(migrated, [
    { flavourId: 'bergamot', variantId: 'calm-28', packSize: 28, quantity: 3 },
  ]);
  assert.equal(getCartSubtotalPaise(migrated), CALM_PAISE * 3);

  assert.deepEqual(deserializeCart('not-json'), []);
  assert.deepEqual(deserializeCart(JSON.stringify([{ flavourId: 'unknown', quantity: 2 }])), []);

  // Storage migration moves legacy key into happime_cart_v1 and cleans legacy key
  const store = new Map<string, string>([
    [LEGACY_CART_STORAGE_KEY, JSON.stringify([{ flavourId: 'fig', quantity: 2, price: 44 }])],
  ]);
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
  const loaded = loadPersistedCart(mockStorage);
  assert.deepEqual(loaded, [
    { flavourId: 'fig', variantId: 'period-28', packSize: 28, quantity: 2 },
  ]);
  assert.equal(store.has(LEGACY_CART_STORAGE_KEY), false);
  assert.equal(store.has(CART_STORAGE_KEY), true);
});

test('prepareBuyNowCart validates quantities, preserves unrelated items, and avoids unintended duplicates', () => {
  // Invalid single or bundle quantity rejected cleanly
  const invalidSingle = prepareBuyNowCart([], {
    kind: 'single',
    flavourId: 'bergamot',
    quantity: 0,
  });
  assert.equal(invalidSingle.valid, false);
  assert.deepEqual(invalidSingle.items, []);

  const invalidBundle = prepareBuyNowCart([], {
    kind: 'bundle',
    calmQty: 0,
    periodQty: 0,
  });
  assert.equal(invalidBundle.valid, false);

  // Confirmed 10-bite Trial Packs & 15-bite Little Ritual Packs are purchasable with exact INR totals
  const buyCalm10 = prepareBuyNowCart([], {
    kind: 'single',
    flavourId: 'bergamot',
    packSize: 10,
    quantity: 2,
  });
  assert.equal(buyCalm10.valid, true);
  assert.equal(buyCalm10.totalPaise, 90000);

  const buyCalm15 = prepareBuyNowCart([], {
    kind: 'single',
    flavourId: 'bergamot',
    packSize: 15,
    quantity: 2,
  });
  assert.equal(buyCalm15.valid, true);
  assert.equal(buyCalm15.totalPaise, 129800);

  const buyPeriod10 = prepareBuyNowCart([], {
    kind: 'single',
    flavourId: 'fig',
    packSize: 10,
    quantity: 2,
  });
  assert.equal(buyPeriod10.valid, true);
  assert.equal(buyPeriod10.totalPaise, 99800);

  const buyPeriod15 = prepareBuyNowCart([], {
    kind: 'single',
    flavourId: 'fig',
    packSize: 15,
    quantity: 2,
  });
  assert.equal(buyPeriod15.valid, true);
  assert.equal(buyPeriod15.totalPaise, 149800);

  // Journey 1: Empty cart -> Buy Now Calm Bites (28-bite Everyday Pack, qty 1) -> ₹1,199
  const j1 = prepareBuyNowCart([], {
    kind: 'single',
    flavourId: 'bergamot',
    quantity: 1,
  });
  assert.equal(j1.valid, true);
  assert.deepEqual(j1.items, [
    { flavourId: 'bergamot', variantId: 'calm-28', packSize: 28, quantity: 1 },
  ]);
  assert.equal(j1.totalPaise, CALM_PAISE);

  // Repeating Buy Now on same product (qty 1) does not unintentionally duplicate
  const repeat = prepareBuyNowCart(j1.items, {
    kind: 'single',
    flavourId: 'bergamot',
    quantity: 1,
  });
  assert.deepEqual(repeat.items, [
    { flavourId: 'bergamot', variantId: 'calm-28', packSize: 28, quantity: 1 },
  ]);

  // Journey 2: Buy Now Period Bites (1) preserves Calm Bites (1) -> ₹2,698
  const j2 = prepareBuyNowCart(j1.items, {
    kind: 'single',
    flavourId: 'fig',
    quantity: 1,
  });
  assert.equal(j2.valid, true);
  assert.deepEqual(j2.items, [
    { flavourId: 'bergamot', variantId: 'calm-28', packSize: 28, quantity: 1 },
    { flavourId: 'fig', variantId: 'period-28', packSize: 28, quantity: 1 },
  ]);
  assert.equal(j2.totalPaise, CALM_PAISE + PERIOD_PAISE);

  // PDP explicit quantity upgrade preserves other product
  const pdpUpgrade = prepareBuyNowCart(j2.items, {
    kind: 'single',
    flavourId: 'bergamot',
    quantity: 2,
  });
  assert.deepEqual(pdpUpgrade.items, [
    { flavourId: 'bergamot', variantId: 'calm-28', packSize: 28, quantity: 2 },
    { flavourId: 'fig', variantId: 'period-28', packSize: 28, quantity: 1 },
  ]);
  assert.equal(pdpUpgrade.totalPaise, CALM_PAISE * 2 + PERIOD_PAISE);

  // Bundle Buy Now preserves existing items & ensures bundle quantities
  const bundleBuy = prepareBuyNowCart(
    [{ flavourId: 'fig', variantId: 'period-28', packSize: 28, quantity: 1 }],
    {
      kind: 'bundle',
      calmQty: 3,
      periodQty: 0,
    },
  );
  assert.equal(bundleBuy.valid, true);
  assert.deepEqual(bundleBuy.items, [
    { flavourId: 'fig', variantId: 'period-28', packSize: 28, quantity: 1 },
    { flavourId: 'bergamot', variantId: 'calm-28', packSize: 28, quantity: 3 },
  ]);
  assert.equal(bundleBuy.totalPaise, PERIOD_PAISE + CALM_PAISE * 3);
});



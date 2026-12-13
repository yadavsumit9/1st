import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISCOVERY_EDITORIAL_PALETTE,
  formatDiscoveryEyebrow,
  getDiscoveryEditorialTone,
  getDiscoverySelectorSlideIndex,
  resolveDiscoveryPurchaseAction,
  validateDiscoveryIngredientsIntegrity,
} from './chocolateDiscoveryEditorial';
import { HAPPIME_CONTENT } from '../data/happimeContent';
import {
  CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS,
  VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS,
} from '../data/clientIngredientHighlights';

test('Design Variation 01 palette preserves warm ivory canvas and official HappiMe colours', () => {
  assert.equal(DISCOVERY_EDITORIAL_PALETTE.canvasIvory, '#FFF7EF');
  assert.equal(DISCOVERY_EDITORIAL_PALETTE.deepTeal, '#0B6477');
  assert.equal(DISCOVERY_EDITORIAL_PALETTE.darkTeal, '#073D49');
  assert.equal(DISCOVERY_EDITORIAL_PALETTE.peachPink, '#F7B5AD');
  assert.equal(DISCOVERY_EDITORIAL_PALETTE.darkRose, '#632E36');
});

test('formatDiscoveryEyebrow dynamically formats PRODUCT 01 for Calm and PRODUCT 02 for Period', () => {
  const en = HAPPIME_CONTENT.en;
  assert.equal(
    formatDiscoveryEyebrow(en.discovery.eyebrowPrefix, en.products.bergamot.editionLabel),
    'THE THOUGHT BEHIND EVERY BITE — Product 01',
  );
  assert.equal(
    formatDiscoveryEyebrow(en.discovery.eyebrowPrefix, en.products.fig.editionLabel),
    'THE THOUGHT BEHIND EVERY BITE — Product 02',
  );
});

test('getDiscoverySelectorSlideIndex maps Calm to 0 and Period to 1 for segmented pill glide', () => {
  assert.equal(getDiscoverySelectorSlideIndex('bergamot'), 0);
  assert.equal(getDiscoverySelectorSlideIndex('fig'), 1);
});

test('getDiscoveryEditorialTone preserves Deep Teal capsule geometry while harmonizing title tones', () => {
  const calmTone = getDiscoveryEditorialTone('bergamot');
  const periodTone = getDiscoveryEditorialTone('fig');
  assert.equal(calmTone.capsuleBg, '#0B6477');
  assert.equal(periodTone.capsuleBg, '#0B6477');
  assert.notEqual(calmTone.productNameColor, periodTone.productNameColor);
});

test('resolveDiscoveryPurchaseAction opens pack selection when no pack was explicitly chosen', () => {
  const addResult = resolveDiscoveryPurchaseAction({
    intent: 'add-to-bag',
    flavourId: 'bergamot',
    hasExplicitPackSelection: false,
    selectedPackSize: 15,
    selectedQuantity: 1,
  });
  assert.deepEqual(addResult, {
    type: 'open-pack-selection',
    flavourId: 'bergamot',
    intent: 'add-to-bag',
  });

  const buyResult = resolveDiscoveryPurchaseAction({
    intent: 'buy-now',
    flavourId: 'fig',
    hasExplicitPackSelection: false,
    selectedPackSize: 28,
    selectedQuantity: 1,
  });
  assert.deepEqual(buyResult, {
    type: 'open-pack-selection',
    flavourId: 'fig',
    intent: 'buy-now',
  });
});

test('resolveDiscoveryPurchaseAction preserves explicit customer-selected variant and verified INR prices', () => {
  const calm15 = resolveDiscoveryPurchaseAction({
    intent: 'add-to-bag',
    flavourId: 'bergamot',
    hasExplicitPackSelection: true,
    selectedPackSize: 15,
    selectedQuantity: 2,
  });
  assert.equal(calm15.type, 'add-to-bag');
  if (calm15.type === 'add-to-bag') {
    assert.equal(calm15.packSize, 15);
    assert.equal(calm15.packName, 'Little Ritual Pack');
    assert.equal(calm15.unitPriceInr, 649);
    assert.equal(calm15.quantity, 2);
  }

  const period28 = resolveDiscoveryPurchaseAction({
    intent: 'buy-now',
    flavourId: 'fig',
    hasExplicitPackSelection: true,
    selectedPackSize: 28,
    selectedQuantity: 1,
  });
  assert.equal(period28.type, 'buy-now');
  if (period28.type === 'buy-now') {
    assert.equal(period28.packSize, 28);
    assert.equal(period28.packName, 'Everyday Pack');
    assert.equal(period28.unitPriceInr, 1499);
  }

  const calm10 = resolveDiscoveryPurchaseAction({
    intent: 'add-to-bag',
    flavourId: 'bergamot',
    hasExplicitPackSelection: true,
    selectedPackSize: 10,
    selectedQuantity: 1,
  });
  assert.equal(calm10.type, 'add-to-bag');
  if (calm10.type === 'add-to-bag') {
    assert.equal(calm10.packName, 'Trial Pack');
    assert.equal(calm10.unitPriceInr, 450);
  }
});

test('validateDiscoveryIngredientsIntegrity verifies exact authoritative Calm & Period ingredient sets', () => {
  assert.deepEqual(
    validateDiscoveryIngredientsIntegrity('bergamot', CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.bergamot),
    { ok: true },
  );
  assert.deepEqual(
    validateDiscoveryIngredientsIntegrity('fig', CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.fig),
    { ok: true },
  );
  assert.deepEqual(
    validateDiscoveryIngredientsIntegrity('bergamot', VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS.bergamot),
    { ok: true },
  );
  assert.deepEqual(
    validateDiscoveryIngredientsIntegrity('fig', VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS.fig),
    { ok: true },
  );

  // Guard against accidental cross-contamination
  assert.equal(
    validateDiscoveryIngredientsIntegrity('bergamot', CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.fig).ok,
    false,
  );
  assert.equal(
    validateDiscoveryIngredientsIntegrity('fig', CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.bergamot).ok,
    false,
  );
});

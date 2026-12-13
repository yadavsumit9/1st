import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildProductVariantCatalog,
  calculateVariantLineTotalPaise,
  calculateVariantTotalBites,
  DEFAULT_PACK_SIZE,
  formatVariantLineTotal,
  formatVariantUnitPrice,
  getBoutiqueSectionCopy,
  getVariantForFlavourAndPack,
  getVariantId,
  getVariantsForFlavour,
  getVariantThumbnailSrc,
  getVariantUnitPricePaise,
  PACK_SIZES,
  parsePackSizeParam,
  PRODUCT_VARIANTS,
  type ProductVariantId,
} from './productVariants';
import {
  addVariantToCart,
  getCartCount,
  getCartSubtotalPaise,
  getCartTotalIndividualBites,
  prepareBuyNowCart,
  removeFromCart,
  updateCartQuantity,
} from './cartLogic';

test('exposes all six distinct variants with final official pack names (Trial Pack, Little Ritual Pack, Everyday Pack) and zero Signature Pack', () => {
  assert.deepEqual(PACK_SIZES, [10, 15, 28]);
  assert.equal(DEFAULT_PACK_SIZE, 28);

  const calmVariants = getVariantsForFlavour('bergamot');
  const periodVariants = getVariantsForFlavour('fig');
  assert.equal(calmVariants.length, 3);
  assert.equal(periodVariants.length, 3);

  assert.equal(PRODUCT_VARIANTS['calm-10'].packSize, 10);
  assert.equal(PRODUCT_VARIANTS['calm-10'].packName, 'Trial Pack');
  assert.equal(
    PRODUCT_VARIANTS['calm-10'].emotionalTagline,
    'A little pause is a beautiful place to begin.',
  );

  assert.equal(PRODUCT_VARIANTS['calm-15'].packSize, 15);
  assert.equal(PRODUCT_VARIANTS['calm-15'].packName, 'Little Ritual Pack');
  assert.equal(
    PRODUCT_VARIANTS['calm-15'].emotionalTagline,
    'Between everything you do, keep a moment for you.',
  );

  assert.equal(PRODUCT_VARIANTS['calm-28'].packSize, 28);
  assert.equal(PRODUCT_VARIANTS['calm-28'].packName, 'Everyday Pack');
  assert.equal(
    PRODUCT_VARIANTS['calm-28'].emotionalTagline,
    'Make yourself part of your everyday story.',
  );

  assert.equal(PRODUCT_VARIANTS['period-10'].packSize, 10);
  assert.equal(PRODUCT_VARIANTS['period-10'].packName, 'Trial Pack');
  assert.equal(
    PRODUCT_VARIANTS['period-10'].emotionalTagline,
    'A little extra love for the days that ask for it.',
  );

  assert.equal(PRODUCT_VARIANTS['period-15'].packSize, 15);
  assert.equal(PRODUCT_VARIANTS['period-15'].packName, 'Little Ritual Pack');
  assert.equal(
    PRODUCT_VARIANTS['period-15'].emotionalTagline,
    'However today feels, be a little kinder to yourself.',
  );

  assert.equal(PRODUCT_VARIANTS['period-28'].packSize, 28);
  assert.equal(PRODUCT_VARIANTS['period-28'].packName, 'Everyday Pack');
  assert.equal(
    PRODUCT_VARIANTS['period-28'].emotionalTagline,
    'Different days. Different feelings. Always worthy of love.',
  );

  // No individual variant may ever carry the removed Signature Pack label
  for (const variant of Object.values(PRODUCT_VARIANTS)) {
    assert.notEqual(variant.packName as string, 'Signature Pack');
    assert.equal(variant.packagingLabel.includes('Signature'), false);
  }
});

test('configures all six individual variants with exact confirmed INR prices and verified status', () => {
  const expected: Record<ProductVariantId, { paise: number; formatted: string; doubleFormatted: string }> = {
    'calm-10': { paise: 45000, formatted: '₹450', doubleFormatted: '₹900' },
    'calm-15': { paise: 64900, formatted: '₹649', doubleFormatted: '₹1,298' },
    'calm-28': { paise: 119900, formatted: '₹1,199', doubleFormatted: '₹2,398' },
    'period-10': { paise: 49900, formatted: '₹499', doubleFormatted: '₹998' },
    'period-15': { paise: 74900, formatted: '₹749', doubleFormatted: '₹1,498' },
    'period-28': { paise: 149900, formatted: '₹1,499', doubleFormatted: '₹2,998' },
  };

  for (const [id, spec] of Object.entries(expected) as [
    ProductVariantId,
    { paise: number; formatted: string; doubleFormatted: string },
  ][]) {
    const v = PRODUCT_VARIANTS[id];
    assert.equal(v.approvedPricePaise, spec.paise);
    assert.equal(v.previewPricePaise, null);
    assert.equal(v.priceStatus, 'verified');
    assert.equal(v.availability, 'available');
    assert.equal(v.purchaseEligible, true);
    assert.equal(v.skuVerified, false, 'Must not fabricate commercial fulfilment SKU');
    assert.equal(v.inventoryMapped, false, 'Must not fabricate inventory mapping');
    assert.equal(getVariantUnitPricePaise(id), spec.paise);
    assert.equal(formatVariantUnitPrice(id, 'en'), spec.formatted);
    assert.equal(calculateVariantLineTotalPaise(id, 2), spec.paise * 2);
    assert.equal(formatVariantLineTotal(id, 2, 'en'), spec.doubleFormatted);
  }

  // Confirmed packaging mapping: 10 = pouch, 15 = jar, 28 = jar (both Calm & Period)
  assert.equal(PRODUCT_VARIANTS['calm-10'].packagingFormat, 'pouch');
  assert.equal(PRODUCT_VARIANTS['period-10'].packagingFormat, 'pouch');
  assert.equal(PRODUCT_VARIANTS['calm-15'].packagingFormat, 'jar');
  assert.equal(PRODUCT_VARIANTS['period-15'].packagingFormat, 'jar');
  assert.equal(PRODUCT_VARIANTS['calm-28'].packagingFormat, 'jar');
  assert.equal(PRODUCT_VARIANTS['period-28'].packagingFormat, 'jar');

  assert.equal(PRODUCT_VARIANTS['calm-10'].packagingVerified, true);
  assert.equal(PRODUCT_VARIANTS['period-10'].packagingVerified, true);
  assert.equal(PRODUCT_VARIANTS['calm-15'].packagingVerified, true);
  assert.equal(PRODUCT_VARIANTS['period-15'].packagingVerified, true);
  assert.equal(PRODUCT_VARIANTS['calm-28'].packagingVerified, true);
  assert.equal(PRODUCT_VARIANTS['period-28'].packagingVerified, false);

  assert.equal(PRODUCT_VARIANTS['calm-15'].packagingLabel, 'Little Ritual Jar · 15 Individual Bites');
  assert.equal(PRODUCT_VARIANTS['period-15'].packagingLabel, 'Little Ritual Jar · 15 Individual Bites');
  assert.equal(PRODUCT_VARIANTS['calm-15'].packagingNote, null);
  assert.equal(PRODUCT_VARIANTS['period-15'].packagingNote, null);

  // Thumbnail resolver returns pouch for 10-bite and jar snapshot for 15-bite & 28-bite
  const mockSnapshots = { bergamot: '/snap/calm.png', fig: '/snap/period.png' };
  assert.equal(
    getVariantThumbnailSrc(PRODUCT_VARIANTS['calm-10'], mockSnapshots),
    PRODUCT_VARIANTS['calm-10'].assets.primaryAsset,
  );
  assert.equal(
    getVariantThumbnailSrc(PRODUCT_VARIANTS['calm-15'], mockSnapshots),
    '/snap/calm.png',
  );
  assert.equal(
    getVariantThumbnailSrc(PRODUCT_VARIANTS['calm-28'], mockSnapshots),
    '/snap/calm.png',
  );
  assert.equal(
    getVariantThumbnailSrc(PRODUCT_VARIANTS['period-10'], mockSnapshots),
    PRODUCT_VARIANTS['period-10'].assets.primaryAsset,
  );
  assert.equal(
    getVariantThumbnailSrc(PRODUCT_VARIANTS['period-15'], mockSnapshots),
    '/snap/period.png',
  );
  assert.equal(
    getVariantThumbnailSrc(PRODUCT_VARIANTS['period-28'], mockSnapshots),
    '/snap/period.png',
  );
});

test('keeps pack quantity cleanly separate from individual chocolate bite counts', () => {
  // 2 packs of 10 Calm Bites = 20 individual bites, priced at 2 * ₹450 = ₹900
  assert.equal(calculateVariantTotalBites('calm-10', 2), 20);
  assert.equal(calculateVariantLineTotalPaise('calm-10', 2), 90000);
  assert.equal(formatVariantLineTotal('calm-10', 2, 'en'), '₹900');

  // 2 packs of 15 Calm Bites = 30 individual bites, priced at 2 * ₹649 = ₹1,298
  assert.equal(calculateVariantTotalBites('calm-15', 2), 30);
  assert.equal(calculateVariantLineTotalPaise('calm-15', 2), 129800);
  assert.equal(formatVariantLineTotal('calm-15', 2, 'en'), '₹1,298');

  // 2 packs of 28 Calm Bites = 56 individual bites, priced at 2 * ₹1,199 = ₹2,398 (NOT 56 * price)
  assert.equal(calculateVariantTotalBites('calm-28', 2), 56);
  assert.equal(calculateVariantLineTotalPaise('calm-28', 2), 239800);
  assert.equal(formatVariantLineTotal('calm-28', 2, 'en'), '₹2,398');

  // 2 packs of 28 Period Bites = 56 individual bites, priced at 2 * ₹1,499 = ₹2,998
  assert.equal(calculateVariantTotalBites('period-28', 2), 56);
  assert.equal(calculateVariantLineTotalPaise('period-28', 2), 299800);
  assert.equal(formatVariantLineTotal('period-28', 2, 'en'), '₹2,998');
});

test('resolves variant IDs, flavour+pack lookup, boutique copy spelling, and URL pack query params', () => {
  assert.equal(getVariantId('bergamot', 10), 'calm-10');
  assert.equal(getVariantId('bergamot', 15), 'calm-15');
  assert.equal(getVariantId('bergamot', 28), 'calm-28');
  assert.equal(getVariantId('fig', 10), 'period-10');
  assert.equal(getVariantId('fig', 15), 'period-15');
  assert.equal(getVariantId('fig', 28), 'period-28');

  assert.equal(getVariantForFlavourAndPack('bergamot', 15).variantId, 'calm-15');
  assert.equal(getVariantForFlavourAndPack('fig', 10).variantId, 'period-10');

  assert.equal(parsePackSizeParam('10'), 10);
  assert.equal(parsePackSizeParam('15'), 15);
  assert.equal(parsePackSizeParam('28'), 28);
  assert.equal(parsePackSizeParam('12'), null);
  assert.equal(parsePackSizeParam(null), null);

  const enCopy = getBoutiqueSectionCopy('en');
  assert.equal(enCopy.eyebrow, 'THE HappiMe COLLECTION');
  assert.equal(enCopy.worlds.bergamot.productName, 'Happy Calm Bites');
  assert.equal(enCopy.worlds.fig.productName, 'Happy Period Bites');
});

test('keeps distinct pack sizes of the same product as separate cart lines that never merge', () => {
  const catalog = buildProductVariantCatalog();

  let cart = addVariantToCart([], 'calm-10', 2, catalog);
  cart = addVariantToCart(cart, 'calm-28', 1, catalog);
  cart = addVariantToCart(cart, 'period-15', 2, catalog);

  assert.equal(cart.length, 3);
  assert.equal(cart[0].variantId, 'calm-10');
  assert.equal(cart[0].quantity, 2);
  assert.equal(cart[1].variantId, 'calm-28');
  assert.equal(cart[1].quantity, 1);
  assert.equal(cart[2].variantId, 'period-15');
  assert.equal(cart[2].quantity, 2);

  assert.equal(getCartCount(cart), 5);
  assert.equal(getCartTotalIndividualBites(cart, catalog), 2 * 10 + 1 * 28 + 2 * 15);
  assert.equal(getCartSubtotalPaise(cart, catalog), 2 * 45000 + 119900 + 2 * 74900);

  // Updating calm-10 does not affect calm-28
  cart = updateCartQuantity(cart, 'calm-10', 3, catalog);
  assert.equal(cart.find((i) => i.variantId === 'calm-10')?.quantity, 3);
  assert.equal(cart.find((i) => i.variantId === 'calm-28')?.quantity, 1);

  // Removing calm-10 preserves calm-28 and period-15
  cart = removeFromCart(cart, 'calm-10');
  assert.equal(cart.length, 2);
  assert.equal(cart.find((i) => i.variantId === 'calm-28')?.quantity, 1);

  // Buy Now on calm-15 adds calm-15 without merging into calm-28
  const buyRes = prepareBuyNowCart(
    cart,
    { kind: 'single', flavourId: 'bergamot', packSize: 15, quantity: 2 },
    catalog,
  );
  assert.equal(buyRes.valid, true);
  assert.equal(buyRes.items.length, 3);
  assert.equal(buyRes.items.find((i) => i.variantId === 'calm-15')?.quantity, 2);
  assert.equal(buyRes.items.find((i) => i.variantId === 'calm-28')?.quantity, 1);
  assert.equal(
    buyRes.totalPaise,
    119900 + 2 * 74900 + 2 * 64900,
  );
});

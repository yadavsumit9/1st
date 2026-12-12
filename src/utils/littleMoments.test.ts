import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LITTLE_MOMENTS_COMBINATIONS,
  LITTLE_MOMENTS_MASTHEAD,
  addLittleMomentToCart,
  buildLittleMomentCatalog,
  computeLittleMomentOrderSummary,
  getLittleMomentById,
  summarizeLittleMomentCart,
  updateLittleMomentCartUnits,
} from './littleMoments';
import { BRAND_NAME } from './brandName';

test('masthead contains exact required emotional copy and official HappiMe spelling', () => {
  assert.equal(
    LITTLE_MOMENTS_MASTHEAD.eyebrow,
    `THE ${BRAND_NAME} COLLECTION OF LITTLE MOMENTS`,
  );
  assert.equal(LITTLE_MOMENTS_MASTHEAD.headlineLine1, 'Whatever today feels like,');
  assert.equal(LITTLE_MOMENTS_MASTHEAD.headlineLine2, 'make a little room for you.');
  assert.equal(
    LITTLE_MOMENTS_MASTHEAD.supportingDescription,
    "Life doesn't feel the same every day. And that's okay. Four thoughtfully paired chocolate combinations, celebrating every little version of you.",
  );
  assert.equal(
    LITTLE_MOMENTS_MASTHEAD.signatureLine,
    'Different days. Different feelings. Still beautifully you.',
  );
});

test('catalog defines exactly four combinations with exact names, labels, taglines, and mathematically derived individual bite counts', () => {
  assert.equal(LITTLE_MOMENTS_COMBINATIONS.length, 4);

  const [c1, c2, c3, c4] = LITTLE_MOMENTS_COMBINATIONS;

  // 01 — A Moment for Me.
  assert.equal(c1.editorialNumber, '01');
  assert.equal(c1.collectionLabel, 'A MOMENT OF YOUR OWN');
  assert.equal(c1.name, 'A Moment for Me.');
  assert.equal(
    c1.tagline,
    'In a day full of things to do, let one little thing be just for you.',
  );
  assert.equal(
    c1.supportingCopy,
    "A little space in your everyday story. A moment that's entirely yours.",
  );
  assert.equal(c1.calmBites, 10);
  assert.equal(c1.periodBites, 10);
  assert.equal(c1.totalBites, 20);
  assert.equal(c1.calmProportion, 0.5);
  assert.equal(c1.periodProportion, 0.5);
  assert.equal(c1.isLargestCollection, false);
  assert.equal(c1.isSignatureCenterpiece, false);

  // 02 — In the Middle of It All.
  assert.equal(c2.editorialNumber, '02');
  assert.equal(c2.collectionLabel, 'A LITTLE KINDNESS TO YOURSELF');
  assert.equal(c2.name, 'In the Middle of It All.');
  assert.equal(
    c2.tagline,
    "For all the moments you spend showing up for others, here's a little something just for you.",
  );
  assert.equal(
    c2.supportingCopy,
    'Between everything life brings, remember that your little moments matter too.',
  );
  assert.equal(c2.calmBites, 15);
  assert.equal(c2.periodBites, 15);
  assert.equal(c2.totalBites, 30);
  assert.equal(c2.calmProportion, 0.5);
  assert.equal(c2.periodProportion, 0.5);
  assert.equal(c2.isLargestCollection, false);
  assert.equal(c2.isSignatureCenterpiece, false);

  // 03 — A Month of Me.
  assert.equal(c3.editorialNumber, '03');
  assert.equal(c3.collectionLabel, 'THE MONTHLY COLLECTION');
  assert.equal(c3.name, 'A Month of Me.');
  assert.equal(
    c3.tagline,
    'Because you deserve to be part of your own priorities, not just when everything else is done.',
  );
  assert.equal(
    c3.supportingCopy,
    'A collection for the ordinary days, the extraordinary days and all the little moments that make a month yours.',
  );
  assert.equal(c3.calmBites, 28);
  assert.equal(c3.periodBites, 28);
  assert.equal(c3.totalBites, 56);
  assert.equal(c3.calmProportion, 0.5);
  assert.equal(c3.periodProportion, 0.5);
  assert.equal(c3.isLargestCollection, true);
  assert.equal(c3.isSignatureCenterpiece, false);

  // 04 — All of Me. (1 Calm Jar = 28 bites + 2 Period Pouches × 10 = 20 bites => 48 Bites)
  assert.equal(c4.editorialNumber, '04');
  assert.equal(c4.collectionLabel, 'THE SIGNATURE COLLECTION');
  assert.equal(c4.name, 'All of Me.');
  assert.equal(
    c4.tagline,
    "For the days you feel like yourself, the days you don't, and every beautiful version of you in between.",
  );
  assert.equal(
    c4.supportingCopy,
    'Some days are effortless. Some ask a little more of you. Every version of you deserves the same little kindness.',
  );
  assert.equal(c4.secondarySignatureLine, 'Different feelings. One beautiful you.');
  assert.equal(c4.calmBites, 28);
  assert.equal(c4.periodBites, 20);
  assert.equal(c4.totalBites, 48);
  assert.equal(c4.sku, 'HM-LM-ALLOFME-48');
  assert.equal(c4.packSummary, '1 Calm Jar • 2 Period Packs');
  assert.deepEqual(c4.packConfiguration, {
    calm: { unitType: 'jar', unitCount: 1, bitesPerUnit: 28, totalBites: 28 },
    period: { unitType: 'pouch', unitCount: 2, bitesPerUnit: 10, totalBites: 20 },
  });
  assert.ok(Math.abs(c4.calmProportion - 28 / 48) < 1e-6);
  assert.ok(Math.abs(c4.periodProportion - 20 / 48) < 1e-6);
  assert.equal(Number((c4.calmProportion * 100).toFixed(1)), 58.3);
  assert.equal(Number((c4.periodProportion * 100).toFixed(1)), 41.7);
  assert.equal(c4.isLargestCollection, false);
  assert.equal(c4.isSignatureCenterpiece, true);
});

test('pricing stays honestly pending with zero invented prices and blocks unsupported cart adds', () => {
  for (const combo of LITTLE_MOMENTS_COMBINATIONS) {
    assert.equal(combo.approvedPricePaise, null);
    assert.equal(combo.pricingStatus, 'pending');
    assert.equal(combo.packagingStatus, 'illustrative-preview');
    assert.equal(combo.isPurchasable, false);
    assert.equal(combo.priceDisplay, 'Price Pending');

    const res = addLittleMomentToCart([], combo.id, 1);
    assert.equal(res.added, false);
    assert.equal(res.reason, 'pricing-pending');
    assert.equal(res.items.length, 0);
  }
});

test('unit multiplication scales individual bite counts and verified combination prices accurately without jar-price multiplication', () => {
  const oneAllOfMe = computeLittleMomentOrderSummary('all-of-me', 1);
  assert.equal(oneAllOfMe.totalCalmBites, 28);
  assert.equal(oneAllOfMe.totalPeriodBites, 20);
  assert.equal(oneAllOfMe.totalBites, 48);
  assert.equal(oneAllOfMe.lineTotalPaise, null);
  assert.equal(oneAllOfMe.isPurchasable, false);

  const twoAllOfMe = computeLittleMomentOrderSummary('all-of-me', 2);
  assert.equal(twoAllOfMe.totalCalmBites, 56);
  assert.equal(twoAllOfMe.totalPeriodBites, 40);
  assert.equal(twoAllOfMe.totalBites, 96);

  // Simulate future verified combination pricing to verify full cart & checkout math readiness
  const verifiedCatalog = buildLittleMomentCatalog(
    LITTLE_MOMENTS_COMBINATIONS.map((c) => ({
      ...c,
      approvedPricePaise: c.id === 'all-of-me' ? 89900 : 59900,
      pricingStatus: 'verified' as const,
      packagingStatus: 'verified' as const,
    })),
  );

  const verifiedAllOfMe = getLittleMomentById('all-of-me', verifiedCatalog);
  assert.equal(verifiedAllOfMe.isPurchasable, true);
  assert.equal(verifiedAllOfMe.priceDisplay, '₹899');

  const added1 = addLittleMomentToCart([], 'all-of-me', 1, verifiedCatalog);
  assert.equal(added1.added, true);
  const added2 = addLittleMomentToCart(added1.items, 'all-of-me', 1, verifiedCatalog);
  assert.equal(added2.added, true);
  assert.equal(added2.items[0].units, 2);

  const summary = summarizeLittleMomentCart(added2.items, verifiedCatalog);
  assert.equal(summary.totalCombinationUnits, 2);
  assert.equal(summary.totalCalmBites, 56);
  assert.equal(summary.totalPeriodBites, 40);
  assert.equal(summary.totalBites, 96);
  assert.equal(summary.subtotalPaise, 179800);
  assert.equal(summary.subtotalDisplay, '₹1,798');

  const removed = updateLittleMomentCartUnits(added2.items, 'all-of-me', 0);
  assert.equal(removed.length, 0);
});

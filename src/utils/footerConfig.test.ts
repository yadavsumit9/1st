import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAPPIME_VERIFIED_BUSINESS,
  computeWordmarkFontSizePx,
  getSignatureFooterCopy,
} from './footerConfig';

test('verified business record includes factual label contact details and zero fabricated email or social URLs', () => {
  assert.equal(HAPPIME_VERIFIED_BUSINESS.brandName, 'HappiMe');
  assert.equal(HAPPIME_VERIFIED_BUSINESS.phoneHref, 'tel:+918055411114');
  assert.ok(HAPPIME_VERIFIED_BUSINESS.addressLine.includes('Jalgaon - 425 001'));
  assert.equal(HAPPIME_VERIFIED_BUSINESS.email, null);
  assert.equal(HAPPIME_VERIFIED_BUSINESS.socialProfiles.length, 0);
});

test('EN and HI footer copy define complete 4-zone editorial text and valid destinations', () => {
  const en = getSignatureFooterCopy('en');
  const hi = getSignatureFooterCopy('hi');

  assert.equal(en.headlineLine1, 'Before you go,');
  assert.equal(en.headlineLine2, 'keep a little happiness close.');
  assert.equal(en.brandSignature, 'Small Bites. Lasting Happiness.');
  assert.equal(en.exploreLinks.length, 5);
  assert.equal(en.shopLinks.length, 4);
  assert.ok(en.exploreLinks.every((link) => link.href.startsWith('#')));

  assert.equal(hi.exploreLinks.length, 5);
  assert.equal(hi.shopLinks.length, 4);
  assert.ok(hi.headlineLine1.length > 0 && hi.headlineLine2.length > 0);
});

test('optical wordmark font size scales proportionally across mobile to ultra-wide containers without overflow', () => {
  const mobile320 = computeWordmarkFontSizePx(288);
  const tablet768 = computeWordmarkFontSizePx(704);
  const desktop1440 = computeWordmarkFontSizePx(1200);
  const ultrawide2560 = computeWordmarkFontSizePx(1420);

  assert.ok(mobile320 >= 56 && mobile320 <= 66);
  assert.ok(tablet768 > mobile320);
  assert.ok(desktop1440 > tablet768);
  assert.ok(ultrawide2560 >= desktop1440);
  // 4.45em Bricolage Grotesque 800 advance width must remain strictly <= container width
  assert.ok(mobile320 * 4.45 <= 288);
  assert.ok(desktop1440 * 4.45 <= 1200);
});

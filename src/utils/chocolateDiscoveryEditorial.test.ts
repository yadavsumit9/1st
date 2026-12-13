import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDiscoveryEyebrow,
  getDiscoverySectionPalette,
  validateDiscoveryIngredientsIntegrity,
} from './chocolateDiscoveryEditorial';
import { HAPPIME_CONTENT } from '../data/happimeContent';
import {
  CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS,
  VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS,
} from '../data/clientIngredientHighlights';

test('Restored Chocolate Discovery uses original Deep Teal #0B6477 for Calm Bites with white headings & light teal accents', () => {
  const calm = getDiscoverySectionPalette('bergamot');
  assert.equal(calm.background, '#0B6477');
  assert.equal(calm.ink, '#FFFFFF');
  assert.equal(calm.pointHeading, '#FFFFFF');
  assert.equal(calm.pointAccent, '#65C4CF');
  assert.equal(calm.pointNumber, '#A4E5EC');
  assert.equal(calm.activeBtnBg, '#FFFFFF');
  assert.equal(calm.activeBtnFg, '#073D49');
});

test('Restored Chocolate Discovery uses original Peach Pink #F7B5AD for Period Bites with Dark Rose headings & accents', () => {
  const period = getDiscoverySectionPalette('fig');
  assert.equal(period.background, '#F7B5AD');
  assert.equal(period.ink, '#482128');
  assert.equal(period.pointHeading, '#482128');
  assert.equal(period.pointAccent, '#632E36');
  assert.equal(period.pointNumber, '#482128');
  assert.equal(period.activeBtnBg, '#632E36');
  assert.equal(period.activeBtnFg, '#FFFFFF');
});

test('formatDiscoveryEyebrow formats original product eyebrow cleanly for Calm and Period', () => {
  const en = HAPPIME_CONTENT.en;
  assert.equal(
    formatDiscoveryEyebrow(en.discovery.eyebrowPrefix, en.products.bergamot.editionLabel),
    'THE THOUGHT BEHIND EVERY BITE · Product 01',
  );
  assert.equal(
    formatDiscoveryEyebrow(en.discovery.eyebrowPrefix, en.products.fig.editionLabel),
    'THE THOUGHT BEHIND EVERY BITE · Product 02',
  );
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

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCT_SLUG_BY_FLAVOUR,
  getFlavourIdFromProductSlug,
  getProductExperienceContent,
  getProductInformationUiCopy,
  parseLegacyProductRedirect,
} from './productExperienceData';
import { calculateLineTotalPaise, formatUnitPrice } from './pricing';

test('product slug mapping resolves calm-bites and period-bites independently', () => {
  assert.equal(PRODUCT_SLUG_BY_FLAVOUR.bergamot, 'calm-bites');
  assert.equal(PRODUCT_SLUG_BY_FLAVOUR.fig, 'period-bites');
  assert.equal(getFlavourIdFromProductSlug('calm-bites'), 'bergamot');
  assert.equal(getFlavourIdFromProductSlug('period-bites'), 'fig');
  assert.equal(getFlavourIdFromProductSlug('unknown'), null);
});

test('legacy Product Details URLs redirect cleanly to the matching product and optional pack size', () => {
  assert.deepEqual(parseLegacyProductRedirect('?product=calm-bites', '/'), {
    flavourId: 'bergamot',
    packSize: null,
  });
  assert.deepEqual(
    parseLegacyProductRedirect('?product=period-bites&pack=15', '/'),
    {
      flavourId: 'fig',
      packSize: 15,
    },
  );
  assert.deepEqual(parseLegacyProductRedirect('', '/products/calm-bites'), {
    flavourId: 'bergamot',
    packSize: null,
  });
  assert.deepEqual(
    parseLegacyProductRedirect('?pack=10', '/products/period-bites/'),
    {
      flavourId: 'fig',
      packSize: 10,
    },
  );
  assert.equal(parseLegacyProductRedirect('', '/'), null);
  assert.equal(parseLegacyProductRedirect('?product=unknown', '/'), null);
});

test('Calm Bites and Period Bites preserve strictly separate 4-ingredient formulations and verified FSSAI details', () => {
  const calm = getProductExperienceContent('bergamot');
  const period = getProductExperienceContent('fig');

  assert.equal(calm.ingredients.length, 4);
  assert.equal(period.ingredients.length, 4);

  assert.ok(calm.ingredients.some((i) => i.title === 'Blended Calcium'));
  assert.ok(!calm.ingredients.some((i) => /iron/i.test(i.title)));
  assert.ok(period.ingredients.some((i) => i.title === 'Blended Iron'));
  assert.ok(!period.ingredients.some((i) => /calcium/i.test(i.title)));

  assert.ok(period.packSpecs.some((s) => s.value === '21526031003344'));
  assert.ok(calm.faqs.length >= 4);
  assert.ok(period.faqs.length >= 4);
});

test('nutrition declarations contain zero fabricated numeric values and reflect distinct minerals', () => {
  const calm = getProductExperienceContent('bergamot');
  const period = getProductExperienceContent('fig');

  for (const row of [...calm.nutritionRows, ...period.nutritionRows]) {
    if (row.id !== 'serving') {
      assert.equal(
        /\d+\s*(kcal|mg|mcg|g\b|%)/i.test(row.per100g),
        false,
        `Unexpected fabricated numeric value in ${row.id}`,
      );
      assert.equal(
        /\d+\s*(kcal|mg|mcg|g\b|%)/i.test(row.perServing),
        false,
        `Unexpected fabricated numeric value in ${row.id}`,
      );
    }
  }

  assert.ok(calm.nutritionRows.some((r) => r.nutrient.includes('Calcium')));
  assert.ok(period.nutritionRows.some((r) => r.nutrient.includes('Iron')));
});

test('inline Product Information UI copy provides complete EN & HI disclosures for all 4 accordion panels', () => {
  const en = getProductInformationUiCopy('en');
  const hi = getProductInformationUiCopy('hi');

  for (const copy of [en, hi]) {
    assert.ok(copy.accordionTitles['ingredients-allergens'].length > 0);
    assert.ok(copy.accordionTitles.nutrition.length > 0);
    assert.ok(copy.accordionTitles['pack-storage'].length > 0);
    assert.ok(copy.accordionTitles.faqs.length > 0);
  }
});

test('configured INR product pricing calculates quantity totals accurately for both products', () => {
  assert.equal(formatUnitPrice('bergamot'), '₹1,199');
  assert.equal(formatUnitPrice('fig'), '₹1,499');
  assert.equal(calculateLineTotalPaise('bergamot', 2), 239800);
  assert.equal(calculateLineTotalPaise('fig', 2), 299800);
});

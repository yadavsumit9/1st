import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRODUCT_SLUG_BY_FLAVOUR,
  getFlavourIdFromProductSlug,
  getProductDetailNavItems,
  getProductExperienceContent,
  resolveInitialDetailTarget,
} from './productExperienceData';
import { calculateLineTotalPaise, formatUnitPrice } from './pricing';

test('product slug mapping resolves calm-bites and period-bites independently', () => {
  assert.equal(PRODUCT_SLUG_BY_FLAVOUR.bergamot, 'calm-bites');
  assert.equal(PRODUCT_SLUG_BY_FLAVOUR.fig, 'period-bites');
  assert.equal(getFlavourIdFromProductSlug('calm-bites'), 'bergamot');
  assert.equal(getFlavourIdFromProductSlug('period-bites'), 'fig');
  assert.equal(getFlavourIdFromProductSlug('unknown'), null);
});

test('Calm Bites and Period Bites keep strictly separate 4-ingredient formulations, wrappers, and 4-frame galleries', () => {
  const calm = getProductExperienceContent('bergamot');
  const period = getProductExperienceContent('fig');

  assert.equal(calm.gallery.length, 4);
  assert.equal(period.gallery.length, 4);
  assert.equal(calm.ingredients.length, 4);
  assert.equal(period.ingredients.length, 4);

  assert.notEqual(calm.wrapperPaperLabelSrc, period.wrapperPaperLabelSrc);
  assert.equal(calm.wrapperArtworkName, 'Calm Bite');
  assert.equal(period.wrapperArtworkName, 'LOVE YOUR PERIOD DAYS');

  assert.ok(calm.ingredients.some((i) => i.title === 'Blended Calcium'));
  assert.ok(!calm.ingredients.some((i) => /iron/i.test(i.title)));
  assert.ok(period.ingredients.some((i) => i.title === 'Blended Iron'));
  assert.ok(!period.ingredients.some((i) => /calcium/i.test(i.title)));

  assert.ok(period.packSpecs.some((s) => s.value === '21526031003344'));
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

test('simplified internal navigation has 3 items in EN & HI and maps deep links to matching Details accordions', () => {
  const enNav = getProductDetailNavItems('en');
  const hiNav = getProductDetailNavItems('hi');

  assert.equal(enNav.length, 3);
  assert.equal(hiNav.length, 3);
  assert.deepEqual(
    enNav.map((n) => n.id),
    ['overview', 'ingredients', 'details'],
  );

  assert.deepEqual(resolveInitialDetailTarget('pack-storage'), {
    sectionId: 'details',
    accordionId: 'pack-storage',
  });
  assert.deepEqual(resolveInitialDetailTarget('faqs'), {
    sectionId: 'details',
    accordionId: 'faqs',
  });
});

test('configured INR product pricing calculates quantity totals accurately for both products', () => {
  assert.equal(formatUnitPrice('bergamot'), '₹1,199');
  assert.equal(formatUnitPrice('fig'), '₹1,499');
  assert.equal(calculateLineTotalPaise('bergamot', 2), 239800);
  assert.equal(calculateLineTotalPaise('fig', 2), 299800);
});

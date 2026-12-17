import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS,
  getAuthoritativeIngredientHighlights,
} from '../data/clientIngredientHighlights';
import {
  CLIENT_PENDING_INGREDIENT_PHOTOS,
  COCOA_INGREDIENT_PHOTO_ASSETS,
  getIngredientVisualPalette,
  getIngredientVisualSpec,
  validateProductVisualIdentityMapping,
} from './ingredientVisualIdentity';

test('Calm Bites maps exact 4 ingredient visual identities (Cocoa photo, Mg, Ca, Na + K — never Fe)', () => {
  const highlights = getAuthoritativeIngredientHighlights('bergamot');
  const check = validateProductVisualIdentityMapping('bergamot', highlights);
  assert.equal(check.ok, true, check.reason);

  const specs = highlights.map((h) =>
    getIngredientVisualSpec('bergamot', h.marker),
  );
  assert.deepEqual(
    specs.map((s) => s.kind),
    ['cocoa-photo', 'mineral-mg', 'mineral-ca', 'mineral-na-k'],
  );
  assert.deepEqual(
    specs.map((s) => s.chemicalSymbol),
    [null, 'Mg', 'Ca', 'Na + K'],
  );
  assert.equal(specs[0].assetType, 'verified-photography');
  assert.equal(specs[0].requiresClientFormulationPhoto, false);
  assert.ok(specs[0].photoLayers !== null);
  assert.equal(
    specs.some((s) => s.kind === 'mineral-fe'),
    false,
  );
});

test('Period Bites maps exact 4 ingredient visual identities (Cocoa photo, Mg, Na + K, Fe — never Ca)', () => {
  const highlights = getAuthoritativeIngredientHighlights('fig');
  const check = validateProductVisualIdentityMapping('fig', highlights);
  assert.equal(check.ok, true, check.reason);

  const specs = highlights.map((h) => getIngredientVisualSpec('fig', h.marker));
  assert.deepEqual(
    specs.map((s) => s.kind),
    ['cocoa-photo', 'mineral-mg', 'mineral-na-k', 'mineral-fe'],
  );
  assert.deepEqual(
    specs.map((s) => s.chemicalSymbol),
    [null, 'Mg', 'Na + K', 'Fe'],
  );
  assert.equal(specs[0].assetType, 'verified-photography');
  assert.equal(
    specs.some((s) => s.kind === 'mineral-ca'),
    false,
  );
});

test('Calm and Period visual palettes maintain distinct brand color harmony and high contrast', () => {
  const calm = getIngredientVisualPalette('bergamot');
  const period = getIngredientVisualPalette('fig');

  assert.equal(calm.symbolFill, '#FFFFFF');
  assert.equal(calm.accentNode, '#65C4CF');
  assert.equal(period.symbolFill, '#482128');
  assert.equal(period.strokePrimary, '#632E36');
  assert.notEqual(calm.symbolFill, period.symbolFill);
  assert.notEqual(calm.strokePrimary, period.strokePrimary);
});

test('Cocoa transparent WebP photography files exist in public/assets/ingredients/', () => {
  const podPath = path.join(
    process.cwd(),
    'public',
    COCOA_INGREDIENT_PHOTO_ASSETS.podSrc.replace(/^\//, ''),
  );
  const beansPath = path.join(
    process.cwd(),
    'public',
    COCOA_INGREDIENT_PHOTO_ASSETS.beansAndChocolateSrc.replace(/^\//, ''),
  );

  assert.equal(fs.existsSync(podPath), true, `Missing ${podPath}`);
  assert.equal(fs.existsSync(beansPath), true, `Missing ${beansPath}`);
  assert.ok(fs.statSync(podPath).size > 5000);
  assert.ok(fs.statSync(beansPath).size > 5000);
});

test('Verbatim client-review titles and descriptions remain strictly untouched', () => {
  const calm = CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.bergamot;
  const period = CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.fig;

  assert.equal(calm[0].title, 'Dark-chocolate - cocoa');
  assert.equal(calm[1].title, 'Blended Magnesium');
  assert.equal(calm[2].title, 'Blended Calcium');
  assert.equal(calm[3].title, 'Blended Sodium & Potassium');

  assert.equal(period[0].title, 'Dark chocolate');
  assert.equal(period[1].title, 'Blended Magnesium');
  assert.equal(period[2].title, 'Blended Sodium & Potassium');
  assert.equal(period[3].title, 'Blended Iron');

  assert.equal(CLIENT_PENDING_INGREDIENT_PHOTOS.length, 4);
});

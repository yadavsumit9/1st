import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computePhotoBottleEuler,
  computePhotoBottleWorldSize,
  OFFICIAL_BOTTLE_ASSETS,
  OFFICIAL_BOTTLE_DISPLAY_URLS,
} from './officialBottleAssets';
import { HAPPIME_FALLBACK_RENDERS } from '../three/happimeAssetLoader';
import { PRODUCT_FAMILY_ASSETS } from './productFamilyShowcase';
import { PRODUCT_VARIANTS } from './productVariants';
import { FLAVOURS } from '../data/products';
import { getProductExperienceContent } from './productExperienceData';
import { LITTLE_MOMENTS_COMBINATIONS } from './littleMoments';
import { TARGET_JAR_WORLD_HEIGHT } from './jarNormalization';

test('official high-resolution master PNGs and trimmed transparent WebP display assets exist on disk', () => {
  for (const id of ['bergamot', 'fig'] as const) {
    const spec = OFFICIAL_BOTTLE_ASSETS[id];
    const masterPath = path.resolve('public', spec.masterUrl.replace(/^\//, ''));
    const displayPath = path.resolve('public', spec.displayUrl.replace(/^\//, ''));

    assert.equal(fs.existsSync(masterPath), true, `Master PNG missing: ${masterPath}`);
    assert.equal(fs.existsSync(displayPath), true, `Display WebP missing: ${displayPath}`);

    // Confirm raw PNG header dimensions match the supplied master specs (untouched)
    const buf = fs.readFileSync(masterPath);
    assert.equal(buf.toString('ascii', 1, 4), 'PNG');
    assert.equal(buf.readUInt32BE(16), spec.masterWidth);
    assert.equal(buf.readUInt32BE(20), spec.masterHeight);
  }
});

test('computePhotoBottleWorldSize normalizes Calm and Period to identical world height with accurate visible proportions', () => {
  const calm = computePhotoBottleWorldSize('bergamot');
  const period = computePhotoBottleWorldSize('fig');

  assert.equal(calm.height, TARGET_JAR_WORLD_HEIGHT);
  assert.equal(period.height, TARGET_JAR_WORLD_HEIGHT);
  assert.ok(Math.abs(calm.width / calm.height - 827 / 1200) < 1e-6);
  assert.ok(Math.abs(period.width / period.height - 868 / 1200) < 1e-6);
  assert.ok(calm.shadowY < -TARGET_JAR_WORLD_HEIGHT * 0.5);
  assert.ok(period.shadowY < -TARGET_JAR_WORLD_HEIGHT * 0.5);
});

test('computePhotoBottleEuler clamps extreme rotations and respects reducedMotion', () => {
  const extremePrimary = computePhotoBottleEuler({
    rotX: 0.8,
    rotY: 2.5,
    rotZ: 0.6,
    pointerX: 1,
    pointerY: -1,
    isPrimary: true,
    reducedMotion: false,
  });
  assert.ok(Math.abs(extremePrimary.rotY) <= 0.16);
  assert.ok(Math.abs(extremePrimary.rotX) <= 0.065);
  assert.ok(Math.abs(extremePrimary.rotZ) <= 0.16);

  const reducedA = computePhotoBottleEuler({
    rotX: 0.02,
    rotY: -0.14,
    rotZ: -0.02,
    pointerX: 1,
    pointerY: 1,
    isPrimary: true,
    reducedMotion: true,
  });
  const reducedB = computePhotoBottleEuler({
    rotX: 0.02,
    rotY: -0.14,
    rotZ: -0.02,
    pointerX: -1,
    pointerY: -1,
    isPrimary: true,
    reducedMotion: true,
  });
  assert.deepEqual(reducedA, reducedB);
});

test('global product bottle references are synchronized while pouches, wrappers, and 48-bite All of Me remain intact', () => {
  const calmUrl = OFFICIAL_BOTTLE_DISPLAY_URLS.bergamot;
  const periodUrl = OFFICIAL_BOTTLE_DISPLAY_URLS.fig;

  assert.equal(HAPPIME_FALLBACK_RENDERS.bergamot, calmUrl);
  assert.equal(HAPPIME_FALLBACK_RENDERS.fig, periodUrl);
  assert.equal(PRODUCT_FAMILY_ASSETS.bergamot.jarFallback, calmUrl);
  assert.equal(PRODUCT_FAMILY_ASSETS.fig.jarFallback, periodUrl);
  assert.equal(FLAVOURS.bergamot.stillLifeImage, calmUrl);
  assert.equal(FLAVOURS.fig.stillLifeImage, periodUrl);

  // 15-bite Little Ritual Pack & 28-bite Everyday Pack use updated official jar assets
  assert.equal(PRODUCT_VARIANTS['calm-15'].assets.primaryAsset, calmUrl);
  assert.equal(PRODUCT_VARIANTS['period-15'].assets.primaryAsset, periodUrl);
  assert.equal(PRODUCT_VARIANTS['calm-28'].assets.primaryAsset, calmUrl);
  assert.equal(PRODUCT_VARIANTS['period-28'].assets.primaryAsset, periodUrl);

  // 10-bite Trial Pack strictly preserves authentic pouch assets (never replaced by jar)
  assert.equal(PRODUCT_VARIANTS['calm-10'].assets.primaryAsset, PRODUCT_FAMILY_ASSETS.bergamot.pouch);
  assert.equal(PRODUCT_VARIANTS['period-10'].assets.primaryAsset, PRODUCT_FAMILY_ASSETS.fig.pouch);
  assert.notEqual(PRODUCT_FAMILY_ASSETS.bergamot.pouch, calmUrl);
  assert.notEqual(PRODUCT_FAMILY_ASSETS.fig.pouch, periodUrl);

  // Product Details hero gallery frame uses updated official bottles
  assert.equal(getProductExperienceContent('bergamot').gallery[0].imageSrc, calmUrl);
  assert.equal(getProductExperienceContent('fig').gallery[0].imageSrc, periodUrl);

  // Combination "All of Me." remains 28 Calm + 20 Period = 48 Bites (1 Calm bottle + 2 Period pouches)
  const allOfMe = LITTLE_MOMENTS_COMBINATIONS.find((c) => c.id === 'all-of-me');
  assert.ok(allOfMe);
  assert.equal(allOfMe.calmBites, 28);
  assert.equal(allOfMe.periodBites, 20);
  assert.equal(allOfMe.totalBites, 48);
});

test('Calm Bites gallery & family assets are synchronized to Deep Teal with zero legacy royal-blue references', () => {
  const calmExperience = getProductExperienceContent('bergamot');
  const gallerySrcs = calmExperience.gallery.map((g) => g.imageSrc);
  const galleryAlts = calmExperience.gallery.map((g) => g.alt).join(' ');

  assert.equal(
    gallerySrcs.some((s) => /chocolate_calm_campaign|calm_label_dfed3a96/i.test(s)),
    false,
    'Legacy royal-blue Calm campaign or flat label must not appear in gallery',
  );
  assert.equal(/royal blue/i.test(galleryAlts), false);
  assert.ok(gallerySrcs.includes('/assets/product-family/calm-bottle-official.webp'));
  assert.ok(gallerySrcs.includes('/assets/product-family/calm-chocolate-backdrop.webp'));
  assert.ok(gallerySrcs.includes('/assets/product-family/calm-family-packshot.webp'));

  // Confirm every updated Calm family WebP asset exists on disk
  for (const rel of [
    'assets/product-family/calm-bottle-official.webp',
    'assets/product-family/calm-pouch.webp',
    'assets/product-family/calm-bite-front.webp',
    'assets/product-family/calm-bite-alt.webp',
    'assets/product-family/calm-chocolate-backdrop.webp',
    'assets/product-family/calm-family-packshot.webp',
    'assets/chocolate/calm-bite-paper-label.webp',
  ]) {
    assert.equal(fs.existsSync(path.resolve('public', rel)), true, `Missing asset: ${rel}`);
  }

  // Confirm updated official Calm pouch master & high-res transparent cutout are wired centrally
  assert.equal(
    fs.existsSync(
      path.resolve('public', 'assets/aistudio/Generated_Image_December_12__2026_77a9d170_afd2630f.png'),
    ),
    true,
  );
  const calmPouchBytes = fs.statSync(path.resolve('public', 'assets/product-family/calm-pouch.webp')).size;
  assert.ok(calmPouchBytes > 80_000, `Expected high-res updated Calm pouch cutout, got ${calmPouchBytes} bytes`);
  assert.equal(PRODUCT_FAMILY_ASSETS.bergamot.pouch, '/assets/product-family/calm-pouch.webp');
  assert.equal(PRODUCT_VARIANTS['calm-10'].assets.primaryAsset, PRODUCT_FAMILY_ASSETS.bergamot.pouch);
});



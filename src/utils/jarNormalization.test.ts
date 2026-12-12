import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAPPIME_ASSETS_MANIFEST,
  HAPPIME_FALLBACK_RENDERS,
} from '../three/happimeAssetLoader';
import {
  computeJarNormalization,
  resolveJarOpacityState,
  TARGET_JAR_WORLD_HEIGHT,
} from './jarNormalization';

test('HAPPIME_ASSETS_MANIFEST preserves exact binary lengths, dimensions, and SHA-256 hashes', () => {
  assert.equal(HAPPIME_ASSETS_MANIFEST.calm.width, 832);
  assert.equal(HAPPIME_ASSETS_MANIFEST.calm.height, 665);
  assert.equal(HAPPIME_ASSETS_MANIFEST.calm.compressedBytes, 1658938);
  assert.equal(HAPPIME_ASSETS_MANIFEST.calm.originalBytes, 5369444);
  assert.equal(
    HAPPIME_ASSETS_MANIFEST.calm.sha256,
    '7d56764a0d136ab648ccc1fa98516afbb4dfbdd0f71022c3fe1d8873889e9c5e',
  );

  assert.equal(HAPPIME_ASSETS_MANIFEST.period.width, 832);
  assert.equal(HAPPIME_ASSETS_MANIFEST.period.height, 739);
  assert.equal(HAPPIME_ASSETS_MANIFEST.period.compressedBytes, 1843071);
  assert.equal(HAPPIME_ASSETS_MANIFEST.period.originalBytes, 5542416);
  assert.equal(
    HAPPIME_ASSETS_MANIFEST.period.sha256,
    '655e52f66b94cfff54b2433d051e42168c4ae7db1f55a69dd570018f0d279469',
  );

  assert.equal(HAPPIME_ASSETS_MANIFEST.hdr.width, 256);
  assert.equal(HAPPIME_ASSETS_MANIFEST.hdr.height, 143);
  assert.equal(HAPPIME_ASSETS_MANIFEST.hdr.compressedBytes, 109185);
  assert.equal(HAPPIME_ASSETS_MANIFEST.hdr.originalBytes, 659742);
  assert.equal(
    HAPPIME_ASSETS_MANIFEST.hdr.sha256,
    '508449ec79b5c47f6703cd6d86f95e384ff11a3d7aecd4d3b46f4ad484489aca',
  );

  assert.ok(HAPPIME_FALLBACK_RENDERS.bergamot.includes('calm-realistic-render'));
  assert.ok(HAPPIME_FALLBACK_RENDERS.fig.includes('period-realistic-render'));
});

test('computeJarNormalization maintains exact aspect ratio and centers jar at world origin', () => {
  // Actual Calm V2 bounds: 89.4mm diameter × 123mm height, base at y=0
  const calmNorm = computeJarNormalization(
    { x: 0.0894, y: 0.123, z: 0.0894 },
    { x: 0, y: 0.0615, z: 0 },
  );

  assert.ok(
    Math.abs(calmNorm.normalizedSize.y - TARGET_JAR_WORLD_HEIGHT) < 1e-6,
  );
  // Preserves exact original aspect ratio (0.0894 / 0.123)
  const expectedAspect = 0.0894 / 0.123;
  const actualAspect = calmNorm.normalizedSize.x / calmNorm.normalizedSize.y;
  assert.ok(Math.abs(actualAspect - expectedAspect) < 1e-6);
  assert.equal(calmNorm.normalizedSize.x, calmNorm.normalizedSize.z);
  // Geometric center moves to y=0
  assert.ok(Math.abs(calmNorm.offset.y + TARGET_JAR_WORLD_HEIGHT * 0.5) < 1e-6);
  assert.ok(calmNorm.shadowY < -TARGET_JAR_WORLD_HEIGHT * 0.5);
});

test('resolveJarOpacityState keeps imported transmission untouched for active and secondary hero jars', () => {
  const hidden = resolveJarOpacityState(0);
  assert.equal(hidden.visible, false);

  const active = resolveJarOpacityState(1);
  assert.equal(active.visible, true);
  assert.equal(active.preserveImportedTransmission, true);

  const secondaryHero = resolveJarOpacityState(0.94);
  assert.equal(secondaryHero.visible, true);
  assert.equal(secondaryHero.preserveImportedTransmission, true);

  const fadingHandoff = resolveJarOpacityState(0.45);
  assert.equal(fadingHandoff.visible, true);
  assert.equal(fadingHandoff.preserveImportedTransmission, false);
  assert.equal(fadingHandoff.effectiveAlpha, 0.45);
});

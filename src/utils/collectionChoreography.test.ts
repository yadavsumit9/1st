import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCollectionHandoffBlend,
  computeCollectionLandingPlacement,
  getActivePairingPresetId,
  HAPPIME_PAIRING_PRESETS,
  projectCachedRectToAnchor,
} from './collectionChoreography';
import { TARGET_JAR_WORLD_HEIGHT } from './jarNormalization';

test('projectCachedRectToAnchor computes exact viewport NDC purely from cached doc coordinates without DOM reads', () => {
  const projected = projectCachedRectToAnchor({
    rect: { docLeft: 260, docTop: 3920, width: 220, height: 280 },
    scrollX: 0,
    scrollY: 3600,
    viewportWidth: 1440,
    viewportHeight: 900,
  });

  // Center X = 260 + 110 = 370 -> (370/1440)*2 - 1 = -0.4861 (left Calm Bites card)
  assert.ok(projected.x < -0.45 && projected.x > -0.52);
  // Top = 320, Center Y = 460 -> 1 - (460/900)*2 = -0.0222 (centered vertically)
  assert.ok(Math.abs(projected.y) < 0.05);
  assert.equal(projected.visible, true);
  assert.ok(Math.abs(projected.heightRatio - 280 / 900) < 0.001);
});

test('computeCollectionLandingPlacement matches card target box scale cleanly across desktop and mobile', () => {
  const desktopCalm = computeCollectionLandingPlacement({
    slot: {
      x: -0.42,
      y: 0.04,
      heightRatio: 270 / 900,
      bottomEdgeNdc: -0.26,
      visible: true,
    },
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
    viewportWidth: 1440,
    viewportHeight: 900,
    isMobile: false,
  });

  assert.equal(desktopCalm.x, -0.42);
  assert.equal(desktopCalm.y, 0.04);
  assert.ok(desktopCalm.scale >= 0.34 && desktopCalm.scale <= 0.72);

  const desktopPeriod = computeCollectionLandingPlacement({
    slot: {
      x: 0.42,
      y: 0.04,
      heightRatio: 270 / 900,
      bottomEdgeNdc: -0.26,
      visible: true,
    },
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
    viewportWidth: 1440,
    viewportHeight: 900,
    isMobile: false,
  });
  assert.equal(desktopPeriod.x, 0.42);
  assert.equal(desktopPeriod.scale, desktopCalm.scale);

  const mobile = computeCollectionLandingPlacement({
    slot: {
      x: 0,
      y: 0.02,
      heightRatio: 250 / 844,
      bottomEdgeNdc: -0.28,
      visible: true,
    },
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
    viewportWidth: 390,
    viewportHeight: 844,
    isMobile: true,
  });
  assert.equal(mobile.x, 0);
  assert.ok(mobile.scale >= 0.34 && mobile.scale <= 0.62);
});

test('computeCollectionHandoffBlend keeps 3D jar visible during travel, crossfades tightly on landing, and settles with zero duplication', () => {
  const travelling = computeCollectionHandoffBlend(0.45);
  assert.equal(travelling.stageOpacity, 1);
  assert.equal(travelling.cardOpacity, 0);
  assert.equal(travelling.settled, false);

  const midCrossfade = computeCollectionHandoffBlend(0.8);
  assert.ok(midCrossfade.stageOpacity > 0 && midCrossfade.stageOpacity < 1);
  assert.ok(midCrossfade.cardOpacity > 0 && midCrossfade.cardOpacity < 1);
  assert.ok(Math.abs(midCrossfade.stageOpacity + midCrossfade.cardOpacity - 1) < 0.002);

  const landed = computeCollectionHandoffBlend(1);
  assert.equal(landed.stageOpacity, 0);
  assert.equal(landed.cardOpacity, 1);
  assert.equal(landed.cardScale, 1);
  assert.equal(landed.settled, true);

  // Reduced motion switches cleanly without partial transparency ghosting
  const reducedBefore = computeCollectionHandoffBlend(0.3, true);
  assert.equal(reducedBefore.stageOpacity, 1);
  assert.equal(reducedBefore.cardOpacity, 0);

  const reducedAfter = computeCollectionHandoffBlend(0.6, true);
  assert.equal(reducedAfter.stageOpacity, 0);
  assert.equal(reducedAfter.cardOpacity, 1);
  assert.equal(reducedAfter.settled, true);
});

test('HAPPIME_PAIRING_PRESETS map exact quantities and detect custom selections cleanly', () => {
  assert.equal(HAPPIME_PAIRING_PRESETS.length, 3);
  assert.equal(getActivePairingPresetId(1, 1), 'duo');
  assert.equal(getActivePairingPresetId(2, 1), 'calm-focus');
  assert.equal(getActivePairingPresetId(2, 2), 'share');
  assert.equal(getActivePairingPresetId(3, 0), null);
});

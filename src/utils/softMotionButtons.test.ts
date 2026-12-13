import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOFT_MOTION_EASE,
  SOFT_MOTION_RADIUS,
  clampStepperQuantity,
  computeSegmentedPillGeometry,
  getSoftMotionPalette,
  type ButtonSurfaceContext,
} from './softMotionButtons';

test('all five brand surface contexts resolve complete high-contrast rounded button palettes', () => {
  const contexts: ButtonSurfaceContext[] = [
    'calm-surface',
    'period-surface',
    'dark-teal',
    'neutral-calm',
    'neutral-period',
  ];

  for (const ctx of contexts) {
    const p = getSoftMotionPalette(ctx);
    assert.equal(p.context, ctx);
    assert.notEqual(p.primaryBg, p.primaryFg);
    assert.notEqual(p.secondaryFillBg, p.secondaryFillFg);
    assert.notEqual(p.segmentedPillBg, p.segmentedPillFg);
    assert.ok(p.focusRing.startsWith('#'));
  }

  // Exact verified HappiMe brand hues
  assert.equal(getSoftMotionPalette('calm-surface').primaryBg, '#FFFFFF');
  assert.equal(getSoftMotionPalette('calm-surface').primaryFg, '#073D49');
  assert.equal(getSoftMotionPalette('period-surface').primaryBg, '#632E36');
  assert.equal(getSoftMotionPalette('period-surface').primaryFg, '#FFFFFF');
  assert.equal(getSoftMotionPalette('neutral-calm').primaryBg, '#0B6477');
  assert.equal(SOFT_MOTION_RADIUS.capsule, '9999px');
  assert.equal(SOFT_MOTION_EASE, 'cubic-bezier(0.22, 1, 0.36, 1)');
});

test('computeSegmentedPillGeometry produces exact GPU translate3d offsets for 2 and 3 options', () => {
  const twoFirst = computeSegmentedPillGeometry(0, 2);
  assert.equal(twoFirst.clampedIndex, 0);
  assert.equal(twoFirst.widthCalc, 'calc((100% - 8px) / 2)');
  assert.equal(twoFirst.transform, 'translate3d(0%, 0, 0)');

  const twoSecond = computeSegmentedPillGeometry(1, 2);
  assert.equal(twoSecond.clampedIndex, 1);
  assert.equal(twoSecond.transform, 'translate3d(100%, 0, 0)');

  const threeThird = computeSegmentedPillGeometry(2, 3);
  assert.equal(threeThird.widthCalc, 'calc((100% - 8px) / 3)');
  assert.equal(threeThird.transform, 'translate3d(200%, 0, 0)');

  // Out-of-bounds indices clamp cleanly without breaking layout
  assert.equal(computeSegmentedPillGeometry(-2, 3).clampedIndex, 0);
  assert.equal(computeSegmentedPillGeometry(9, 3).clampedIndex, 2);
});

test('clampStepperQuantity enforces bounds and accurate disabled flags', () => {
  assert.deepEqual(clampStepperQuantity(1, 1, 12), {
    value: 1,
    canDecrease: false,
    canIncrease: true,
  });
  assert.deepEqual(clampStepperQuantity(5, 1, 12), {
    value: 5,
    canDecrease: true,
    canIncrease: true,
  });
  assert.deepEqual(clampStepperQuantity(12, 1, 12), {
    value: 12,
    canDecrease: true,
    canIncrease: false,
  });
  assert.deepEqual(clampStepperQuantity(0, 1, 12), {
    value: 1,
    canDecrease: false,
    canIncrease: true,
  });
  assert.deepEqual(clampStepperQuantity(25, 1, 12), {
    value: 12,
    canDecrease: true,
    canIncrease: false,
  });
});

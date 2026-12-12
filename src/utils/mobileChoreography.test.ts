import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMobileCollectionPlacement,
  computeMobileDiscoveryPlacement,
  computeMobileHeroPlacement,
  shouldShowMobileStickyBar,
} from './mobileChoreography';
import { TARGET_JAR_WORLD_HEIGHT } from './jarNormalization';

test('mobile Hero placement frames active & secondary jars without horizontal clipping across 320px..768px', () => {
  const viewports = [
    { w: 320, h: 568, slotRatio: 0.36 },
    { w: 360, h: 640, slotRatio: 0.36 },
    { w: 375, h: 667, slotRatio: 0.37 },
    { w: 390, h: 844, slotRatio: 0.35 },
    { w: 430, h: 932, slotRatio: 0.36 },
    { w: 768, h: 1024, slotRatio: 0.36 },
  ];

  for (const vp of viewports) {
    const placed = computeMobileHeroPlacement({
      slot: {
        x: 0,
        y: 0.42,
        heightRatio: vp.slotRatio,
        bottomEdgeNdc: 0.06,
        visible: true,
      },
      jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
      viewportWidth: vp.w,
      viewportHeight: vp.h,
    });

    assert.ok(
      placed.activeScale >= 0.34 && placed.activeScale <= 0.64,
      `Active scale out of bounds at ${vp.w}x${vp.h}: ${placed.activeScale}`,
    );
    assert.ok(
      placed.secondaryScale < placed.activeScale &&
        placed.secondaryScale / placed.activeScale >= 0.55 &&
        placed.secondaryScale / placed.activeScale <= 0.68,
      `Secondary scale ratio off at ${vp.w}x${vp.h}`,
    );
    assert.ok(
      placed.activeX < 0 && placed.secondaryX > placed.activeX + 0.25,
      `Jars must be cleanly separated horizontally at ${vp.w}x${vp.h}`,
    );
    assert.ok(
      placed.secondaryX <= 0.88,
      `Secondary jar too close to right edge at ${vp.w}x${vp.h}: ${placed.secondaryX}`,
    );
  }
});

test('mobile Discovery and Collection placements center cleanly inside measured slots', () => {
  const disc = computeMobileDiscoveryPlacement({
    slot: {
      x: 0,
      y: 0.04,
      heightRatio: 0.38,
      bottomEdgeNdc: -0.34,
      visible: true,
    },
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
    viewportWidth: 390,
    viewportHeight: 844,
  });

  assert.equal(disc.x, 0);
  assert.ok(disc.scale >= 0.36 && disc.scale <= 0.62);

  const coll = computeMobileCollectionPlacement({
    slot: {
      x: 0,
      y: -0.08,
      heightRatio: 0.35,
      bottomEdgeNdc: -0.43,
      visible: true,
    },
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
    viewportWidth: 390,
    viewportHeight: 844,
  });

  assert.equal(coll.x, 0);
  assert.equal(coll.y, -0.08);
  assert.ok(coll.scale >= 0.36 && coll.scale <= 0.62);
});

test('mobile sticky bar obeys desktop lock, 15% height budget, scene rules, and overlay suppression', () => {
  const base = {
    viewportWidth: 390,
    viewportHeight: 844,
    heroCtaOutOfView: true,
    activeScene: 'story' as const,
    footerInView: false,
    mobileMenuOpen: false,
    cartOpen: false,
    detailModalOpen: false,
  };

  // Visible in Story & Discovery on standard smartphone
  assert.equal(shouldShowMobileStickyBar(base), true);
  assert.equal(
    shouldShowMobileStickyBar({ ...base, activeScene: 'ingredients' }),
    true,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, activeScene: 'craft' }),
    true,
  );

  // Strictly never on desktop (>= 1024px)
  assert.equal(
    shouldShowMobileStickyBar({ ...base, viewportWidth: 1024 }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, viewportWidth: 1440 }),
    false,
  );

  // Hidden on short or landscape phones (< 750px height) to respect 15% aggregate cap
  assert.equal(
    shouldShowMobileStickyBar({ ...base, viewportHeight: 568 }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, viewportWidth: 844, viewportHeight: 390 }),
    false,
  );

  // Hidden in Hero, 360° Studio, Collection, Finale, and when Footer is visible
  assert.equal(
    shouldShowMobileStickyBar({ ...base, heroCtaOutOfView: false }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, activeScene: 'hero' }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, activeScene: 'explorer' }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, activeScene: 'collection' }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, activeScene: 'finale' }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, footerInView: true }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, pairingInView: true }),
    false,
  );

  // Hidden whenever drawers/modals/keyboard are open
  assert.equal(
    shouldShowMobileStickyBar({ ...base, mobileMenuOpen: true }),
    false,
  );
  assert.equal(shouldShowMobileStickyBar({ ...base, cartOpen: true }), false);
  assert.equal(
    shouldShowMobileStickyBar({ ...base, detailModalOpen: true }),
    false,
  );
  assert.equal(
    shouldShowMobileStickyBar({ ...base, keyboardLikelyOpen: true }),
    false,
  );
});

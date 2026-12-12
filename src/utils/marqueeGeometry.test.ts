import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MARQUEE_SPECS,
  analyzeMarqueeSeamCoverage,
  buildMarqueeGroupItems,
  getMarqueeSpecForViewport,
  getMarqueeViewportTier,
} from './marqueeGeometry';

test('marquee viewport tier mapping matches responsive breakpoints', () => {
  assert.equal(getMarqueeViewportTier(320), 'mobile');
  assert.equal(getMarqueeViewportTier(390), 'mobile');
  assert.equal(getMarqueeViewportTier(639), 'mobile');
  assert.equal(getMarqueeViewportTier(640), 'tablet');
  assert.equal(getMarqueeViewportTier(768), 'tablet');
  assert.equal(getMarqueeViewportTier(1023), 'tablet');
  assert.equal(getMarqueeViewportTier(1024), 'desktop');
  assert.equal(getMarqueeViewportTier(1440), 'desktop');
  assert.equal(getMarqueeViewportTier(1899), 'desktop');
  assert.equal(getMarqueeViewportTier(1900), 'ultrawide');
  assert.equal(getMarqueeViewportTier(2560), 'ultrawide');
});

test('marquee ribbon thickness meets bold design targets across all tiers', () => {
  assert.ok(MARQUEE_SPECS.mobile.heightPx >= 48 && MARQUEE_SPECS.mobile.heightPx <= 64);
  assert.ok(MARQUEE_SPECS.tablet.heightPx >= 60 && MARQUEE_SPECS.tablet.heightPx <= 80);
  assert.ok(MARQUEE_SPECS.desktop.heightPx >= 72 && MARQUEE_SPECS.desktop.heightPx <= 96);
  assert.ok(MARQUEE_SPECS.ultrawide.heightPx >= 72 && MARQUEE_SPECS.ultrawide.heightPx <= 96);
});

test('diagonal marquee completely covers the horizontal section seam across all viewports (320px to 2560px)', () => {
  const testWidths = [320, 375, 390, 430, 640, 768, 1024, 1280, 1440, 1680, 1920, 2560];
  for (const width of testWidths) {
    const analysis = analyzeMarqueeSeamCoverage(width);
    assert.equal(
      analysis.coversSeamCompletely,
      true,
      `Expected seam to be 100% covered at ${width}px, margin=${analysis.seamOverlapMarginPx}px`,
    );
    assert.ok(
      analysis.seamOverlapMarginPx >= 18,
      `Expected >= 18px safety margin over seam at ${width}px, got ${analysis.seamOverlapMarginPx}px`,
    );
    assert.equal(
      analysis.coversViewportWidthCompletely,
      true,
      `Expected overscan width to cover rotated corners at ${width}px`,
    );
    assert.ok(
      analysis.effectiveHorizontalCoveragePx >= width + 80,
      `Expected >= 80px extra rotated horizontal coverage at ${width}px`,
    );
  }
});

test('hero and story clearances comfortably clear maximum diagonal encroachment', () => {
  const representativeWidths = [390, 768, 1440, 1920];
  for (const width of representativeWidths) {
    const spec = getMarqueeSpecForViewport(width);
    const analysis = analyzeMarqueeSeamCoverage(width, spec);
    assert.ok(
      spec.heroClearancePx > analysis.maxVerticalEncroachmentPx + 10,
      `Hero clearance (${spec.heroClearancePx}px) must exceed upward ribbon reach (${analysis.maxVerticalEncroachmentPx}px) at ${width}px`,
    );
    assert.ok(
      spec.storyClearancePx > analysis.maxVerticalEncroachmentPx + 20,
      `Story clearance (${spec.storyClearancePx}px) must exceed downward ribbon reach (${analysis.maxVerticalEncroachmentPx}px) at ${width}px`,
    );
  }
});

test('buildMarqueeGroupItems produces symmetrical non-empty loop halves', () => {
  const phrases = ['HAPPY CALM BITES', 'HAPPY PERIOD BITES', 'HappiMe INDIA'];
  const groupA = buildMarqueeGroupItems(phrases, 2);
  const groupB = buildMarqueeGroupItems(phrases, 2);

  assert.equal(groupA.length, 6);
  assert.deepEqual(groupA, groupB);
  assert.deepEqual(groupA.slice(0, 3), phrases);
  assert.deepEqual(groupA.slice(3, 6), phrases);
  assert.deepEqual(buildMarqueeGroupItems([], 2), []);
});

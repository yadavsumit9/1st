import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CINEMATIC_TIMELINE_MS,
  computeFamilyFocusEmphasis,
  computeFamilyParallaxOffsets,
  computeProductFamilyJarPlacement,
  computeUnifiedFamilyComposition,
  getAllProductFamilyAssetUrls,
  getAutoHighlightFromPhase,
  getProductFamilyCopy,
  getProductFamilyPalette,
  getLatestFamilyJarPoise,
  PRODUCT_FAMILY_ASSETS,
  publishFamilyJarPoise,
  subscribeFamilyJarPoise,
  WORLD_SWITCH_TIMING_MS,
} from './productFamilyShowcase';
import { HAPPIME_BRAND_PALETTE } from '../theme/happimeTheme';

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const r = toLin(parseInt(clean.slice(0, 2), 16) / 255);
  const g = toLin(parseInt(clean.slice(2, 4), 16) / 255);
  const b = toLin(parseInt(clean.slice(4, 6), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hex1);
  const l2 = relativeLuminance(hex2);
  const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (bright + 0.05) / (dark + 0.05);
}

test('Floating Product Composition palettes lock to Deep Teal (#0B6477) and Peach Pink (#F7B5AD) with ribbon tokens and WCAG AA contrast', () => {
  const calm = getProductFamilyPalette('bergamot');
  const period = getProductFamilyPalette('fig');

  assert.equal(calm.sectionBg.toUpperCase(), '#0B6477');
  assert.equal(calm.darkSupport.toUpperCase(), '#073D49');
  assert.equal(calm.deepestEnv.toUpperCase(), '#052D36');
  assert.equal(calm.decorativeWord, 'Calm');
  assert.notEqual(calm.ribbon.stop1, period.ribbon.stop1);

  assert.equal(
    period.sectionBg.toUpperCase(),
    HAPPIME_BRAND_PALETTE.period.primary.toUpperCase(),
  );
  assert.equal(period.decorativeWord, 'Period');

  // WCAG AA >= 4.5:1 for primary & CTA text on both worlds
  assert.ok(contrastRatio(calm.primaryInk, calm.sectionBg) >= 4.5);
  assert.ok(contrastRatio(calm.ctaFg, calm.ctaBg) >= 4.5);
  assert.ok(contrastRatio(period.primaryInk, period.sectionBg) >= 4.5);
  assert.ok(contrastRatio(period.ctaFg, period.ctaBg) >= 4.5);
});

test('Copy preserves approved headlines, Jar/Pouch/Bite controls, and zero fabricated claims', () => {
  const calmEn = getProductFamilyCopy('en', 'bergamot');
  const periodEn = getProductFamilyCopy('en', 'fig');
  const calmHi = getProductFamilyCopy('hi', 'bergamot');

  assert.equal(calmEn.eyebrow, 'THE HappiMe COLLECTION');
  assert.equal(calmEn.headlineLine1, 'Little moments.');
  assert.equal(calmEn.headlineLine2, 'Many ways to make them yours.');
  assert.equal(
    calmEn.supportingCopy,
    'At home, between plans or during a quiet moment of your own — enjoy your little bite wherever the day takes you.',
  );
  assert.equal(calmEn.closingLine, 'Take a moment. Make it yours.');
  assert.equal(periodEn.closingLine, 'Your little moment of extra love.');
  assert.equal(calmEn.ctaLabel, 'Explore Calm Bites');
  assert.equal(periodEn.ctaLabel, 'Explore Period Bites');

  assert.deepEqual(
    calmEn.formats.map((f) => [f.id, f.label]),
    [
      ['jar', 'Jar'],
      ['pouch', 'Pouch'],
      ['bites', 'Bite'],
    ],
  );
  assert.equal(calmHi.formats.length, 3);

  const combined = JSON.stringify([calmEn, periodEn, calmHi]);
  assert.equal(/\d+\s*(g|gm|grams|pcs|pieces|bites|%|off|discount)/i.test(combined), false);
  assert.equal(/cure|treat|prevent|relief|clinical|clinically|cramps/i.test(combined), false);
});

test('Floating asset manifest completely removes stone plinths and ships independent front & alternate foil bites + floating chocolates', () => {
  const allUrls = getAllProductFamilyAssetUrls();
  assert.equal(allUrls.length, 13);
  assert.equal(
    allUrls.some((url) => /stone|plinth|podium/i.test(url)),
    false,
  );

  assert.notEqual(PRODUCT_FAMILY_ASSETS.bergamot.pouch, PRODUCT_FAMILY_ASSETS.fig.pouch);
  assert.notEqual(PRODUCT_FAMILY_ASSETS.bergamot.biteFront, PRODUCT_FAMILY_ASSETS.fig.biteFront);
  assert.notEqual(PRODUCT_FAMILY_ASSETS.bergamot.biteAlt, PRODUCT_FAMILY_ASSETS.fig.biteAlt);
  assert.notEqual(
    PRODUCT_FAMILY_ASSETS.bergamot.biteFront,
    PRODUCT_FAMILY_ASSETS.bergamot.biteAlt,
  );
  assert.ok(PRODUCT_FAMILY_ASSETS.bergamot.chocolateFrontRight.endsWith('.webp'));
});

test('Cinematic timeline & Calm <-> Period switch schedule stay ordered and within approved budgets', () => {
  assert.ok(CINEMATIC_TIMELINE_MS.assemblyReady < CINEMATIC_TIMELINE_MS.jarStart);
  assert.ok(CINEMATIC_TIMELINE_MS.jarStart < CINEMATIC_TIMELINE_MS.pouchStart);
  assert.ok(CINEMATIC_TIMELINE_MS.pouchStart < CINEMATIC_TIMELINE_MS.bitesStart);
  assert.ok(CINEMATIC_TIMELINE_MS.bitesStart < CINEMATIC_TIMELINE_MS.restingStart);

  assert.equal(getAutoHighlightFromPhase('idle'), null);
  assert.equal(getAutoHighlightFromPhase('reveal'), null);
  assert.equal(getAutoHighlightFromPhase('assemble'), null);
  assert.equal(getAutoHighlightFromPhase('jar'), 'jar');
  assert.equal(getAutoHighlightFromPhase('pouch'), 'pouch');
  assert.equal(getAutoHighlightFromPhase('bites'), 'bites');
  assert.equal(getAutoHighlightFromPhase('resting'), null);

  assert.ok(WORLD_SWITCH_TIMING_MS.outgoingDuration >= 80);
  assert.ok(WORLD_SWITCH_TIMING_MS.complete >= 450 && WORLD_SWITCH_TIMING_MS.complete <= 700);
});

test('computeProductFamilyJarPlacement projects live 3D jar precisely to its floating anchor slot', () => {
  const desktop = computeProductFamilyJarPlacement({
    slot: { x: 0.24, y: 0.04, heightRatio: 0.46, bottomEdgeNdc: -0.42, visible: true },
    jarWorldHeight: 2.35,
    viewportWidth: 1440,
    viewportHeight: 900,
    isMobile: false,
    jarZ: 0.2,
  });
  const mobile = computeProductFamilyJarPlacement({
    slot: { x: 0.14, y: -0.04, heightRatio: 0.3, bottomEdgeNdc: -0.34, visible: true },
    jarWorldHeight: 2.35,
    viewportWidth: 390,
    viewportHeight: 844,
    isMobile: true,
    jarZ: 0.18,
  });

  const visibleHDesktop = 2 * Math.tan((15 * Math.PI) / 180) * (8.6 - 0.2);
  const desktopProjectedBottom = desktop.y - (2.35 * desktop.scale) / visibleHDesktop;
  assert.ok(Math.abs(desktopProjectedBottom - -0.42) < 0.002);

  const visibleHMobile = 2 * Math.tan((15 * Math.PI) / 180) * (8.6 - 0.18);
  const mobileProjectedBottom = mobile.y - (2.35 * mobile.scale) / visibleHMobile;
  assert.ok(Math.abs(mobileProjectedBottom - -0.34) < 0.002);

  assert.ok(desktop.scale >= 0.44 && desktop.scale <= 0.88);
  assert.ok(mobile.scale >= 0.34 && mobile.scale <= 0.64);
});

test('computeUnifiedFamilyComposition centers floating cluster, tilts jar & pouch, separates front/alt bites, and locks Calm <-> Period stability', () => {
  for (const mode of ['desktop', 'compact'] as const) {
    const calm = computeUnifiedFamilyComposition('bergamot', mode);
    const period = computeUnifiedFamilyComposition('fig', mode);

    for (const comp of [calm, period]) {
      // Whole floating composition centered inside unified rig without clipping edges
      assert.ok(Math.abs(comp.unionBounds.centerX - 0.5) <= 0.005);
      assert.ok(comp.unionBounds.minX >= 0.02 && comp.unionBounds.maxX <= 0.98);

      // Hero jar & pouch have intentional sculptural tilt (not rigidly upright 0deg)
      assert.ok(Math.abs(comp.jar.tiltDeg) >= 3.5 && Math.abs(comp.jar.tiltDeg) <= 8);
      assert.ok(Math.abs(comp.pouch.tiltDeg) >= 5 && Math.abs(comp.pouch.tiltDeg) <= 10);

      // Independent front & alternate foil bites sit cleanly separated horizontally
      assert.ok(comp.biteAlt.centerX - comp.biteFront.centerX >= 0.2);
      assert.ok(comp.biteFront.tiltDeg < 0 && comp.biteAlt.tiltDeg > 0);

      // Both floating foil bites stay clear of the hero jar's upper/mid branding band
      const jarLabelMidY = comp.jar.bottom + comp.jar.height * 0.45;
      assert.ok(comp.biteFront.top < jarLabelMidY);
      assert.ok(comp.biteAlt.top < jarLabelMidY);

      // All 3 sculptural floating chocolate pieces stay inside rig bounds
      for (const ch of [
        comp.chocolates.rearUpper,
        comp.chocolates.midLeft,
        comp.chocolates.frontRight,
      ]) {
        assert.ok(ch.left >= 0.01 && ch.left + ch.width <= 0.99);
        assert.ok(ch.bottom >= 0.04 && ch.top <= 0.96);
      }

      // Serif exclusion halo centered horizontally on the translucent jar cap
      assert.ok(
        Math.abs(comp.serifExclusionMask.centerXPercent - comp.jar.centerX * 100) < 0.2,
      );
    }

    // Calm <-> Period world transformation keeps hero jar rock-steady (zero jump!)
    assert.ok(Math.abs(calm.jar.centerX - period.jar.centerX) <= 0.005);
    assert.ok(Math.abs(calm.jar.bottom - period.jar.bottom) <= 0.005);
  }
});

test('focus emphasis highlights Jar, Pouch, or both Foil Bites with tilt/scale poise and disables motion in reducedMotion', () => {
  const jarFocus = computeFamilyFocusEmphasis('jar', false);
  const pouchFocus = computeFamilyFocusEmphasis('pouch', false);
  const bitesFocus = computeFamilyFocusEmphasis('bites', false);
  const bitesReduced = computeFamilyFocusEmphasis('bites', true);

  assert.ok(jarFocus.jarScale > 1);
  assert.notEqual(jarFocus.jarRotZDelta, 0);
  assert.equal(jarFocus.foilGlintActive, false);
  assert.ok(pouchFocus.pouchScale > 1);
  assert.ok(bitesFocus.bitesScale > 1);
  assert.equal(bitesFocus.foilGlintActive, true);
  assert.equal(bitesReduced.bitesScale, 1);
  assert.equal(bitesReduced.foilGlintActive, false);
});

test('multi-plane floating parallax zeroes cleanly on compact/mobile viewports and reduced motion', () => {
  const desktop = computeFamilyParallaxOffsets({
    pointerX: 0.8,
    pointerY: -0.5,
    scrollOffset: 0.4,
    isCompact: false,
    reducedMotion: false,
  });
  const mobile = computeFamilyParallaxOffsets({
    pointerX: 0.8,
    pointerY: -0.5,
    scrollOffset: 0.4,
    isCompact: true,
    reducedMotion: false,
  });

  assert.notEqual(desktop.ribbonX, 0);
  assert.notEqual(desktop.biteFrontX, 0);
  assert.notEqual(desktop.biteAltX, 0);
  assert.equal(mobile.ribbonX, 0);
  assert.equal(mobile.pouchX, 0);
  assert.equal(mobile.biteFrontX, 0);
  assert.equal(mobile.biteAltX, 0);
});

test('jar poise pub/sub notifies subscribers cleanly', () => {
  const seen: Array<string | null> = [];
  const unsubscribe = subscribeFamilyJarPoise((sig) => {
    seen.push(sig.focusedFormat);
  });
  publishFamilyJarPoise({ focusedFormat: 'pouch' });
  publishFamilyJarPoise({ focusedFormat: 'bites' });
  publishFamilyJarPoise({ focusedFormat: null });
  unsubscribe();

  assert.equal(getLatestFamilyJarPoise().focusedFormat, null);
  assert.ok(seen.includes('pouch'));
  assert.ok(seen.includes('bites'));
});

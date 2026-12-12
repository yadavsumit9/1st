import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  FINALE_CHOCOLATE_ACCENTS,
  computeFinaleAnimationState,
  computeFinaleScrollProgress,
} from './grandFinale';

describe('grandFinale — deterministic split-world scroll choreography & asset integrity', () => {
  it('computes monotonic, clamped, and perfectly reversible scroll progress', () => {
    const vh = 900;
    const height = 820;

    const beforeEntry = computeFinaleScrollProgress(1200, height, vh);
    const earlyEntry = computeFinaleScrollProgress(760, height, vh);
    const midEntry = computeFinaleScrollProgress(420, height, vh);
    const settled = computeFinaleScrollProgress(60, height, vh);
    const pastSection = computeFinaleScrollProgress(-400, height, vh);

    assert.equal(beforeEntry, 0);
    assert.ok(earlyEntry > 0 && earlyEntry < midEntry);
    assert.ok(midEntry < settled);
    assert.equal(settled, 1);
    assert.equal(pastSection, 1);

    // Reverse scroll to an identical rectTop must yield exact bit-identical progress
    assert.equal(computeFinaleScrollProgress(420, height, vh), midEntry);
    assert.equal(computeFinaleScrollProgress(760, height, vh), earlyEntry);
  });

  it('animates Calm from left and Period from right into symmetric inward commercial poise', () => {
    const desktop = { isMobile: false, isNarrowMobile: false, reducedMotion: false };
    const start = computeFinaleAnimationState(0, desktop);
    const mid = computeFinaleAnimationState(0.35, desktop);
    const end = computeFinaleAnimationState(1, desktop);

    // Calm enters from left (negative X) with negative inward tilt; Period from right (positive X)
    assert.ok(start.calmJar.translateX < 0);
    assert.ok(start.periodJar.translateX > 0);
    assert.equal(start.calmJar.translateX, -start.periodJar.translateX);

    // Mid-arrival moves strictly closer to center without crossing over
    assert.ok(mid.calmJar.translateX > start.calmJar.translateX && mid.calmJar.translateX < 0);
    assert.ok(mid.periodJar.translateX < start.periodJar.translateX && mid.periodJar.translateX > 0);

    // Settled state rests cleanly at translateX = 0 with subtle complementary inward tilt (5..8 deg)
    assert.equal(end.calmJar.translateX, 0);
    assert.equal(end.periodJar.translateX, 0);
    assert.equal(end.calmJar.scale, 1);
    assert.equal(end.periodJar.scale, 1);
    assert.ok(end.calmJar.rotateDeg <= -4 && end.calmJar.rotateDeg >= -8);
    assert.equal(end.periodJar.rotateDeg, -end.calmJar.rotateDeg);
  });

  it('keeps headline and final CTA always accessible and readable even at progress 0', () => {
    const start = computeFinaleAnimationState(0, {
      isMobile: false,
      isNarrowMobile: false,
      reducedMotion: false,
    });

    assert.ok(start.headlineOpacity >= 0.7, 'Headline must remain clearly visible on rapid scroll');
    assert.ok(start.signatureOpacity >= 0.9, 'Final brand signature & CTA must never be hidden');
  });

  it('reveals outer chocolate accents in stage 3 (44%-76%) and keeps every referenced WebP asset on disk', () => {
    const desktop = { isMobile: false, isNarrowMobile: false, reducedMotion: false };
    const early = computeFinaleAnimationState(0.25, desktop);
    const late = computeFinaleAnimationState(0.85, desktop);

    assert.equal(FINALE_CHOCOLATE_ACCENTS.length, 6);
    const mobileVisibleCount = FINALE_CHOCOLATE_ACCENTS.filter((a) => a.mobileVisible).length;
    assert.ok(mobileVisibleCount >= 2 && mobileVisibleCount <= 3, 'Mobile should show 2-3 chocolate pieces');

    for (const accentPose of early.accents) {
      assert.equal(accentPose.opacity, 0, 'Chocolate accents wait until stage 3');
    }
    for (const accentPose of late.accents) {
      assert.equal(accentPose.opacity, 1, 'Chocolate accents fully visible once settled');
    }

    // Verify all referenced chocolate assets exist in public/
    for (const accent of FINALE_CHOCOLATE_ACCENTS) {
      const diskPath = path.resolve('public', accent.src.replace(/^\//, ''));
      assert.equal(
        fs.existsSync(diskPath),
        true,
        `Referenced finale chocolate asset missing on disk: ${diskPath}`,
      );
    }
  });

  it('renders immediate settled static state when reducedMotion is enabled and tightens travel on mobile', () => {
    const reduced = computeFinaleAnimationState(0, {
      isMobile: false,
      isNarrowMobile: false,
      reducedMotion: true,
    });
    assert.equal(reduced.progress, 1);
    assert.equal(reduced.calmJar.translateX, 0);
    assert.equal(reduced.periodJar.translateX, 0);
    assert.equal(reduced.headlineTranslateY, 0);
    assert.equal(reduced.signatureTranslateY, 0);
    for (const accent of reduced.accents) {
      assert.equal(accent.opacity, 1);
      assert.equal(accent.translateX, 0);
    }

    const desktopStart = computeFinaleAnimationState(0, {
      isMobile: false,
      isNarrowMobile: false,
      reducedMotion: false,
    });
    const mobileStart = computeFinaleAnimationState(0, {
      isMobile: true,
      isNarrowMobile: false,
      reducedMotion: false,
    });
    const narrowStart = computeFinaleAnimationState(0, {
      isMobile: true,
      isNarrowMobile: true,
      reducedMotion: false,
    });

    assert.ok(Math.abs(mobileStart.calmJar.translateX) < Math.abs(desktopStart.calmJar.translateX));
    assert.ok(Math.abs(narrowStart.calmJar.translateX) < Math.abs(mobileStart.calmJar.translateX));
  });
});

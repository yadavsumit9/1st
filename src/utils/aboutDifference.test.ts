import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ABOUT_DIFFERENCE_ASSETS,
  computeMacroParallaxTransform,
  computeViewportProgress,
} from './aboutDifference';
import { HAPPIME_CONTENT } from '../data/happimeContent';
import { BRAND_ASSETS, FLAVOURS } from '../data/products';

describe('aboutDifference — The HappiMe Difference motion, assets & compliance', () => {
  it('computes bounded compositor-only parallax with safe overscan on desktop and mobile', () => {
    const topDesktop = computeMacroParallaxTransform({
      viewportProgress: 0,
      isMobile: false,
      reducedMotion: false,
    });
    const bottomDesktop = computeMacroParallaxTransform({
      viewportProgress: 1,
      isMobile: false,
      reducedMotion: false,
    });
    assert.equal(topDesktop.translateYPx, -18);
    assert.equal(bottomDesktop.translateYPx, 18);
    assert.equal(topDesktop.scale, 1.12);

    const bottomMobile = computeMacroParallaxTransform({
      viewportProgress: 1,
      isMobile: true,
      reducedMotion: false,
    });
    assert.equal(bottomMobile.translateYPx, 8);
    assert.equal(bottomMobile.scale, 1.06);

    const reduced = computeMacroParallaxTransform({
      viewportProgress: 0.9,
      isMobile: false,
      reducedMotion: true,
    });
    assert.equal(reduced.translateYPx, 0);
    assert.equal(reduced.scale, 1);
  });

  it('clamps viewport progress cleanly across entry, center, and exit', () => {
    assert.equal(computeViewportProgress(900, 400, 900), 0);
    assert.equal(computeViewportProgress(-400, 400, 900), 1);
    assert.equal(computeViewportProgress(1500, 400, 900), 0);
    assert.equal(computeViewportProgress(-900, 400, 900), 1);
    const mid = computeViewportProgress(250, 400, 900);
    assert.equal(mid, 0.5);
  });

  it('uses verified new dark chocolate & everyday assets and removes all legacy distillery/lemon imagery', () => {
    const chocFile = path.resolve(ABOUT_DIFFERENCE_ASSETS.chocolateMacro.replace(/^\//, ''));
    const everydayFile = path.resolve(ABOUT_DIFFERENCE_ASSETS.everydayMoment.replace(/^\//, ''));
    assert.equal(fs.existsSync(chocFile), true, 'Dark chocolate macro asset must exist');
    assert.equal(fs.existsSync(everydayFile), true, 'Everyday lifestyle asset must exist');

    // Old beverage/distillery/lemon assets must be completely removed
    const removedAssets = [
      'src/assets/images/pedestal_atelier_1796506083949.jpg',
      'src/assets/images/craft_bergamot_still_1796506082655.jpg',
      'src/assets/images/craft_fig_still_1796506083395.jpg',
    ];
    for (const rel of removedAssets) {
      assert.equal(fs.existsSync(path.resolve(rel)), false, `Legacy asset ${rel} should be removed`);
    }

    assert.equal(BRAND_ASSETS.atelierImage, ABOUT_DIFFERENCE_ASSETS.chocolateMacro);
    assert.equal(BRAND_ASSETS.everydayImage, ABOUT_DIFFERENCE_ASSETS.everydayMoment);
    assert.ok(FLAVOURS.bergamot.stillLifeImage.includes('calm-realistic-render'));
    assert.ok(FLAVOURS.fig.stillLifeImage.includes('period-realistic-render'));
  });

  it('delivers approved English & Hindi 4-point manifesto copy with zero dev-preview wording or unverified claims', () => {
    const en = HAPPIME_CONTENT.en.brandStory;
    const hi = HAPPIME_CONTENT.hi.brandStory;

    assert.deepEqual(en.headlineLines, [
      'Because little things',
      'mean more than we think.',
    ]);
    assert.deepEqual(hi.headlineLines, [
      'क्योंकि छोटी चीज़ें',
      'हमारी सोच से ज़्यादा मायने रखती हैं।',
    ]);
    assert.equal(
      en.closingStatement,
      'We believe happiness deserves a little space in every day.',
    );
    assert.equal(en.storyParagraphs.length, 4);
    assert.deepEqual(
      en.pillars.map((p) => p.title),
      [
        'A Little Moment For You',
        'Rich Dark Chocolate',
        'Made For Different Days',
        'Thoughtful Transparency',
      ],
    );
    assert.deepEqual(
      hi.pillars.map((p) => p.title),
      [
        'एक छोटा पल आपके लिए',
        'भरपूर डार्क चॉकलेट',
        'हर अलग दिन के लिए',
        'स्पष्ट और पारदर्शी जानकारी',
      ],
    );

    // Ensure zero dev/preview placeholders & zero unverified claims in public brandStory
    const combined = JSON.stringify({ en, hi });
    const forbidden =
      /development preview|official photography pending|preview plate|indian market flagship|non-habitual|non-addictive|deficienc|fssai certified| डेवलपमेंट प्रीव्यू/i;
    assert.equal(
      forbidden.test(combined),
      false,
      'Public About HappiMe copy must not include dev-preview wording or unverified claims',
    );

    // Ensure all 4 original client handwritten directions are preserved in private review doc
    const reviewDoc = fs.readFileSync(path.resolve('docs/client-content-review.md'), 'utf-8');
    assert.ok(reviewDoc.includes('Direction 01 — Everyday'));
    assert.ok(reviewDoc.includes('effects of chocolate on health'));
    assert.ok(reviewDoc.includes('Non-habitual'));
    assert.ok(reviewDoc.includes('micronutrient deficiencies'));
    assert.ok(reviewDoc.includes('FSSAI certified'));
  });
});

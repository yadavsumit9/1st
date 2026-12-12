import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_WORDMARK_CONFIG,
  clientToNdc,
  computeHeroArrowPlacement,
  isHorizontalSwipeGesture,
  isTapGesture,
  resolveHeroProductClick,
} from './heroInteraction';

describe('heroInteraction', () => {
  it('provides distinct balanced wordmark configs for Calm Bites and Period Bites', () => {
    assert.equal(HERO_WORDMARK_CONFIG.bergamot.fullText, 'CALM BITES');
    assert.deepEqual(HERO_WORDMARK_CONFIG.bergamot.mobileLines, ['CALM', 'BITES']);
    assert.equal(HERO_WORDMARK_CONFIG.fig.fullText, 'PERIOD BITES');
    assert.deepEqual(HERO_WORDMARK_CONFIG.fig.mobileLines, ['PERIOD', 'BITES']);
    assert.notEqual(
      HERO_WORDMARK_CONFIG.bergamot.desktopFontSize,
      HERO_WORDMARK_CONFIG.fig.desktopFontSize,
    );
  });

  it('distinguishes crisp taps from scroll drags', () => {
    assert.equal(isTapGesture(200, 300, 200, 300), true);
    assert.equal(isTapGesture(200, 300, 206, 307), true);
    assert.equal(isTapGesture(200, 300, 200, 325), false);
    assert.equal(isTapGesture(200, 300, 215, 300), false);
  });

  it('converts viewport coordinates cleanly to Three.js NDC', () => {
    const center = clientToNdc(720, 450, 1440, 900);
    assert.equal(center.x, 0);
    assert.equal(center.y, 0);

    const topLeft = clientToNdc(0, 0, 1440, 900);
    assert.equal(topLeft.x, -1);
    assert.equal(topLeft.y, 1);

    const bottomRight = clientToNdc(1440, 900, 1440, 900);
    assert.equal(bottomRight.x, 1);
    assert.equal(bottomRight.y, -1);
  });

  it('switches only when clicking the secondary product and ignores active or empty clicks', () => {
    assert.equal(resolveHeroProductClick('fig', 'bergamot'), 'fig');
    assert.equal(resolveHeroProductClick('bergamot', 'fig'), 'bergamot');
    assert.equal(resolveHeroProductClick('bergamot', 'bergamot'), null);
    assert.equal(resolveHeroProductClick('fig', 'fig'), null);
    assert.equal(resolveHeroProductClick(null, 'bergamot'), null);
  });

  it('positions circular arrows dynamically flanking CALM BITES and PERIOD BITES on desktop', () => {
    // CALM BITES (~1020px wide centered in 1440px hero)
    const calm = computeHeroArrowPlacement({
      containerWidth: 1440,
      containerHeight: 900,
      textLeft: 210,
      textRight: 1230,
      textCenterY: 360,
      viewportWidth: 1440,
      safeTopPx: 72,
      safeBottomPx: 220,
    });
    assert.equal(calm.buttonSize, 52);
    assert.equal(calm.dockedToEdges, false);
    assert.equal(calm.leftX + calm.buttonSize + calm.gapPx, 210);
    assert.equal(calm.rightX - calm.gapPx, 1230);
    assert.equal(calm.centerY, 360);

    // PERIOD BITES (~1080px wide centered in 1440px hero)
    const period = computeHeroArrowPlacement({
      containerWidth: 1440,
      containerHeight: 900,
      textLeft: 180,
      textRight: 1260,
      textCenterY: 360,
      viewportWidth: 1440,
      safeTopPx: 72,
      safeBottomPx: 220,
    });
    assert.equal(period.buttonSize, 52);
    assert.equal(period.dockedToEdges, false);
    assert.ok(period.leftX < calm.leftX, 'wider PERIOD BITES shifts left arrow outward');
    assert.ok(period.rightX > calm.rightX, 'wider PERIOD BITES shifts right arrow outward');
    assert.equal(period.leftX + period.buttonSize + period.gapPx, 180);
    assert.equal(period.rightX - period.gapPx, 1260);
  });

  it('docks arrows cleanly to safe outer edges with >=44px touch targets when mobile typography is wide', () => {
    const mobile = computeHeroArrowPlacement({
      containerWidth: 360,
      containerHeight: 300,
      textLeft: 32,
      textRight: 328,
      textCenterY: 150,
      viewportWidth: 360,
      safeTopPx: 8,
      safeBottomPx: 8,
    });
    assert.equal(mobile.buttonSize, 44);
    assert.equal(mobile.dockedToEdges, true);
    assert.equal(mobile.leftX, 8);
    assert.equal(mobile.rightX, 360 - 8 - 44);
    assert.equal(mobile.centerY, 150);
  });

  it('clamps vertical arrow position away from header and bottom dock', () => {
    const clampedTop = computeHeroArrowPlacement({
      containerWidth: 1280,
      containerHeight: 720,
      textLeft: 200,
      textRight: 1080,
      textCenterY: 20,
      viewportWidth: 1280,
      safeTopPx: 76,
      safeBottomPx: 200,
    });
    assert.equal(clampedTop.centerY, 76 + clampedTop.buttonSize / 2);
  });

  it('recognizes horizontal swipes/drags while ignoring vertical scroll and short taps', () => {
    assert.equal(isHorizontalSwipeGesture(64, 12, 44), true);
    assert.equal(isHorizontalSwipeGesture(-70, -10, 56), true);
    assert.equal(isHorizontalSwipeGesture(25, 2, 44), false);
    assert.equal(isHorizontalSwipeGesture(60, 58, 44), false);
    assert.equal(isHorizontalSwipeGesture(5, 110, 44), false);
  });
});


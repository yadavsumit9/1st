import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clientToCanvasNdc,
  computeDesktopDiscoveryFraming,
  computeDesktopDiscoveryPlacement,
  computeDesktopHeroFraming,
  computeDesktopViewportFactor,
  computeExplorerTurntablePlacement,
  computeStoryPanelPlacement,
} from './desktopScale';
import { TARGET_JAR_WORLD_HEIGHT } from './jarNormalization';

test('clientToCanvasNdc maps canvas corners and center accurately with non-zero rect offset', () => {
  const rect = { left: 20, top: 10, width: 1280, height: 720 };

  const center = clientToCanvasNdc(20 + 640, 10 + 360, rect);
  assert.equal(center.x, 0);
  assert.equal(center.y, 0);

  const topLeft = clientToCanvasNdc(20, 10, rect);
  assert.equal(topLeft.x, -1);
  assert.equal(topLeft.y, 1);

  const bottomRight = clientToCanvasNdc(20 + 1280, 10 + 720, rect);
  assert.equal(bottomRight.x, 1);
  assert.equal(bottomRight.y, -1);
});

test('computeDesktopViewportFactor scales smoothly across all target desktop viewports without shrinking below readable bounds', () => {
  const f1024 = computeDesktopViewportFactor(1024, 768);
  const f1280 = computeDesktopViewportFactor(1280, 720);
  const f1366 = computeDesktopViewportFactor(1366, 768);
  const f1440 = computeDesktopViewportFactor(1440, 900);
  const f1920 = computeDesktopViewportFactor(1920, 1080);
  const f2560 = computeDesktopViewportFactor(2560, 1440);

  for (const f of [f1024, f1280, f1366, f1440, f1920, f2560]) {
    assert.ok(f >= 0.74 && f <= 0.84, `factor ${f} should stay inside [0.74, 0.84]`);
  }

  // Shorter laptops get tighter scale than taller desktop monitors
  assert.ok(f1280 < f1440);
  assert.ok(f1440 < f1920);
  // Ultrawide caps cleanly at 0.84
  assert.equal(f2560, 0.84);
});

test('computeDesktopHeroFraming lifts jars on 1280x720 and keeps secondary jar proportional and clear of right controls', () => {
  const laptop = computeDesktopHeroFraming(1280, 720);
  const desktop = computeDesktopHeroFraming(1440, 900);
  const wide = computeDesktopHeroFraming(1920, 1080);

  // Active scale is reduced ~20% from the previous oversized 0.96
  assert.ok(laptop.activeScale >= 0.70 && laptop.activeScale <= 0.76);
  assert.ok(desktop.activeScale >= 0.74 && desktop.activeScale <= 0.80);
  assert.ok(wide.activeScale >= 0.78 && wide.activeScale <= 0.82);

  // Shorter 720px screen gets higher vertical lift to keep clear breathing room above Hero bottom dock
  assert.ok(laptop.activeY > desktop.activeY);
  assert.ok(laptop.secondaryScale < laptop.activeScale);
  assert.ok(laptop.secondaryX >= 0.22 && laptop.secondaryX <= 0.31);
});

test('computeDesktopDiscoveryFraming keeps Discovery jar comfortably scaled across laptops and large monitors', () => {
  const laptop = computeDesktopDiscoveryFraming(1280, 720);
  const wide = computeDesktopDiscoveryFraming(1920, 1080);

  assert.ok(laptop.scale >= 0.62 && laptop.scale <= 0.70);
  assert.ok(wide.scale >= 0.70 && wide.scale <= 0.76);
  assert.ok(laptop.scale < wide.scale);
});

test('computeDesktopDiscoveryPlacement centers jar strictly inside measured center zone clear of bottom controls across 768p and 1080p', () => {
  const slot768 = {
    x: 0,
    y: 0.02,
    heightRatio: 520 / 768,
    bottomEdgeNdc: 0.02 - 520 / 768,
    visible: true,
  };
  const placed768 = computeDesktopDiscoveryPlacement({
    slot: slot768,
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
    viewportHeight: 768,
  });

  const dist = 8.6 - 0.22;
  const visibleWorldH = 2 * Math.tan((30 * Math.PI) / 360) * dist;
  const halfH768 = (TARGET_JAR_WORLD_HEIGHT * placed768.scale) / visibleWorldH;
  assert.equal(placed768.x, 0);
  assert.ok(
    placed768.y - halfH768 > slot768.bottomEdgeNdc,
    'Jar base must stay strictly above bottom edge of discovery-center-zone on 1366x768',
  );
  assert.ok(
    placed768.y + halfH768 < slot768.y + slot768.heightRatio,
    'Jar cap must stay strictly below top edge of discovery-center-zone on 1366x768',
  );

  const slot1080 = {
    x: 0,
    y: 0.01,
    heightRatio: 740 / 1080,
    bottomEdgeNdc: 0.01 - 740 / 1080,
    visible: true,
  };
  const placed1080 = computeDesktopDiscoveryPlacement({
    slot: slot1080,
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
    viewportHeight: 1080,
  });
  const halfH1080 = (TARGET_JAR_WORLD_HEIGHT * placed1080.scale) / visibleWorldH;
  assert.ok(
    placed1080.y - halfH1080 > slot1080.bottomEdgeNdc,
    'Jar base must stay strictly above bottom edge of discovery-center-zone on 1920x1080',
  );
  assert.ok(placed1080.scale >= 0.56 && placed1080.scale <= 0.76);
});

test('computeExplorerTurntablePlacement seats jar base squarely on turntable shadow across desktop heights', () => {
  // Simulate 1280×720 where [data-explorer-slot] is 320px tall centered slightly below middle
  const slot1280 = {
    x: 0,
    y: -0.02,
    heightRatio: 320 / 720,
    bottomEdgeNdc: -0.02 - 320 / 720,
    visible: true,
  };
  const placed1280 = computeExplorerTurntablePlacement({
    slot: slot1280,
    isMobile: false,
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
  });

  // Verify jar top stays comfortably below the top edge of [data-explorer-slot] (zero collision with heading)
  const dist = 8.6 - 0.32;
  const visibleWorldH = 2 * Math.tan((30 * Math.PI) / 360) * dist;
  const halfH = (TARGET_JAR_WORLD_HEIGHT * placed1280.scale) / visibleWorldH;
  const slotTopNdc = slot1280.y + slot1280.heightRatio;
  const jarTopNdc = placed1280.y + halfH;
  const jarBottomNdc = placed1280.y - halfH;

  assert.ok(jarTopNdc < slotTopNdc, 'Jar top must remain inside explorer slot below section heading');
  assert.ok(
    jarBottomNdc > slot1280.bottomEdgeNdc && jarBottomNdc < slot1280.y,
    'Jar bottom must rest on turntable disc in lower third of slot',
  );
  assert.ok(placed1280.scale >= 0.52 && placed1280.scale <= 0.68);
});

test('computeStoryPanelPlacement scales jar cleanly to panel height on both desktop and mobile', () => {
  const desktopSlot = {
    x: 0.42,
    y: 0.02,
    heightRatio: 400 / 720,
    bottomEdgeNdc: 0.02 - 400 / 720,
    visible: true,
  };
  const placedDesktop = computeStoryPanelPlacement({
    slot: desktopSlot,
    isMobile: false,
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
  });
  assert.equal(placedDesktop.x, 0.42);
  assert.ok(placedDesktop.scale >= 0.54 && placedDesktop.scale <= 0.76);

  const mobileSlot = {
    x: 0,
    y: 0,
    heightRatio: 345 / 844,
    bottomEdgeNdc: -345 / 844,
    visible: true,
  };
  const placedMobile = computeStoryPanelPlacement({
    slot: mobileSlot,
    isMobile: true,
    jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
  });
  assert.ok(placedMobile.scale >= 0.42 && placedMobile.scale <= 0.54);
});

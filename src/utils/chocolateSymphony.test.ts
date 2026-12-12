import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHOCOLATE_DROPLETS,
  CHOCOLATE_PIECES,
  DISCOVERY_EDITORIAL_POINTS,
  computeChocolateSymphonyState,
  computeClampedChocolateDimensions,
  computeSectionLocalProgress,
} from './chocolateSymphony';

test('section local progress centers cleanly at 0.5 when section aligns with viewport center', () => {
  const pCenter = computeSectionLocalProgress(-30, 960, 900);
  assert.ok(Math.abs(pCenter - 0.5) < 0.001);

  const pAbove = computeSectionLocalProgress(1600, 960, 900);
  assert.equal(pAbove, 0);

  const pBelow = computeSectionLocalProgress(-1900, 960, 900);
  assert.equal(pBelow, 1);
});

test('choreography progresses deterministically through 5 boundary-safe phases (arrival -> burst -> rest -> clearance -> departure) and reverses identically', () => {
  const hiddenStart = computeChocolateSymphonyState(0.0, false);
  assert.equal(hiddenStart.visible, false);
  assert.equal(hiddenStart.rearSplashOpacity, 0);
  assert.equal(hiddenStart.frontRibbonOpacity, 0);

  // Phase A — Arrival: strictly hidden while jar approaches Zone B (prevents top-edge clipping)
  const arrival = computeChocolateSymphonyState(0.12, false);
  assert.equal(arrival.phase, 'arrival');
  assert.equal(arrival.visible, false);
  assert.equal(arrival.rearSplashOpacity, 0);
  assert.equal(arrival.frontRibbonOpacity, 0);

  // Phase B — Reveal / Burst: viscous rear splash unfolds behind jar, pieces & ribbon follow
  const burst = computeChocolateSymphonyState(0.32, false);
  assert.equal(burst.phase, 'burst');
  assert.equal(burst.visible, true);
  assert.ok(burst.rearSplashOpacity > 0.8);
  assert.ok(burst.pieceSpread > 0.4 && burst.pieceSpread < 1);
  assert.ok(burst.frontRibbonOpacity > 0);

  // Phase C — Rest: full sculptural composition strictly inside Zone B
  const rest = computeChocolateSymphonyState(0.52, false);
  assert.equal(rest.phase, 'rest');
  assert.equal(rest.rearSplashOpacity, 1);
  assert.equal(rest.pieceSpread, 1);
  assert.equal(rest.frontRibbonClipRight, 0);
  assert.equal(rest.idleEnabled, true);

  // Phase D — Ordered Clearance: foreground ribbon clears FIRST, rear splash recedes LAST
  const clearance = computeChocolateSymphonyState(0.7, false);
  assert.equal(clearance.phase, 'clearance');
  assert.ok(clearance.frontRibbonOpacity < clearance.rearSplashOpacity);
  assert.ok(clearance.pieceSpread < rest.pieceSpread);
  assert.ok(clearance.rearSplashOpacity < rest.rearSplashOpacity);

  // Phase E — Departure: completely hidden before crossing section boundary into Ritual
  const depart = computeChocolateSymphonyState(0.86, false);
  assert.equal(depart.phase, 'departure');
  assert.equal(depart.visible, false);
  assert.equal(depart.rearSplashOpacity, 0);
  assert.equal(depart.frontRibbonOpacity, 0);
  assert.equal(depart.pieceOpacity, 0);

  const hiddenEnd = computeChocolateSymphonyState(1.0, false);
  assert.equal(hiddenEnd.visible, false);
  assert.equal(hiddenEnd.rearSplashOpacity, 0);
  assert.equal(hiddenEnd.pieceOpacity, 0);

  // Reverse scroll determinism: evaluating 0.32 and 0.70 again produces identical numbers
  assert.deepEqual(computeChocolateSymphonyState(0.32, false), burst);
  assert.deepEqual(computeChocolateSymphonyState(0.7, false), clearance);
});

test('reduced-motion mode renders static full resting composition with idle disabled', () => {
  const reduced = computeChocolateSymphonyState(0.5, true);
  assert.equal(reduced.visible, true);
  assert.equal(reduced.idleEnabled, false);
  assert.equal(reduced.rearSplashScaleX, 1);
  assert.equal(reduced.pieceSpread, 1);
  assert.equal(reduced.frontRibbonClipRight, 0);

  const reducedHidden = computeChocolateSymphonyState(0.0, true);
  assert.equal(reducedHidden.visible, false);
});

test('clamped dimensions respect central exclusion zones while staying bold around product bounds', () => {
  const dims = computeClampedChocolateDimensions({
    bottleWidthPx: 150,
    bottleHeightPx: 370,
    centerZoneWidthPx: 640,
    centerZoneHeightPx: 560,
  });

  // Never exceeds central zone exclusion width
  assert.ok(dims.splashWidthPx <= 640 * 0.95);
  // Stays bold relative to bottle silhouette (> 1.8x width, > 1.0x height)
  assert.ok(dims.splashWidthPx >= 150 * 1.8);
  assert.ok(dims.splashHeightPx >= 370 * 1.0);
  assert.ok(dims.orbitRadiusX < 640 * 0.5);
});

test('preserves exact four editorial points and art-directed piece & droplet budgets', () => {
  assert.equal(DISCOVERY_EDITORIAL_POINTS.length, 4);
  assert.deepEqual(
    DISCOVERY_EDITORIAL_POINTS.map((p) => `${p.number} — ${p.title}`),
    [
      '01 — Dark chocolate.',
      '02 — Everyday moments.',
      '03 — Made for you.',
      '04 — HappiMe India.',
    ],
  );
  assert.ok(CHOCOLATE_PIECES.length >= 4 && CHOCOLATE_PIECES.length <= 6);
  assert.ok(CHOCOLATE_DROPLETS.length >= 6 && CHOCOLATE_DROPLETS.length <= 12);
  const mobilePieces = CHOCOLATE_PIECES.filter((p) => p.showOnMobile);
  assert.ok(mobilePieces.length >= 2 && mobilePieces.length <= 3);
});

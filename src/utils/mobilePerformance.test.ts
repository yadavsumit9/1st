import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAdaptiveQualityState,
  getMobileRenderProfile,
  recordFrameSample,
  selectInitialQualityTier,
} from './mobilePerformance';

test('adaptive quality downgrades smoothly under sustained slow frames and respects cooldown', () => {
  let state = createAdaptiveQualityState('high');
  let now = 1000;

  // Isolated spike should not immediately downgrade
  state = recordFrameSample(state, 55, now);
  assert.equal(state.tier, 'high');

  // Sustained slow frames downgrade high -> balanced
  for (let i = 0; i < 16; i++) {
    now += 40;
    state = recordFrameSample(state, 40, now);
  }
  assert.equal(state.tier, 'balanced');

  // During cooldown (< 2200ms) it does not oscillate immediately to lightweight
  for (let i = 0; i < 12; i++) {
    now += 40;
    state = recordFrameSample(state, 42, now);
  }
  assert.equal(state.tier, 'balanced');

  // After cooldown passes, sustained slow frames step to lightweight
  now += 2400;
  for (let i = 0; i < 12; i++) {
    now += 40;
    state = recordFrameSample(state, 42, now);
  }
  assert.equal(state.tier, 'lightweight');
});

test('adaptive quality recovers back toward balanced and high when frames stay fast', () => {
  let state = createAdaptiveQualityState('lightweight');
  let now = 5000;

  for (let i = 0; i < 34; i++) {
    now += 16;
    state = recordFrameSample(state, 15, now);
  }
  assert.equal(state.tier, 'balanced');

  now += 2400;
  for (let i = 0; i < 34; i++) {
    now += 16;
    state = recordFrameSample(state, 14, now);
  }
  assert.equal(state.tier, 'high');
});

test('render profile locks desktop settings and caps mobile DPR cleanly', () => {
  const desktop = getMobileRenderProfile({
    tier: 'lightweight',
    devicePixelRatio: 3,
    isMobile: false,
    isSoft: false,
  });
  assert.equal(desktop.pixelRatio, 2);
  assert.equal(desktop.transmissionResolutionScale, 1.0);

  const mobileHigh = getMobileRenderProfile({
    tier: 'high',
    devicePixelRatio: 3,
    isMobile: true,
    isSoft: false,
  });
  assert.equal(mobileHigh.pixelRatio, 1.5);
  assert.equal(mobileHigh.transmissionResolutionScale, 0.85);

  const mobileBalanced = getMobileRenderProfile({
    tier: 'balanced',
    devicePixelRatio: 3,
    isMobile: true,
    isSoft: false,
  });
  assert.equal(mobileBalanced.pixelRatio, 1.25);
  assert.equal(mobileBalanced.transmissionResolutionScale, 0.68);

  const mobileLight = getMobileRenderProfile({
    tier: 'lightweight',
    devicePixelRatio: 3,
    isMobile: true,
    isSoft: false,
  });
  assert.equal(mobileLight.pixelRatio, 1);
  assert.equal(mobileLight.enableIdleChocolateFloat, false);
});

test('selectInitialQualityTier detects low-end mobile, mid-tier mobile, and locks desktop to high', () => {
  // Desktop always locked to high regardless of hints
  assert.equal(
    selectInitialQualityTier({
      isMobile: false,
      isSoft: true,
      hardwareConcurrency: 2,
      deviceMemory: 2,
      saveData: true,
    }),
    'high',
  );

  // Save-Data mobile starts lightweight
  assert.equal(
    selectInitialQualityTier({
      isMobile: true,
      isSoft: false,
      hardwareConcurrency: 8,
      deviceMemory: 8,
      saveData: true,
    }),
    'lightweight',
  );

  // Low-RAM or dual-core mobile starts lightweight
  assert.equal(
    selectInitialQualityTier({
      isMobile: true,
      isSoft: false,
      hardwareConcurrency: 4,
      deviceMemory: 2,
    }),
    'lightweight',
  );

  // Mid-tier or software-WebGL mobile starts balanced
  assert.equal(
    selectInitialQualityTier({
      isMobile: true,
      isSoft: false,
      hardwareConcurrency: 4,
      deviceMemory: 4,
    }),
    'balanced',
  );

  // Flagship mobile starts high
  assert.equal(
    selectInitialQualityTier({
      isMobile: true,
      isSoft: false,
      hardwareConcurrency: 8,
      deviceMemory: 8,
      saveData: false,
    }),
    'high',
  );
});

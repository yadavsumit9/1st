import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCollisionFreeDiscoveryTransition,
  computeStageState,
  type BottleTransform,
  type SectionMetrics,
} from './stageChoreography';

const MOCK_SECTIONS: SectionMetrics[] = [
  { id: 'hero', top: 0, height: 900 },
  { id: 'story', top: 900, height: 900 },
  { id: 'ingredients', top: 1800, height: 960 },
  { id: 'explorer', top: 2760, height: 900 },
  { id: 'collection', top: 3660, height: 980 },
  { id: 'finale', top: 4640, height: 920 },
  { id: 'craft', top: 5560, height: 900 },
];

test('hero centers active bottle in foreground with recessed secondary bottle beside it', () => {
  const state = computeStageState({
    scrollY: 0,
    viewportHeight: 900,
    sections: MOCK_SECTIONS,
    isMobile: false,
  });
  assert.equal(state.activeScene, 'hero');
  assert.equal(state.activeBottle.opacity, 1);
  assert.ok(Math.abs(state.activeBottle.x) < 0.05);
  assert.ok(state.activeBottle.scale > state.secondaryBottle.scale);
  assert.ok(state.activeBottle.z > state.secondaryBottle.z);
  assert.ok(state.secondaryBottle.opacity > 0.8);
});

test('travelling bottle transitions hero center -> story right -> ingredients center, reversibly', () => {
  const storyState = computeStageState({
    scrollY: 900,
    viewportHeight: 900,
    sections: MOCK_SECTIONS,
    isMobile: false,
  });
  assert.equal(storyState.activeScene, 'story');
  assert.ok(storyState.activeBottle.x > 0.35);

  const ingredientsState = computeStageState({
    scrollY: 1830,
    viewportHeight: 900,
    sections: MOCK_SECTIONS,
    isMobile: false,
  });
  assert.equal(ingredientsState.activeScene, 'ingredients');
  assert.ok(Math.abs(ingredientsState.activeBottle.x) < 0.05);

  // Scrolling back up returns identically to hero
  const reversedHero = computeStageState({
    scrollY: 0,
    viewportHeight: 900,
    sections: MOCK_SECTIONS,
    isMobile: false,
  });
  assert.equal(reversedHero.activeScene, 'hero');
  assert.ok(reversedHero.secondaryBottle.opacity > 0.8);
});

test('ingredient burst progresses smoothly between ingredients and explorer', () => {
  const seated = computeStageState({
    scrollY: 1750,
    viewportHeight: 900,
    sections: MOCK_SECTIONS,
    isMobile: false,
  });
  assert.equal(seated.ingredientBurstProgress, 0);

  const midBurst = computeStageState({
    scrollY: 2380,
    viewportHeight: 900,
    sections: MOCK_SECTIONS,
    isMobile: false,
  });
  assert.ok(midBurst.ingredientBurstProgress > 0.2 && midBurst.ingredientBurstProgress < 1);

  const reduced = computeStageState({
    scrollY: 2380,
    viewportHeight: 900,
    sections: MOCK_SECTIONS,
    isMobile: false,
    reducedMotion: true,
  });
  assert.equal(reduced.ingredientBurstProgress, 0);
});

test('Product Family Showcase anchors travelling jar with interactive format focus poise and hands off cleanly to collection', () => {
  const showcaseSections: SectionMetrics[] = [
    { id: 'hero', top: 0, height: 900 },
    { id: 'story', top: 900, height: 900 },
    { id: 'ingredients', top: 1800, height: 960 },
    { id: 'explorer', top: 2760, height: 860 },
    { id: 'collection', top: 3620, height: 980 },
    { id: 'finale', top: 4600, height: 920 },
    { id: 'craft', top: 5520, height: 900 },
  ];

  const familyRest = computeStageState({
    scrollY: 2740,
    viewportHeight: 900,
    sections: showcaseSections,
    isMobile: false,
    explorerAnchor: { x: 0.28, y: 0.0, scale: 0.72, visible: true, heightRatio: 0.56, bottomEdgeNdc: -0.56 },
    familyFocusedFormat: null,
  });
  assert.equal(familyRest.activeScene, 'explorer');
  assert.equal(familyRest.explorerActive, true);
  assert.equal(familyRest.activeBottle.opacity, 1);

  const familyJarFocus = computeStageState({
    scrollY: 2740,
    viewportHeight: 900,
    sections: showcaseSections,
    isMobile: false,
    explorerAnchor: { x: 0.28, y: 0.0, scale: 0.72, visible: true, heightRatio: 0.56, bottomEdgeNdc: -0.56 },
    familyFocusedFormat: 'jar',
  });
  assert.ok(familyJarFocus.activeBottle.scale > familyRest.activeBottle.scale);
  assert.ok(familyJarFocus.activeBottle.z > familyRest.activeBottle.z);

  const collectionState = computeStageState({
    scrollY: 3680,
    viewportHeight: 900,
    sections: showcaseSections,
    isMobile: false,
    collectionAnchor: { x: -0.32, y: 0.05, scale: 0.84, visible: true },
  });
  assert.equal(collectionState.activeScene, 'collection');
  assert.equal(collectionState.activeBottle.opacity, 0);
  assert.equal(collectionState.collectionHandoffAlpha, 1);

  const craftAtEndState = computeStageState({
    scrollY: 5520,
    viewportHeight: 900,
    sections: showcaseSections,
    isMobile: false,
  });
  assert.equal(craftAtEndState.activeScene, 'craft');
  assert.equal(craftAtEndState.activeBottle.opacity, 0);
});

test('tall collection section completes handoff cleanly as soon as collection top enters viewport', () => {
  const tallSections: SectionMetrics[] = [
    { id: 'hero', top: 0, height: 900 },
    { id: 'story', top: 900, height: 660 },
    { id: 'ingredients', top: 1560, height: 820 },
    { id: 'explorer', top: 2380, height: 860 },
    { id: 'collection', top: 3240, height: 1420 },
    { id: 'finale', top: 4660, height: 760 },
    { id: 'craft', top: 5420, height: 1100 },
  ];

  const atCollectionTop = computeStageState({
    scrollY: 3240,
    viewportHeight: 900,
    viewportWidth: 1440,
    sections: tallSections,
    isMobile: false,
    collectionAnchor: { x: -0.32, y: 0.05, scale: 0.8, visible: true },
  });

  assert.equal(atCollectionTop.activeBottle.opacity, 0);
  assert.equal(atCollectionTop.collectionHandoffAlpha, 1);
});

test('mobile travelling jar stays continuously visible through Hero -> Story -> Discovery -> 360 Studio and hands off cleanly to Collection reversibly', () => {
  const mobileSections: SectionMetrics[] = [
    { id: 'hero', top: 0, height: 844, anchorCenterY: 220 },
    { id: 'story', top: 844, height: 920, anchorCenterY: 1180 },
    { id: 'ingredients', top: 1764, height: 1020, anchorCenterY: 2040 },
    { id: 'explorer', top: 2784, height: 1080, anchorCenterY: 3140 },
    { id: 'collection', top: 3864, height: 1680, anchorCenterY: 4220 },
    { id: 'finale', top: 5544, height: 760 },
    { id: 'craft', top: 6304, height: 1200 },
  ];

  // Mid-marquee transit between Hero and Story -> jar remains fully visible (opacity = 1)
  const marqueeTransit = computeStageState({
    scrollY: 320,
    viewportHeight: 844,
    viewportWidth: 390,
    sections: mobileSections,
    isMobile: true,
    heroAnchor: { x: 0, y: 0.4, scale: 0.65, visible: true, heightRatio: 0.34, bottomEdgeNdc: 0.06 },
    storyAnchor: { x: 0, y: -0.4, scale: 0.7, visible: true, heightRatio: 0.38, bottomEdgeNdc: -0.78 },
  });
  assert.equal(marqueeTransit.activeBottle.opacity, 1);

  // Story panel arrival -> visible & centered
  const storyState = computeStageState({
    scrollY: 758,
    viewportHeight: 844,
    viewportWidth: 390,
    sections: mobileSections,
    isMobile: true,
    storyAnchor: { x: 0, y: 0.02, scale: 0.72, visible: true, heightRatio: 0.38, bottomEdgeNdc: -0.36 },
  });
  assert.equal(storyState.activeBottle.opacity, 1);
  assert.equal(storyState.activeBottle.x, 0);

  // Discovery chocolate arena arrival -> visible & centered
  const discoveryState = computeStageState({
    scrollY: 1618,
    viewportHeight: 844,
    viewportWidth: 390,
    sections: mobileSections,
    isMobile: true,
    discoveryAnchor: { x: 0, y: 0.0, scale: 0.7, visible: true, heightRatio: 0.36, bottomEdgeNdc: -0.36 },
  });
  assert.equal(discoveryState.activeBottle.opacity, 1);
  assert.equal(discoveryState.activeBottle.x, 0);

  // Product Family Showcase arrival -> visible & positioned in dedicated mobile jar slot
  const familyMobileState = computeStageState({
    scrollY: 2718,
    viewportHeight: 844,
    viewportWidth: 390,
    sections: mobileSections,
    isMobile: true,
    explorerAnchor: { x: 0.14, y: 0.02, scale: 0.64, visible: true, heightRatio: 0.34, bottomEdgeNdc: -0.32 },
    familyFocusedFormat: null,
  });
  assert.equal(familyMobileState.activeBottle.opacity, 1);
  assert.ok(familyMobileState.activeBottle.x > 0);

  // Collection landing -> seamless handoff (zero duplicate jar)
  const collectionState = computeStageState({
    scrollY: 3864,
    viewportHeight: 844,
    viewportWidth: 390,
    sections: mobileSections,
    isMobile: true,
    collectionAnchor: { x: 0, y: 0.05, scale: 0.68, visible: true, heightRatio: 0.35, bottomEdgeNdc: -0.3 },
  });
  assert.equal(collectionState.activeBottle.opacity, 0);
  assert.equal(collectionState.collectionHandoffAlpha, 1);

  // Reversing back to scrollY = 0 restores full Hero twin-jar state
  const reversedHero = computeStageState({
    scrollY: 0,
    viewportHeight: 844,
    viewportWidth: 390,
    sections: mobileSections,
    isMobile: true,
    heroAnchor: { x: 0, y: 0.42, scale: 0.65, visible: true, heightRatio: 0.34, bottomEdgeNdc: 0.08 },
  });
  assert.equal(reversedHero.activeScene, 'hero');
  assert.equal(reversedHero.activeBottle.opacity, 1);
  assert.ok(reversedHero.secondaryBottle.opacity > 0.85);
});

test('desktop Story -> Discovery travel path routes through open right channel clear of Zone A and 03 column', () => {
  const fromStory: BottleTransform = {
    x: 0.44,
    y: 0.55,
    z: 0.24,
    scale: 0.68,
    rotX: 0.03,
    rotY: 0.46,
    rotZ: -0.04,
    opacity: 1,
  };
  const toDiscovery: BottleTransform = {
    x: 0.0,
    y: -0.55,
    z: 0.22,
    scale: 0.66,
    rotX: 0.02,
    rotY: -0.18,
    rotZ: 0.02,
    opacity: 1,
  };
  const headerAnchor = {
    x: 0,
    y: 0.0,
    scale: 0.5,
    visible: true,
    topEdgeNdc: 0.16,
    bottomEdgeNdc: -0.16,
    rightEdgeNdc: 0.27,
    leftEdgeNdc: -0.27,
  };
  const rightColAnchor = {
    x: 0.78,
    y: -0.45,
    scale: 0.5,
    visible: true,
    leftEdgeNdc: 0.6,
    rightEdgeNdc: 0.94,
  };

  // While crossing Zone A vertical band (t = 0.25..0.60), jar stays strictly between Zone A and right column 03
  for (const t of [0.25, 0.4, 0.55]) {
    const step = computeCollisionFreeDiscoveryTransition({
      direction: 'story-to-discovery',
      from: fromStory,
      to: toDiscovery,
      t,
      isMobile: false,
      viewportWidth: 1366,
      viewportHeight: 768,
      headerAnchor,
      rightColAnchor,
    });
    assert.equal(step.opacity, 1);
    assert.ok(
      step.x > headerAnchor.rightEdgeNdc + 0.12,
      `Expected jar x (${step.x}) to stay clear right of Zone A (${headerAnchor.rightEdgeNdc}) at t=${t}`,
    );
    assert.ok(
      step.x < rightColAnchor.leftEdgeNdc - 0.12,
      `Expected jar x (${step.x}) to stay clear left of 03 column (${rightColAnchor.leftEdgeNdc}) at t=${t}`,
    );
  }

  // Exact endpoints & reverse determinism
  const end = computeCollisionFreeDiscoveryTransition({
    direction: 'story-to-discovery',
    from: fromStory,
    to: toDiscovery,
    t: 1,
    isMobile: false,
    viewportWidth: 1366,
    viewportHeight: 768,
    headerAnchor,
    rightColAnchor,
  });
  assert.equal(end.x, 0);
  assert.deepEqual(
    computeCollisionFreeDiscoveryTransition({
      direction: 'story-to-discovery',
      from: fromStory,
      to: toDiscovery,
      t: 0.45,
      isMobile: false,
      viewportWidth: 1366,
      viewportHeight: 768,
      headerAnchor,
      rightColAnchor,
    }),
    computeCollisionFreeDiscoveryTransition({
      direction: 'story-to-discovery',
      from: fromStory,
      to: toDiscovery,
      t: 0.45,
      isMobile: false,
      viewportWidth: 1366,
      viewportHeight: 768,
      headerAnchor,
      rightColAnchor,
    }),
  );
});

test('desktop Discovery -> Ritual travel path sweeps through open right channel clear of Zone C and 04 column', () => {
  const fromDiscovery: BottleTransform = {
    x: 0.0,
    y: 0.6,
    z: 0.22,
    scale: 0.66,
    rotX: 0.02,
    rotY: -0.18,
    rotZ: 0.02,
    opacity: 1,
  };
  const toRitual: BottleTransform = {
    x: 0.16,
    y: -0.6,
    z: 0.18,
    scale: 0.62,
    rotX: 0.02,
    rotY: 0.16,
    rotZ: -0.015,
    opacity: 1,
  };
  const controlsAnchor = {
    x: 0,
    y: 0.05,
    scale: 0.4,
    visible: true,
    topEdgeNdc: 0.2,
    bottomEdgeNdc: -0.1,
    rightEdgeNdc: 0.26,
    leftEdgeNdc: -0.26,
  };
  const rightColAnchor = {
    x: 0.78,
    y: 0.5,
    scale: 0.5,
    visible: true,
    leftEdgeNdc: 0.6,
    rightEdgeNdc: 0.94,
  };

  // Mid-exit (t = 0.35..0.70) holds inside the open right channel between Zone C and 04 HappiMe India.
  for (const t of [0.35, 0.5, 0.65]) {
    const step = computeCollisionFreeDiscoveryTransition({
      direction: 'discovery-to-ritual',
      from: fromDiscovery,
      to: toRitual,
      t,
      isMobile: false,
      viewportWidth: 1366,
      viewportHeight: 768,
      controlsAnchor,
      rightColAnchor,
    });
    assert.equal(step.opacity, 1);
    assert.ok(
      step.x > controlsAnchor.rightEdgeNdc + 0.12,
      `Expected jar x (${step.x}) to stay clear right of Zone C (${controlsAnchor.rightEdgeNdc}) at t=${t}`,
    );
    assert.ok(
      step.x < rightColAnchor.leftEdgeNdc - 0.12,
      `Expected jar x (${step.x}) to stay clear left of 04 column (${rightColAnchor.leftEdgeNdc}) at t=${t}`,
    );
  }
});

test('mobile Story -> Discovery and Discovery -> Ritual transitions clear full-width text corridors cleanly', () => {
  const fromMobile: BottleTransform = {
    x: 0,
    y: 0.05,
    z: 0.2,
    scale: 0.48,
    rotX: 0.02,
    rotY: 0.2,
    rotZ: 0,
    opacity: 1,
  };
  const toMobile: BottleTransform = {
    x: 0,
    y: 0.04,
    z: 0.16,
    scale: 0.48,
    rotX: 0.02,
    rotY: -0.16,
    rotZ: 0,
    opacity: 1,
  };

  // Still fully visible inside departing mobile stage
  const startStep = computeCollisionFreeDiscoveryTransition({
    direction: 'story-to-discovery',
    from: fromMobile,
    to: toMobile,
    t: 0.15,
    isMobile: true,
    viewportWidth: 390,
    viewportHeight: 844,
  });
  assert.equal(startStep.opacity, 1);

  // Completely clear while scrolling over full-width mobile headline/selector/info-points band
  const midCorridor = computeCollisionFreeDiscoveryTransition({
    direction: 'discovery-to-ritual',
    from: fromMobile,
    to: toMobile,
    t: 0.5,
    isMobile: true,
    viewportWidth: 390,
    viewportHeight: 844,
  });
  assert.equal(midCorridor.opacity, 0);

  // Fully visible again once seated inside incoming mobile stage
  const arriveStep = computeCollisionFreeDiscoveryTransition({
    direction: 'discovery-to-ritual',
    from: fromMobile,
    to: toMobile,
    t: 0.85,
    isMobile: true,
    viewportWidth: 390,
    viewportHeight: 844,
  });
  assert.equal(arriveStep.opacity, 1);
});

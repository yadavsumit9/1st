import {
  computeDesktopDiscoveryFraming,
  computeDesktopDiscoveryPlacement,
  computeDesktopHeroFraming,
  computeStoryPanelPlacement,
} from './desktopScale';
import {
  computeMobileDiscoveryPlacement,
  computeMobileHeroPlacement,
} from './mobileChoreography';
import {
  computeCollectionHandoffBlend,
  computeCollectionLandingPlacement,
} from './collectionChoreography';
import {
  computeFamilyFocusEmphasis,
  computeProductFamilyJarPlacement,
  type PackagingFormatId,
} from './productFamilyShowcase';
import { TARGET_JAR_WORLD_HEIGHT } from './jarNormalization';

export type StageSceneId =
  | 'hero'
  | 'story'
  | 'ingredients'
  | 'explorer'
  | 'collection'
  | 'finale'
  | 'craft';

export interface BottleTransform {
  x: number; // Normalized viewport coordinate: -1 (left) to +1 (right)
  y: number; // Normalized viewport coordinate: -1 (bottom) to +1 (top)
  z: number; // World depth offset
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  opacity: number;
}

export interface StageState {
  activeScene: StageSceneId;
  activeBottle: BottleTransform;
  secondaryBottle: BottleTransform;
  ingredientBurstProgress: number; // 0 = seated in orbit, 1 = dispersed outward
  collectionHandoffAlpha: number; // 0 = travelling stage active, 1 = card bottle owns slot
  explorerActive: boolean;
}

export interface SectionMetrics {
  id: StageSceneId;
  top: number;
  height: number;
  /** Optional measured document Y center of the product anchor slot inside this section (used on mobile). */
  anchorCenterY?: number;
}

export interface AnchorNormalized {
  x: number; // -1..1
  y: number; // -1..1
  scale: number;
  visible: boolean;
  heightRatio?: number;
  bottomEdgeNdc?: number;
  topEdgeNdc?: number;
  leftEdgeNdc?: number;
  rightEdgeNdc?: number;
}

function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return (
    u * u * u * p0 +
    3 * u * u * t * p1 +
    3 * u * t * t * p2 +
    t * t * t * p3
  );
}

/**
 * Computes a deterministic, reversible, collision-free foreground travel transform
 * between Product Story -> Chocolate Discovery and Chocolate Discovery -> The HappiMe Ritual.
 *
 * - On desktop: routes the travelling 3D jar through the verified open right-side
 *   corridor beside Zone A ("Happiness comes in bites.") on arrival and beside Zone C
 *   ("Happy Calm/Period Bites" + product selectors) on departure, clearing the left/right
 *   4-point editorial columns and Ritual headline with zero overlap at every progress step.
 * - On mobile: locks the jar cleanly to its dedicated departing/incoming visual stages so
 *   the jar never floats over the full-width mobile headline, selector controls, or 4 info points.
 */
export function computeCollisionFreeDiscoveryTransition(params: {
  direction: 'story-to-discovery' | 'discovery-to-ritual';
  from: BottleTransform;
  to: BottleTransform;
  t: number;
  isMobile: boolean;
  viewportWidth: number;
  viewportHeight: number;
  headerAnchor?: AnchorNormalized | null;
  controlsAnchor?: AnchorNormalized | null;
  rightColAnchor?: AnchorNormalized | null;
  reducedMotion?: boolean;
}): BottleTransform {
  const {
    direction,
    from,
    to,
    t,
    isMobile,
    viewportWidth,
    viewportHeight,
    headerAnchor,
    controlsAnchor,
    rightColAnchor,
    reducedMotion = false,
  } = params;

  const base = lerpTransform(from, to, t);
  if (reducedMotion || t <= 0.0001 || t >= 0.9999) {
    return base;
  }

  // Independent mobile travel path: keep jar seated inside its dedicated visual stage
  // as it exits top / enters bottom, never parking over full-width mobile text or selectors.
  if (isMobile) {
    if (t < 0.5) {
      const fadeOut = 1 - smoothstep(0.24, 0.44, t);
      const liftY = smoothstep(0.0, 0.44, t) * 0.14;
      const subtleShrink = 1 - smoothstep(0.18, 0.44, t) * 0.12;
      return {
        ...from,
        y: from.y + liftY,
        scale: from.scale * subtleShrink,
        opacity: Number((from.opacity * fadeOut).toFixed(4)),
      };
    }
    const fadeIn = smoothstep(0.56, 0.76, t);
    const settleOffsetY = (1 - smoothstep(0.56, 0.92, t)) * -0.12;
    const subtleGrow = 0.88 + smoothstep(0.56, 0.88, t) * 0.12;
    return {
      ...to,
      y: to.y + settleOffsetY,
      scale: to.scale * subtleGrow,
      opacity: Number((to.opacity * fadeIn).toFixed(4)),
    };
  }

  // Desktop collision-free open-channel corridor path:
  // Routes the travelling 3D jar cleanly down the verified open vertical channel
  // between Zone A / Zone C (center) and the Right Editorial Column (03 / 04).
  const safeW = Math.max(1024, viewportWidth || 1440);
  const safeH = Math.max(600, viewportHeight || 900);
  const aspect = safeW / safeH;
  const dist = 8.6 - lerp(from.z, to.z, t);
  const visibleWorldHeight = 2 * Math.tan((30 * Math.PI) / 360) * dist;
  const visibleWorldWidth = visibleWorldHeight * aspect;
  const jarWorldWidth = TARGET_JAR_WORLD_HEIGHT * 0.727;

  // Aerodynamic mid-flight scale trim (~18%) so the jar glides effortlessly through the open channel
  const midFlightEnvelope = Math.sin(Math.PI * t);
  const travelScale = base.scale * (1 - 0.18 * midFlightEnvelope);
  const jarHalfWidthNdc =
    (jarWorldWidth * travelScale) / Math.max(0.5, visibleWorldWidth);
  const jarHalfHeightNdc =
    (TARGET_JAR_WORLD_HEIGHT * travelScale) / Math.max(0.5, visibleWorldHeight);

  // Measure the exact right-column left edge (03 / 04), with conservative fallback
  const rightColLeft =
    typeof rightColAnchor?.leftEdgeNdc === 'number'
      ? Math.max(0.5, Math.min(0.76, rightColAnchor.leftEdgeNdc))
      : 0.58;

  if (direction === 'story-to-discovery') {
    const zoneARight =
      typeof headerAnchor?.rightEdgeNdc === 'number'
        ? Math.min(0.4, Math.max(0.18, headerAnchor.rightEdgeNdc))
        : 0.28;

    // Exact geometric center of the open vertical channel between Zone A and 03 Made for you.
    const minSafeX = zoneARight + jarHalfWidthNdc + 0.025;
    const maxSafeX = rightColLeft - jarHalfWidthNdc - 0.025;
    const channelX =
      minSafeX <= maxSafeX
        ? (minSafeX + maxSafeX) * 0.5
        : Math.min(0.52, (zoneARight + rightColLeft) * 0.5);

    // Smooth vertical descent: stay slightly higher early, then settle cleanly into Zone B center
    const y = cubicBezier(
      from.y,
      lerp(from.y, to.y, 0.24),
      lerp(from.y, to.y, 0.84),
      to.y,
      t,
    );

    // Stay in the open right channel while descending past Zone A, then sweep smoothly inward to Zone B center
    const sweepInward = smoothstep(0.66, 0.96, t);
    let x = lerp(lerp(from.x, channelX, smoothstep(0.02, 0.22, t)), to.x, sweepInward);

    // Live vertical-band guard: if the jar's projected vertical bounds still touch Zone A's band,
    // hold cleanly inside the open channel until Zone A clears above the jar's top edge.
    if (
      typeof headerAnchor?.topEdgeNdc === 'number' &&
      typeof headerAnchor?.bottomEdgeNdc === 'number'
    ) {
      const jarTop = y + jarHalfHeightNdc;
      const jarBottom = y - jarHalfHeightNdc;
      const enteredHeaderBand = smoothstep(
        headerAnchor.topEdgeNdc + 0.14,
        headerAnchor.topEdgeNdc + 0.01,
        jarBottom,
      );
      const stillInHeaderBand =
        1 -
        smoothstep(
          headerAnchor.bottomEdgeNdc - 0.01,
          headerAnchor.bottomEdgeNdc - 0.14,
          jarTop,
        );
      const headerBandWeight = Math.min(enteredHeaderBand, stillInHeaderBand);
      if (headerBandWeight > 0.001) {
        const guardedX = Math.max(x, channelX);
        x = lerp(x, guardedX, headerBandWeight);
      }
    }

    return {
      ...base,
      x: Number(x.toFixed(4)),
      y: Number(y.toFixed(4)),
      scale: Number(travelScale.toFixed(4)),
      rotZ: base.rotZ - 0.045 * midFlightEnvelope,
      opacity: 1,
    };
  }

  // direction === 'discovery-to-ritual':
  // Sweep right from Zone B center into the exact open channel between Zone C (product name & selectors)
  // and 04 HappiMe India., glide cleanly past Zone C & across the section boundary, then curve into Ritual's slot.
  const zoneCRight =
    typeof controlsAnchor?.rightEdgeNdc === 'number'
      ? Math.min(0.4, Math.max(0.16, controlsAnchor.rightEdgeNdc))
      : 0.27;

  const minExitSafeX = zoneCRight + jarHalfWidthNdc + 0.025;
  const maxExitSafeX = rightColLeft - jarHalfWidthNdc - 0.025;
  const exitChannelX =
    minExitSafeX <= maxExitSafeX
      ? (minExitSafeX + maxExitSafeX) * 0.5
      : Math.min(0.54, (zoneCRight + rightColLeft) * 0.5);

  const y = cubicBezier(
    from.y,
    lerp(from.y, to.y, 0.2),
    lerp(from.y, to.y, 0.78),
    to.y,
    t,
  );

  // Move briskly into the open right channel before Zone C rises to meet the jar, hold through mid-flight,
  // then curve smoothly into Ritual's [data-ritual-jar-slot] once Zone C clears above the jar.
  const moveToChannel = smoothstep(0.06, 0.28, t);
  const curveToRitual = smoothstep(0.74, 0.98, t);
  let x = lerp(lerp(from.x, exitChannelX, moveToChannel), to.x, curveToRitual);

  if (
    typeof controlsAnchor?.topEdgeNdc === 'number' &&
    typeof controlsAnchor?.bottomEdgeNdc === 'number'
  ) {
    const jarTop = y + jarHalfHeightNdc;
    const jarBottom = y - jarHalfHeightNdc;
    const enteredControlsBand = smoothstep(
      controlsAnchor.topEdgeNdc + 0.14,
      controlsAnchor.topEdgeNdc + 0.01,
      jarBottom,
    );
    const stillInControlsBand =
      1 -
      smoothstep(
        controlsAnchor.bottomEdgeNdc - 0.01,
        controlsAnchor.bottomEdgeNdc - 0.14,
        jarTop,
      );
    const controlsBandWeight = Math.min(enteredControlsBand, stillInControlsBand);
    if (controlsBandWeight > 0.001) {
      const guardedX = Math.max(x, exitChannelX);
      x = lerp(x, guardedX, controlsBandWeight);
    }
  }

  return {
    ...base,
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    scale: Number(travelScale.toFixed(4)),
    rotZ: base.rotZ + 0.04 * midFlightEnvelope,
    opacity: 1,
  };
}

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpTransform(
  a: BottleTransform,
  b: BottleTransform,
  t: number,
): BottleTransform {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    scale: lerp(a.scale, b.scale, t),
    rotX: lerp(a.rotX, b.rotX, t),
    rotY: lerp(a.rotY, b.rotY, t),
    rotZ: lerp(a.rotZ, b.rotZ, t),
    opacity: lerp(a.opacity, b.opacity, t),
  };
}

interface SceneKeyframe {
  active: BottleTransform;
  secondary: BottleTransform;
}

export function getSceneKeyframes(isMobile: boolean): Record<StageSceneId, SceneKeyframe> {
  if (isMobile) {
    return {
      // Mobile Hero: foreground active jar slightly left of center + recessed secondary jar to its right
      hero: {
        active: { x: -0.14, y: 0.34, z: 0.22, scale: 0.48, rotX: 0.02, rotY: -0.12, rotZ: -0.015, opacity: 1 },
        secondary: { x: 0.36, y: 0.3, z: -0.68, scale: 0.3, rotX: 0.04, rotY: 0.34, rotZ: 0.075, opacity: 0.92 },
      },
      // Mobile Story: continuous travel in front of marquee ribbon into [data-story-product-slot]
      story: {
        active: { x: 0.0, y: 0.08, z: 0.2, scale: 0.48, rotX: 0.03, rotY: 0.38, rotZ: -0.02, opacity: 1 },
        secondary: { x: 0.95, y: 0.12, z: -1.4, scale: 0.28, rotX: 0.05, rotY: 0.72, rotZ: 0.12, opacity: 0 },
      },
      // Mobile Discovery: continuous travel into [data-mobile-discovery-slot] dark chocolate splash
      ingredients: {
        active: { x: 0.0, y: 0.06, z: 0.16, scale: 0.48, rotX: 0.02, rotY: -0.16, rotZ: 0.015, opacity: 1 },
        secondary: { x: 0.95, y: 0.1, z: -1.5, scale: 0.28, rotX: 0.05, rotY: 0.72, rotZ: 0.12, opacity: 0 },
      },
      // Mobile Product Family Showcase: dominant tilted hero jar floating inside [data-family-jar-slot-mobile]
      explorer: {
        active: { x: 0.12, y: 0.0, z: 0.18, scale: 0.5, rotX: 0.035, rotY: -0.11, rotZ: -0.073, opacity: 1 },
        secondary: { x: 0.95, y: 0.1, z: -1.5, scale: 0.28, rotX: 0.05, rotY: 0.72, rotZ: 0.12, opacity: 0 },
      },
      // Mobile Collection: smooth landing handoff into active product card anchor
      collection: {
        active: { x: 0.0, y: 0.0, z: 0.08, scale: 0.48, rotX: 0.0, rotY: 0.0, rotZ: 0.0, opacity: 0 },
        secondary: { x: 0.95, y: 0.1, z: -1.5, scale: 0.28, rotX: 0.05, rotY: 0.72, rotZ: 0.12, opacity: 0 },
      },
      finale: {
        active: { x: 0.0, y: 0.0, z: 0.0, scale: 0.48, rotX: 0, rotY: 0, rotZ: 0, opacity: 0 },
        secondary: { x: 0.95, y: 0.1, z: -1.5, scale: 0.28, rotX: 0, rotY: 0.72, rotZ: 0.12, opacity: 0 },
      },
      craft: {
        active: { x: 0.0, y: 0.0, z: -0.4, scale: 0.48, rotX: 0.05, rotY: 0.6, rotZ: 0.04, opacity: 0 },
        secondary: { x: 0.95, y: 0.1, z: -1.5, scale: 0.28, rotX: 0, rotY: 0.72, rotZ: 0.12, opacity: 0 },
      },
    };
  }

  return {
    // Centered monumental campaign Hero (calibrated to airy ~80%-zoom desktop proportions)
    hero: {
      active: { x: 0.0, y: 0.09, z: 0.34, scale: 0.77, rotX: 0.025, rotY: -0.14, rotZ: -0.02, opacity: 1 },
      secondary: { x: 0.27, y: 0.045, z: -0.92, scale: 0.55, rotX: 0.04, rotY: 0.36, rotZ: 0.085, opacity: 0.94 },
    },
    // Single asymmetric Story — travelling bottle glides to the right showcase frame
    story: {
      active: { x: 0.44, y: -0.02, z: 0.24, scale: 0.72, rotX: 0.035, rotY: 0.46, rotZ: -0.04, opacity: 1 },
      secondary: { x: 1.24, y: -0.08, z: -1.45, scale: 0.46, rotX: 0.05, rotY: 0.75, rotZ: 0.14, opacity: 0 },
    },
    // Immersive Ingredient Universe — travelling bottle glides back to dead center
    ingredients: {
      active: { x: 0.0, y: -0.02, z: 0.22, scale: 0.73, rotX: 0.02, rotY: -0.18, rotZ: 0.02, opacity: 1 },
      secondary: { x: 1.25, y: -0.1, z: -1.5, scale: 0.45, rotX: 0.05, rotY: 0.75, rotZ: 0.14, opacity: 0 },
    },
    // The HappiMe Collection (Floating Product Family Showcase) — dominant slightly tilted hero jar inside [data-family-jar-slot]
    explorer: {
      active: { x: 0.26, y: 0.0, z: 0.2, scale: 0.68, rotX: 0.045, rotY: -0.14, rotZ: -0.094, opacity: 1 },
      secondary: { x: 1.25, y: -0.1, z: -1.5, scale: 0.45, rotX: 0.05, rotY: 0.75, rotZ: 0.14, opacity: 0 },
    },
    // Colour-Blocked Campaign Collection — seamless handoff to active card anchor
    collection: {
      active: { x: -0.35, y: 0.0, z: 0.0, scale: 0.82, rotX: 0.0, rotY: 0.0, rotZ: 0.0, opacity: 0 },
      secondary: { x: 1.25, y: -0.1, z: -1.5, scale: 0.52, rotX: 0.05, rotY: 0.75, rotZ: 0.14, opacity: 0 },
    },
    finale: {
      active: { x: 0.0, y: 0.0, z: 0.0, scale: 0.8, rotX: 0.0, rotY: 0.0, rotZ: 0.0, opacity: 0 },
      secondary: { x: 1.25, y: -0.1, z: -1.5, scale: 0.52, rotX: 0.05, rotY: 0.75, rotZ: 0.14, opacity: 0 },
    },
    craft: {
      active: { x: 0.5, y: -0.04, z: -0.25, scale: 0.86, rotX: 0.06, rotY: 0.82, rotZ: -0.06, opacity: 0 },
      secondary: { x: 1.25, y: -0.1, z: -1.5, scale: 0.52, rotX: 0.05, rotY: 0.75, rotZ: 0.14, opacity: 0 },
    },
  };
}

/**
 * Pure scroll choreography evaluator.
 * Maps document scroll position + ordered section DOM metrics into continuous,
 * reversible 3D transforms for both bottles and seamless Collection handoff.
 */
export function computeStageState(params: {
  scrollY: number;
  viewportHeight: number;
  viewportWidth?: number;
  sections: SectionMetrics[];
  isMobile: boolean;
  heroAnchor?: AnchorNormalized | null;
  storyAnchor?: AnchorNormalized | null;
  discoveryAnchor?: AnchorNormalized | null;
  discoveryHeaderAnchor?: AnchorNormalized | null;
  discoveryControlsAnchor?: AnchorNormalized | null;
  discoveryRightColAnchor?: AnchorNormalized | null;
  explorerAnchor?: AnchorNormalized | null;
  collectionAnchor?: AnchorNormalized | null;
  familyFocusedFormat?: PackagingFormatId | null;
  reducedMotion?: boolean;
}): StageState {
  const {
    scrollY,
    viewportHeight,
    viewportWidth = 1440,
    sections,
    isMobile,
    heroAnchor,
    storyAnchor,
    discoveryAnchor,
    discoveryHeaderAnchor = null,
    discoveryControlsAnchor = null,
    discoveryRightColAnchor = null,
    explorerAnchor,
    collectionAnchor,
    familyFocusedFormat = null,
    reducedMotion = false,
  } = params;

  const keyframes = getSceneKeyframes(isMobile);

  // Apply viewport-responsive desktop Hero & Discovery framing (1024×768..2560×1440)
  if (!isMobile) {
    const heroFrame = computeDesktopHeroFraming(viewportWidth, viewportHeight);
    keyframes.hero.active = {
      ...keyframes.hero.active,
      y: heroFrame.activeY,
      scale: heroFrame.activeScale,
    };
    keyframes.hero.secondary = {
      ...keyframes.hero.secondary,
      x: heroFrame.secondaryX,
      y: heroFrame.secondaryY,
      scale: heroFrame.secondaryScale,
    };

    const discoveryFrame = computeDesktopDiscoveryFraming(viewportWidth, viewportHeight);
    keyframes.ingredients.active = {
      ...keyframes.ingredients.active,
      y: discoveryFrame.y,
      scale: discoveryFrame.scale,
    };
  } else if (
    heroAnchor &&
    typeof heroAnchor.heightRatio === 'number' &&
    typeof heroAnchor.bottomEdgeNdc === 'number'
  ) {
    const heroPlaced = computeMobileHeroPlacement({
      slot: {
        x: heroAnchor.x,
        y: heroAnchor.y,
        heightRatio: heroAnchor.heightRatio,
        bottomEdgeNdc: heroAnchor.bottomEdgeNdc,
        visible: heroAnchor.visible,
      },
      jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
      viewportWidth,
      viewportHeight,
    });
    keyframes.hero.active = {
      ...keyframes.hero.active,
      x: heroPlaced.activeX,
      y: heroPlaced.activeY,
      scale: heroPlaced.activeScale,
    };
    keyframes.hero.secondary = {
      ...keyframes.hero.secondary,
      x: heroPlaced.secondaryX,
      y: heroPlaced.secondaryY,
      scale: heroPlaced.secondaryScale,
    };
  }

  if (sections.length === 0) {
    return {
      activeScene: 'hero',
      activeBottle: keyframes.hero.active,
      secondaryBottle: keyframes.hero.secondary,
      ingredientBurstProgress: 0,
      collectionHandoffAlpha: 1,
      explorerActive: false,
    };
  }

  const focusY = scrollY + viewportHeight * 0.5;

  const centers = sections
    .map((s) => {
      const isStickyRitual =
        !isMobile && s.id === 'explorer' && s.height > viewportHeight * 1.15;
      const defaultCenter = isMobile
        ? s.id === 'hero'
          ? viewportHeight * 0.5
          : typeof s.anchorCenterY === 'number'
            ? s.anchorCenterY
            : s.top + s.height * 0.5
        : s.top + s.height * 0.5;
      const centerStart = isStickyRitual
        ? s.top + viewportHeight * 0.5
        : defaultCenter;
      const centerEnd = isStickyRitual
        ? s.top + s.height - viewportHeight * 0.5
        : defaultCenter;

      return {
        id: s.id,
        center: defaultCenter,
        centerStart,
        centerEnd,
        sectionCenter: s.top + s.height * 0.5,
        top: s.top,
        bottom: s.top + s.height,
      };
    })
    .sort((a, b) => a.top - b.top);

  // Active navigation scene is determined by which section span owns the viewport focus
  let nearestIdx = 0;
  let nearestDist = Infinity;
  for (let i = 0; i < centers.length; i++) {
    const c = centers[i];
    const spanDist =
      focusY < c.top ? c.top - focusY : focusY > c.bottom ? focusY - c.bottom : 0;
    const centerDist = Math.abs(focusY - c.sectionCenter) * 1e-4;
    const d = spanDist + centerDist;
    if (d < nearestDist) {
      nearestDist = d;
      nearestIdx = i;
    }
  }
  const activeScene = centers[nearestIdx].id;

  let fromIdx = 0;
  let toIdx = 0;
  let blend = 0;

  if (focusY <= centers[0].centerStart) {
    fromIdx = 0;
    toIdx = 0;
    blend = 0;
  } else if (focusY >= centers[centers.length - 1].centerEnd) {
    fromIdx = centers.length - 1;
    toIdx = centers.length - 1;
    blend = 0;
  } else {
    for (let i = 0; i < centers.length; i++) {
      if (focusY >= centers[i].centerStart && focusY <= centers[i].centerEnd) {
        fromIdx = i;
        toIdx = i;
        blend = 0;
        break;
      }
      if (
        i < centers.length - 1 &&
        focusY > centers[i].centerEnd &&
        focusY < centers[i + 1].centerStart
      ) {
        fromIdx = i;
        toIdx = i + 1;
        const span = Math.max(1, centers[i + 1].centerStart - centers[i].centerEnd);
        const raw = clamp01((focusY - centers[i].centerEnd) / span);
        blend = reducedMotion ? (raw < 0.5 ? 0 : 1) : smoothstep(0.05, 0.95, raw);
        break;
      }
    }
  }

  const fromId = centers[fromIdx].id;
  const toId = centers[toIdx].id;

  const fromFrame = keyframes[fromId];
  const toFrame = keyframes[toId];

  const resolveStoryTransform = (base: BottleTransform): BottleTransform => {
    if (!storyAnchor) return base;
    if (
      typeof storyAnchor.heightRatio === 'number' &&
      typeof storyAnchor.bottomEdgeNdc === 'number'
    ) {
      const placed = computeStoryPanelPlacement({
        slot: {
          x: storyAnchor.x,
          y: Math.max(-1.45, Math.min(1.45, storyAnchor.y)),
          heightRatio: storyAnchor.heightRatio,
          bottomEdgeNdc: storyAnchor.bottomEdgeNdc,
          visible: storyAnchor.visible,
        },
        isMobile,
        jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
      });
      return {
        ...base,
        x: placed.x,
        y: placed.y,
        scale: placed.scale,
        opacity: 1,
      };
    }
    if (isMobile) {
      return {
        ...base,
        x: storyAnchor.x,
        y: Math.max(-1.45, Math.min(1.45, storyAnchor.y - 0.025)),
        scale: Math.max(0.42, Math.min(0.54, storyAnchor.scale * 0.54)),
        opacity: 1,
      };
    }
    return {
      ...base,
      x: storyAnchor.x,
      y: Math.max(-1.45, Math.min(1.45, storyAnchor.y - 0.04)),
      scale: Math.max(0.5, Math.min(0.74, storyAnchor.scale * 0.66)),
      opacity: 1,
    };
  };

  const resolveDiscoveryTransform = (base: BottleTransform): BottleTransform => {
    if (!discoveryAnchor) return base;
    const clampedSlotY = Math.max(-1.45, Math.min(1.45, discoveryAnchor.y));
    if (!isMobile) {
      if (
        typeof discoveryAnchor.heightRatio === 'number' &&
        typeof discoveryAnchor.bottomEdgeNdc === 'number'
      ) {
        const placed = computeDesktopDiscoveryPlacement({
          slot: {
            x: discoveryAnchor.x,
            y: clampedSlotY,
            heightRatio: discoveryAnchor.heightRatio,
            bottomEdgeNdc: discoveryAnchor.bottomEdgeNdc,
            visible: discoveryAnchor.visible,
          },
          jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
          viewportHeight,
          viewportWidth,
        });
        return {
          ...base,
          x: placed.x,
          y: placed.y,
          scale: placed.scale,
          opacity: 1,
        };
      }
      return {
        ...base,
        x: discoveryAnchor.x,
        y: clampedSlotY,
        opacity: 1,
      };
    }
    if (
      typeof discoveryAnchor.heightRatio === 'number' &&
      typeof discoveryAnchor.bottomEdgeNdc === 'number'
    ) {
      const placed = computeMobileDiscoveryPlacement({
        slot: {
          x: discoveryAnchor.x,
          y: clampedSlotY,
          heightRatio: discoveryAnchor.heightRatio,
          bottomEdgeNdc: discoveryAnchor.bottomEdgeNdc,
          visible: discoveryAnchor.visible,
        },
        jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
        viewportWidth,
        viewportHeight,
      });
      return {
        ...base,
        x: placed.x,
        y: placed.y,
        scale: placed.scale,
        opacity: 1,
      };
    }
    return {
      ...base,
      x: discoveryAnchor.x,
      y: clampedSlotY,
      opacity: 1,
    };
  };

  const resolveExplorerTransform = (base: BottleTransform): BottleTransform => {
    const emphasis = computeFamilyFocusEmphasis(familyFocusedFormat, reducedMotion);
    const poiseScale = emphasis.jarScale;
    const poiseZ = emphasis.jarOffsetZ;
    const poiseRotY = base.rotY + emphasis.jarRotYDelta;
    const poiseRotZ = base.rotZ + emphasis.jarRotZDelta;

    if (!explorerAnchor) {
      return {
        ...base,
        z: base.z + poiseZ,
        scale: base.scale * poiseScale,
        rotY: poiseRotY,
        rotZ: poiseRotZ,
      };
    }

    const clampedExplorerY = isMobile
      ? Math.max(-1.65, Math.min(2.1, explorerAnchor.y))
      : Math.max(-1.45, Math.min(1.45, explorerAnchor.y));
    if (
      typeof explorerAnchor.heightRatio === 'number' &&
      typeof explorerAnchor.bottomEdgeNdc === 'number'
    ) {
      const placed = computeProductFamilyJarPlacement({
        slot: {
          x: explorerAnchor.x,
          y: clampedExplorerY,
          heightRatio: explorerAnchor.heightRatio,
          bottomEdgeNdc: explorerAnchor.bottomEdgeNdc,
          visible: explorerAnchor.visible,
        },
        jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
        viewportWidth,
        viewportHeight,
        isMobile,
        jarZ: base.z + poiseZ,
      });
      return {
        ...base,
        x: placed.x,
        y: placed.y,
        z: base.z + poiseZ,
        scale: placed.scale * poiseScale,
        rotY: poiseRotY,
        rotZ: poiseRotZ,
        opacity: 1,
      };
    }
    return {
      ...base,
      x: explorerAnchor.x,
      y: clampedExplorerY,
      z: base.z + poiseZ,
      scale:
        (isMobile
          ? Math.min(0.58, explorerAnchor.scale * 0.6)
          : Math.min(0.76, explorerAnchor.scale * 0.72)) * poiseScale,
      rotY: poiseRotY,
      rotZ: poiseRotZ,
      opacity: 1,
    };
  };

  const resolveCollectionTransform = (base: BottleTransform): BottleTransform => {
    if (!collectionAnchor || (!collectionAnchor.visible && !isMobile)) return base;
    if (
      typeof collectionAnchor.heightRatio === 'number' &&
      typeof collectionAnchor.bottomEdgeNdc === 'number'
    ) {
      const placed = computeCollectionLandingPlacement({
        slot: {
          x: collectionAnchor.x,
          y: collectionAnchor.y,
          heightRatio: collectionAnchor.heightRatio,
          bottomEdgeNdc: collectionAnchor.bottomEdgeNdc,
          visible: collectionAnchor.visible,
        },
        jarWorldHeight: TARGET_JAR_WORLD_HEIGHT,
        viewportWidth,
        viewportHeight,
        isMobile,
      });
      return {
        ...base,
        x: placed.x,
        y: placed.y,
        z: 0.08,
        scale: placed.scale,
        rotX: 0,
        rotY: 0,
        rotZ: 0,
        opacity: 0,
      };
    }
    return {
      ...base,
      x: collectionAnchor.x,
      y: collectionAnchor.y,
      scale: collectionAnchor.scale,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      opacity: 0,
    };
  };

  const resolveEndpoint = (
    sceneId: StageSceneId,
    base: BottleTransform,
  ): BottleTransform => {
    if (sceneId === 'collection') return resolveCollectionTransform(base);
    if (sceneId === 'story') return resolveStoryTransform(base);
    if (sceneId === 'ingredients') return resolveDiscoveryTransform(base);
    if (sceneId === 'explorer') return resolveExplorerTransform(base);
    return base;
  };

  const resolvedFromActive = resolveEndpoint(fromId, fromFrame.active);
  const resolvedToActive = resolveEndpoint(toId, toFrame.active);

  let activeBottle: BottleTransform;
  if (fromId === 'story' && toId === 'ingredients') {
    activeBottle = computeCollisionFreeDiscoveryTransition({
      direction: 'story-to-discovery',
      from: resolvedFromActive,
      to: resolvedToActive,
      t: blend,
      isMobile,
      viewportWidth,
      viewportHeight,
      headerAnchor: discoveryHeaderAnchor,
      controlsAnchor: discoveryControlsAnchor,
      rightColAnchor: discoveryRightColAnchor,
      reducedMotion,
    });
  } else if (fromId === 'ingredients' && toId === 'explorer') {
    activeBottle = computeCollisionFreeDiscoveryTransition({
      direction: 'discovery-to-ritual',
      from: resolvedFromActive,
      to: resolvedToActive,
      t: blend,
      isMobile,
      viewportWidth,
      viewportHeight,
      headerAnchor: discoveryHeaderAnchor,
      controlsAnchor: discoveryControlsAnchor,
      rightColAnchor: discoveryRightColAnchor,
      reducedMotion,
    });
  } else if (isMobile && fromId === 'explorer' && toId === 'collection') {
    // On mobile/compact viewports, keep the travelling 3D jar seated inside
    // [data-family-jar-slot-mobile] so it rides smoothly upward WITH the pouch,
    // wrapped bites, and chocolate pieces instead of dropping across the
    // packaging-format indicators and CTA below the stage.
    activeBottle = { ...resolvedFromActive };
  } else {
    activeBottle = lerpTransform(resolvedFromActive, resolvedToActive, blend);
  }
  const secondaryBlend =
    isMobile && fromId === 'hero' && toId === 'story'
      ? smoothstep(0.0, 0.28, blend)
      : blend;
  const secondaryBottle = lerpTransform(
    fromFrame.secondary,
    toFrame.secondary,
    secondaryBlend,
  );

  // Controlled ingredient burst as visitor scrolls out of ingredients into the next scene
  let ingredientBurstProgress = 0;
  const ingIdx = centers.findIndex((c) => c.id === 'ingredients');
  const ingSection = ingIdx >= 0 ? centers[ingIdx] : undefined;
  const nextAfterIng =
    ingIdx >= 0 && ingIdx + 1 < centers.length ? centers[ingIdx + 1] : undefined;
  if (ingSection && nextAfterIng && !reducedMotion) {
    const startBurst = ingSection.center + (ingSection.bottom - ingSection.center) * 0.2;
    const endBurst = nextAfterIng.top + (nextAfterIng.centerStart - nextAfterIng.top) * 0.5;
    ingredientBurstProgress = smoothstep(startBurst, endBurst, focusY);
  }

  const explorerActive = activeScene === 'explorer';

  // Seamless handoff into the active flavour campaign poster (zero duplication on desktop & mobile)
  let collectionHandoffAlpha = 1;
  const collectionSection = centers.find((c) => c.id === 'collection');
  const collectionTop = collectionSection ? collectionSection.top : Infinity;
  const collectionViewportEntry =
    collectionSection !== undefined
      ? smoothstep(
          collectionTop - viewportHeight * 0.45,
          collectionTop - viewportHeight * 0.02,
          scrollY,
        )
      : 0;

  if (fromId === 'explorer' && toId === 'collection') {
    if (isMobile) {
      const mobileExitFade = smoothstep(0.14, 0.44, blend);
      const landingProgress = Math.max(mobileExitFade, collectionViewportEntry);
      activeBottle.opacity = 1 - landingProgress;
      collectionHandoffAlpha = smoothstep(0.05, 0.35, Math.max(blend, collectionViewportEntry));
    } else {
      const landingProgress = Math.max(blend, collectionViewportEntry);
      const handoff = computeCollectionHandoffBlend(landingProgress, reducedMotion);
      activeBottle.opacity = handoff.stageOpacity;
      collectionHandoffAlpha = handoff.cardOpacity;
    }
  } else if (
    activeScene === 'collection' ||
    activeScene === 'finale' ||
    activeScene === 'craft' ||
    collectionViewportEntry >= 0.99
  ) {
    activeBottle.opacity = 0;
    collectionHandoffAlpha = 1;
  }

  return {
    activeScene,
    activeBottle,
    secondaryBottle,
    ingredientBurstProgress,
    collectionHandoffAlpha,
    explorerActive,
  };
}

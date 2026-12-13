import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { FlavourId } from '../data/products';
import { detectSoftwareWebGL, isWebGLAvailable } from '../three/bottleFactory';
import {
  loadOfficialPhotoBottleRig,
  type PhotoBottleRig,
} from '../three/happimePhotoBottleRig';
import {
  computePhotoBottleEuler,
  OFFICIAL_BOTTLE_DISPLAY_URLS,
  preloadOfficialBottleImages,
} from '../utils/officialBottleAssets';
import { TARGET_JAR_WORLD_HEIGHT } from '../utils/jarNormalization';
import {
  computeStageState,
  type AnchorNormalized,
  type BottleTransform,
  type SectionMetrics,
  type StageSceneId,
} from '../utils/stageChoreography';
import {
  isTapGesture,
  resolveHeroProductClick,
} from '../utils/heroInteraction';
import { clientToCanvasNdc } from '../utils/desktopScale';
import {
  createAdaptiveQualityState,
  getMobileRenderProfile,
  recordFrameSample,
  selectInitialQualityTier,
  type QualityTier,
} from '../utils/mobilePerformance';
import {
  projectCachedRectToAnchor,
  type CachedDocRect,
} from '../utils/collectionChoreography';
import { publishBottleProjection } from '../utils/chocolateSymphony';
import {
  getLatestFamilyJarPoise,
  subscribeFamilyJarPoise,
  type PackagingFormatId,
} from '../utils/productFamilyShowcase';

export interface ProductStageProps {
  activeFlavour: FlavourId;
  reducedMotion: boolean;
  suspended?: boolean;
  onSelectFlavour?: (id: FlavourId) => void;
  onSceneChange: (scene: StageSceneId) => void;
  onIngredientBurstChange: (progress: number) => void;
  onCollectionHandoffChange: (alpha: number) => void;
  onWebGLStatus: (available: boolean) => void;
  onModelsReady?: (ready: boolean) => void;
  onQualityTierChange?: (tier: QualityTier) => void;
  onSnapshotsReady?: (snapshots: Record<FlavourId, string>) => void;
}

const SECTION_ORDER: StageSceneId[] = [
  'hero',
  'story',
  'ingredients',
  'explorer',
  'collection',
  'finale',
  'craft',
];

function lerpDamp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function cloneTransform(t: BottleTransform): BottleTransform {
  return { ...t };
}

function maxTransformDiff(a: BottleTransform, b: BottleTransform): number {
  return Math.max(
    Math.abs(a.x - b.x),
    Math.abs(a.y - b.y),
    Math.abs(a.z - b.z),
    Math.abs(a.scale - b.scale),
    Math.abs(a.rotX - b.rotX),
    Math.abs(a.rotY - b.rotY),
    Math.abs(a.rotZ - b.rotZ),
    Math.abs(a.opacity - b.opacity),
  );
}

/**
 * Persistent transparent WebGL ProductStage rendering both realistic HappiMe V2
 * dark chocolate jar models illuminated by the neutral studio HDR environment.
 * Uses on-demand damped settling (and afterDraw pacing on software WebGL) so
 * GPU devices glide at 60fps while CPU/headless browsers never stall.
 */
export function ProductStage({
  activeFlavour,
  reducedMotion,
  suspended = false,
  onSelectFlavour,
  onSceneChange,
  onIngredientBurstChange,
  onCollectionHandoffChange,
  onWebGLStatus,
  onModelsReady,
  onQualityTierChange,
  onSnapshotsReady,
}: ProductStageProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  // Store latest React props & callbacks in refs so the WebGLRenderer mounts ONCE
  const stateRef = useRef({
    activeFlavour,
    reducedMotion,
    suspended,
    onSelectFlavour,
    onSceneChange,
    onIngredientBurstChange,
    onCollectionHandoffChange,
    onWebGLStatus,
    onModelsReady,
    onQualityTierChange,
    onSnapshotsReady,
  });

  stateRef.current = {
    activeFlavour,
    reducedMotion,
    suspended,
    onSelectFlavour,
    onSceneChange,
    onIngredientBurstChange,
    onCollectionHandoffChange,
    onWebGLStatus,
    onModelsReady,
    onQualityTierChange,
    onSnapshotsReady,
  };

  const triggerUpdateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    triggerUpdateRef.current?.();
  }, [activeFlavour, reducedMotion, suspended]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!isWebGLAvailable()) {
      stateRef.current.onWebGLStatus(false);
      return;
    }

    const isSoft = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoft,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      stateRef.current.onWebGLStatus(false);
      return;
    }

    stateRef.current.onWebGLStatus(true);

    const navWithHints = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const startingTier = selectInitialQualityTier({
      isMobile: window.innerWidth < 1024,
      isSoft,
      hardwareConcurrency: navigator.hardwareConcurrency,
      deviceMemory: navWithHints.deviceMemory,
      saveData: navWithHints.connection?.saveData,
      reducedMotion: stateRef.current.reducedMotion,
    });
    let qualityState = createAdaptiveQualityState(startingTier);
    const initialProfile = getMobileRenderProfile({
      tier: qualityState.tier,
      devicePixelRatio: window.devicePixelRatio,
      isMobile: window.innerWidth < 1024,
      isSoft,
    });
    stateRef.current.onQualityTierChange?.(initialProfile.tier);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.transmissionResolutionScale = initialProfile.transmissionResolutionScale;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(initialProfile.pixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.setAttribute('data-models-loaded', 'false');
    container.setAttribute('data-env-source', 'pending');
    container.setAttribute('data-quality-tier', initialProfile.tier);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(
      30,
      window.innerWidth / window.innerHeight,
      0.1,
      40,
    );
    camera.position.set(0, 0.1, 8.6);
    camera.lookAt(0, 0, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rigs: Partial<Record<FlavourId, PhotoBottleRig>> = {};
    let familyFocusedFormat: PackagingFormatId | null =
      getLatestFamilyJarPoise().focusedFormat;
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerCurX = 0;
    let pointerCurY = 0;

    // Default normalized jar dimensions until GLBs resolve, then replaced by exact Box3 sizes
    const defaultJarWidth = TARGET_JAR_WORLD_HEIGHT * (0.0894 / 0.123);
    const baseBoundsByFlavour: Record<FlavourId, THREE.Vector3> = {
      bergamot: new THREE.Vector3(
        defaultJarWidth,
        TARGET_JAR_WORLD_HEIGHT,
        defaultJarWidth,
      ),
      fig: new THREE.Vector3(
        defaultJarWidth,
        TARGET_JAR_WORLD_HEIGHT,
        defaultJarWidth,
      ),
    };
    const _projCenter = new THREE.Vector3();
    const _projTop = new THREE.Vector3();
    const _projBottom = new THREE.Vector3();
    const _projRight = new THREE.Vector3();

    // Cached document-space layout table (eliminates forced layout reflow on every scroll frame!)
    interface CachedLayoutSnapshot {
      viewportWidth: number;
      viewportHeight: number;
      isMobile: boolean;
      flavour: FlavourId;
      sections: SectionMetrics[];
      heroRect: CachedDocRect | null;
      storyRect: CachedDocRect | null;
      discoveryRect: CachedDocRect | null;
      discoveryHeaderRect: CachedDocRect | null;
      discoveryControlsRect: CachedDocRect | null;
      discoveryRightColRect: CachedDocRect | null;
      familyJarDesktopRect: CachedDocRect | null;
      familyJarMobileRect: CachedDocRect | null;
      collectionRectByFlavour: Record<FlavourId, CachedDocRect | null>;
      collectionEl: HTMLElement | null;
    }

    const measureDocRect = (selector: string): CachedDocRect | null => {
      const el = document.querySelector<HTMLElement>(selector);
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      return {
        docLeft: rect.left + window.scrollX,
        docTop: rect.top + window.scrollY,
        width: rect.width,
        height: rect.height,
      };
    };

    const readSectionsDocSpace = (
      isMobile: boolean,
      flavour: FlavourId,
    ): SectionMetrics[] => {
      const mobileSlotSelectorByScene: Partial<Record<StageSceneId, string>> = {
        hero: '[data-mobile-hero-slot]',
        story: '[data-story-product-slot]',
        ingredients: '[data-mobile-discovery-slot]',
        explorer: '[data-family-stage="compact"], [data-family-jar-slot-mobile]',
        collection: `[data-collection-jar-target="${flavour}"], [data-collection-anchor="${flavour}"]`,
      };

      const results: SectionMetrics[] = [];
      for (const id of SECTION_ORDER) {
        const el = document.querySelector<HTMLElement>(`[data-stage-scene="${id}"]`);
        if (el) {
          const rect = el.getBoundingClientRect();
          let anchorCenterY: number | undefined;
          if (isMobile) {
            const sel = mobileSlotSelectorByScene[id];
            if (sel) {
              const slotEl = document.querySelector<HTMLElement>(sel);
              if (slotEl) {
                const sRect = slotEl.getBoundingClientRect();
                if (sRect.height > 0) {
                  anchorCenterY = sRect.top + window.scrollY + sRect.height * 0.5;
                }
              }
            }
          }
          results.push({
            id,
            top: rect.top + window.scrollY,
            height: rect.height,
            anchorCenterY,
          });
        }
      }
      return results;
    };

    let layoutCache: CachedLayoutSnapshot | null = null;
    let layoutDirty = true;

    const refreshLayoutCache = () => {
      const rect = renderer.domElement.getBoundingClientRect();
      const vw = Math.max(1, rect.width || window.innerWidth);
      const vh = Math.max(1, rect.height || window.innerHeight);
      const isMobile = window.innerWidth < 1024;
      const flavour = stateRef.current.activeFlavour;

      const bergamotTarget =
        measureDocRect('[data-collection-jar-target="bergamot"]') ??
        measureDocRect('[data-collection-anchor="bergamot"]');
      const figTarget =
        measureDocRect('[data-collection-jar-target="fig"]') ??
        measureDocRect('[data-collection-anchor="fig"]');

      layoutCache = {
        viewportWidth: vw,
        viewportHeight: vh,
        isMobile,
        flavour,
        sections: readSectionsDocSpace(isMobile, flavour),
        heroRect: isMobile ? measureDocRect('[data-mobile-hero-slot]') : null,
        storyRect: measureDocRect('[data-story-product-slot]'),
        discoveryRect: isMobile
          ? measureDocRect('[data-mobile-discovery-slot]')
          : measureDocRect('[data-testid="discovery-center-zone"]'),
        discoveryHeaderRect: measureDocRect('[data-discovery-zone="header"]'),
        discoveryControlsRect: measureDocRect('[data-discovery-zone="controls"]'),
        discoveryRightColRect: !isMobile
          ? measureDocRect('[data-discovery-zone="right-col"]')
          : null,
        familyJarDesktopRect: !isMobile
          ? measureDocRect('[data-family-jar-slot]')
          : null,
        familyJarMobileRect: isMobile
          ? measureDocRect('[data-family-jar-slot-mobile]')
          : null,
        collectionRectByFlavour: {
          bergamot: bergamotTarget,
          fig: figTarget,
        },
        collectionEl: document.getElementById('collection'),
      };
      layoutDirty = false;
    };

    const getCanvasRect = () => {
      if (layoutCache) {
        return {
          left: 0,
          top: 0,
          width: layoutCache.viewportWidth,
          height: layoutCache.viewportHeight,
        };
      }
      return {
        left: 0,
        top: 0,
        width: window.innerWidth || 1,
        height: window.innerHeight || 1,
      };
    };

    const projectCached = (
      rect: CachedDocRect | null,
      scrollX: number,
      scrollY: number,
      vw: number,
      vh: number,
    ): AnchorNormalized | null => {
      if (!rect) return null;
      return projectCachedRectToAnchor({
        rect,
        scrollX,
        scrollY,
        viewportWidth: vw,
        viewportHeight: vh,
      });
    };

    const evaluateTargets = () => {
      const {
        activeFlavour: flavour,
        reducedMotion: reduced,
      } = stateRef.current;

      if (
        layoutDirty ||
        !layoutCache ||
        layoutCache.flavour !== flavour ||
        Math.abs(layoutCache.viewportWidth - window.innerWidth) > 1 ||
        Math.abs(layoutCache.viewportHeight - window.innerHeight) > 1
      ) {
        refreshLayoutCache();
      }
      const cache = layoutCache!;
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      const vw = cache.viewportWidth;
      const vh = cache.viewportHeight;

      const heroAnchor = cache.isMobile
        ? projectCached(cache.heroRect, scrollX, scrollY, vw, vh)
        : null;
      const storyAnchor = projectCached(cache.storyRect, scrollX, scrollY, vw, vh);
      const discoveryAnchor = projectCached(cache.discoveryRect, scrollX, scrollY, vw, vh);
      const discoveryHeaderAnchor = projectCached(
        cache.discoveryHeaderRect,
        scrollX,
        scrollY,
        vw,
        vh,
      );
      const discoveryControlsAnchor = projectCached(
        cache.discoveryControlsRect,
        scrollX,
        scrollY,
        vw,
        vh,
      );
      const discoveryRightColAnchor = projectCached(
        cache.discoveryRightColRect,
        scrollX,
        scrollY,
        vw,
        vh,
      );

      const explorerAnchor = cache.isMobile
        ? projectCached(cache.familyJarMobileRect, scrollX, scrollY, vw, vh)
        : projectCached(cache.familyJarDesktopRect, scrollX, scrollY, vw, vh);

      const collectionAnchor = projectCached(
        cache.collectionRectByFlavour[flavour],
        scrollX,
        scrollY,
        vw,
        vh,
      );

      const stage = computeStageState({
        scrollY,
        viewportHeight: vh,
        viewportWidth: vw,
        sections: cache.sections,
        isMobile: cache.isMobile,
        heroAnchor,
        storyAnchor,
        discoveryAnchor,
        discoveryHeaderAnchor,
        discoveryControlsAnchor,
        discoveryRightColAnchor,
        explorerAnchor,
        collectionAnchor,
        familyFocusedFormat,
        reducedMotion: reduced,
      });

      return {
        stage,
        vw,
        vh,
        isMobile: cache.isMobile,
      };
    };

    // Imperatively update Collection jar handoff CSS custom properties (GPU compositor, 0 React rerenders!)
    let lastCssHandoff = -1;
    const applyCollectionHandoffCss = (alpha: number) => {
      const rounded = Math.round(alpha * 100) / 100;
      if (rounded === lastCssHandoff) return;
      lastCssHandoff = rounded;
      const colEl = layoutCache?.collectionEl ?? document.getElementById('collection');
      if (colEl) {
        colEl.style.setProperty('--collection-handoff-alpha', String(rounded));
        const settleScale = (0.985 + 0.015 * rounded).toFixed(4);
        colEl.style.setProperty('--collection-handoff-scale', settleScale);
      }
    };

    // Convert normalized viewport [-1..1] into world XY at camera plane z = 0
    const ndcToWorld = (nx: number, ny: number, wz: number) => {
      const dist = camera.position.z - wz;
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
      const halfW = halfH * camera.aspect;
      return {
        wx: nx * halfW,
        wy: ny * halfH,
      };
    };

    // Live damped bottle states keyed by actual flavour ID so swapping flavours smoothly swaps bottles!
    const initialEval = evaluateTargets();
    const initialStage = initialEval.stage;
    const currentByFlavour: Record<FlavourId, BottleTransform> = {
      bergamot: cloneTransform(
        stateRef.current.activeFlavour === 'bergamot'
          ? initialStage.activeBottle
          : initialStage.secondaryBottle,
      ),
      fig: cloneTransform(
        stateRef.current.activeFlavour === 'fig'
          ? initialStage.activeBottle
          : initialStage.secondaryBottle,
      ),
    };

    let lastReportedScene: StageSceneId = initialStage.activeScene;
    let lastReportedBurst = -1;
    let lastReportedHandoff = -1;

    const applyRigTransform = (
      rig: PhotoBottleRig | undefined,
      tf: BottleTransform,
      isPrimary: boolean,
    ) => {
      if (!rig) return;
      const { wx, wy } = ndcToWorld(tf.x, tf.y, tf.z);
      const euler = computePhotoBottleEuler({
        rotX: tf.rotX,
        rotY: tf.rotY,
        rotZ: tf.rotZ,
        pointerX: pointerCurX,
        pointerY: pointerCurY,
        isPrimary,
        reducedMotion: stateRef.current.reducedMotion || isSoft,
      });
      rig.group.position.set(wx, wy, tf.z);
      rig.group.rotation.set(euler.rotX, euler.rotY, euler.rotZ);
      rig.group.scale.setScalar(tf.scale);
      rig.setDepthRole(isPrimary ? 'front' : 'back');
      rig.setOpacity(tf.opacity);
    };

    // On-demand render scheduler with software-WebGL afterDraw pacing
    let frameId = 0;
    let afterDrawTimerId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let canvasCleared = false;
    let renderSeq = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const startedAt = performance.now();
        const poll = () => {
          afterDrawTimerId = 0;
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED && performance.now() - startedAt < 48) {
            afterDrawTimerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            afterDrawTimerId = window.setTimeout(() => {
              afterDrawTimerId = 0;
              cb();
            }, 16);
          }
        };
        afterDrawTimerId = window.setTimeout(poll, 5);
      } else {
        afterDrawTimerId = window.setTimeout(() => {
          afterDrawTimerId = 0;
          cb();
        }, 24);
      }
    }

    const requestRender = () => {
      if (disposed || document.hidden) return;
      if (stateRef.current.suspended) {
        container.style.visibility = 'hidden';
        container.setAttribute('data-stage-suspended', 'true');
        renderBusy = false;
        renderDirty = false;
        return;
      }
      if (container.getAttribute('data-stage-suspended') === 'true') {
        container.setAttribute('data-stage-suspended', 'false');
        layoutDirty = true;
      }
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame((now) => {
        if (disposed || stateRef.current.suspended) {
          renderBusy = false;
          return;
        }
        renderDirty = false;

        const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
        lastTime = now;

        const evalResult = evaluateTargets();
        const targetStage = evalResult.stage;
        const activeId = stateRef.current.activeFlavour;
        const secondaryId: FlavourId = activeId === 'bergamot' ? 'fig' : 'bergamot';
        const instant = stateRef.current.reducedMotion || isSoft;

        const targetsByFlavour: Record<FlavourId, BottleTransform> = {
          [activeId]: targetStage.activeBottle,
          [secondaryId]: targetStage.secondaryBottle,
        } as Record<FlavourId, BottleTransform>;

        let stillMoving = false;
        const lambda = 9.5;

        // Smoothly damp subtle hero pointer parallax (0 when outside hero or reduced motion)
        const allowPointerParallax =
          !instant &&
          targetStage.activeScene === 'hero' &&
          !evalResult.isMobile &&
          window.scrollY <= window.innerHeight * 0.35;
        const pGoalX = allowPointerParallax ? pointerTargetX : 0;
        const pGoalY = allowPointerParallax ? pointerTargetY : 0;
        if (instant) {
          pointerCurX = 0;
          pointerCurY = 0;
        } else {
          pointerCurX = lerpDamp(pointerCurX, pGoalX, 6.5, dt);
          pointerCurY = lerpDamp(pointerCurY, pGoalY, 6.5, dt);
          if (
            Math.abs(pointerCurX - pGoalX) > 0.0025 ||
            Math.abs(pointerCurY - pGoalY) > 0.0025
          ) {
            stillMoving = true;
          }
        }

        for (const id of ['bergamot', 'fig'] as FlavourId[]) {
          const cur = currentByFlavour[id];
          const tgt = targetsByFlavour[id];
          if (instant) {
            currentByFlavour[id] = cloneTransform(tgt);
          } else if (cur.opacity <= 0.02 && tgt.opacity > 0.05) {
            // Re-appearing from a hidden scene (e.g. Back to Top / Nav jump): snap spatial pose immediately so jar never streaks over text
            currentByFlavour[id] = {
              ...cloneTransform(tgt),
              opacity: lerpDamp(cur.opacity, tgt.opacity, lambda * 1.4, dt),
            };
            if (Math.abs(currentByFlavour[id].opacity - tgt.opacity) > 0.0025) {
              stillMoving = true;
            }
          } else {
            cur.x = lerpDamp(cur.x, tgt.x, lambda, dt);
            cur.y = lerpDamp(cur.y, tgt.y, lambda, dt);
            cur.z = lerpDamp(cur.z, tgt.z, lambda, dt);
            cur.scale = lerpDamp(cur.scale, tgt.scale, lambda, dt);
            cur.rotX = lerpDamp(cur.rotX, tgt.rotX, lambda, dt);
            cur.rotY = lerpDamp(cur.rotY, tgt.rotY, lambda, dt);
            cur.rotZ = lerpDamp(cur.rotZ, tgt.rotZ, lambda, dt);
            cur.opacity = lerpDamp(cur.opacity, tgt.opacity, lambda * 1.15, dt);
            if (maxTransformDiff(cur, tgt) > 0.0025) {
              stillMoving = true;
            }
          }
          applyRigTransform(rigs[id], currentByFlavour[id], id === activeId);
        }

        // Subtle GPU-only weightless hover in Section 04 floating stage (deterministic & zero-cost on software WebGL / reduced-motion)
        if (
          !instant &&
          targetStage.activeScene === 'explorer' &&
          !document.hidden &&
          rigs[activeId]
        ) {
          const rig = rigs[activeId]!;
          const tSec = now * 0.001;
          rig.group.position.y += Math.sin(tSec * 1.15) * 0.042;
          rig.group.rotation.z += Math.cos(tSec * 0.92) * 0.012;
          rig.group.rotation.y += Math.sin(tSec * 0.72) * 0.012;
          stillMoving = true;
        }

        // Publish read-only live screen-space projection for Section 03 chocolate anchoring
        const activeTf = currentByFlavour[activeId];
        const activeRig = rigs[activeId];
        const activeWorld = activeRig
          ? activeRig.group.position
          : (() => {
              const { wx, wy } = ndcToWorld(activeTf.x, activeTf.y, activeTf.z);
              return new THREE.Vector3(wx, wy, activeTf.z);
            })();
        const baseBounds = baseBoundsByFlavour[activeId];
        const halfH = Math.max(1.2, baseBounds.y) * 0.5 * activeTf.scale;
        const halfW = Math.max(0.45, baseBounds.x) * 0.5 * activeTf.scale;
        camera.updateMatrixWorld();
        _projCenter.set(activeWorld.x, activeWorld.y, activeWorld.z).project(camera);
        _projTop.set(activeWorld.x, activeWorld.y + halfH, activeWorld.z).project(camera);
        _projBottom.set(activeWorld.x, activeWorld.y - halfH, activeWorld.z).project(camera);
        _projRight.set(activeWorld.x + halfW, activeWorld.y, activeWorld.z).project(camera);
        const canvasRect = getCanvasRect();
        const projCenterX =
          canvasRect.left + (_projCenter.x * 0.5 + 0.5) * canvasRect.width;
        const projCenterY =
          canvasRect.top + (0.5 - _projCenter.y * 0.5) * canvasRect.height;
        const projWidthPx = Math.abs(_projRight.x - _projCenter.x) * canvasRect.width;
        const projHeightPx =
          Math.abs(_projBottom.y - _projTop.y) * 0.5 * canvasRect.height;
        container.setAttribute(
          'data-jar-bounds',
          `${Math.round(projCenterX - projWidthPx * 0.5)},${Math.round(
            projCenterY - projHeightPx * 0.5,
          )},${Math.round(projCenterX + projWidthPx * 0.5)},${Math.round(
            projCenterY + projHeightPx * 0.5,
          )},${activeTf.opacity.toFixed(2)}`,
        );
        renderSeq += 1;
        container.setAttribute('data-render-seq', String(renderSeq));
        publishBottleProjection({
          centerX: projCenterX,
          centerY: projCenterY,
          widthPx: projWidthPx,
          heightPx: projHeightPx,
          opacity: activeTf.opacity,
          activeScene: targetStage.activeScene,
          viewportWidth: canvasRect.width,
          viewportHeight: canvasRect.height,
        });

        // Report quantized React state updates only when changed meaningfully
        if (targetStage.activeScene !== lastReportedScene) {
          lastReportedScene = targetStage.activeScene;
          stateRef.current.onSceneChange(targetStage.activeScene);
        }
        const qBurst = Math.round(targetStage.ingredientBurstProgress * 40) / 40;
        if (qBurst !== lastReportedBurst) {
          lastReportedBurst = qBurst;
          stateRef.current.onIngredientBurstChange(qBurst);
        }
        // Drive 60fps card jar crossfade directly via GPU CSS custom property (0 React rerenders!)
        applyCollectionHandoffCss(targetStage.collectionHandoffAlpha);
        const coarseHandoff = targetStage.collectionHandoffAlpha >= 0.99 ? 1 : 0;
        if (coarseHandoff !== lastReportedHandoff) {
          lastReportedHandoff = coarseHandoff;
          stateRef.current.onCollectionHandoffChange(coarseHandoff);
        }

        const anyVisible =
          currentByFlavour.bergamot.opacity > 0.01 ||
          currentByFlavour.fig.opacity > 0.01;
        container.style.visibility = anyVisible ? 'visible' : 'hidden';

        container.setAttribute('data-stage-scene-rendered', targetStage.activeScene);

        if (anyVisible) {
          canvasCleared = false;
          const renderStart = performance.now();
          renderer.render(scene, camera);
          if (window.innerWidth < 1024 && !isSoft) {
            const renderDuration = performance.now() - renderStart;
            const prevTier = qualityState.tier;
            qualityState = recordFrameSample(
              qualityState,
              Math.max(renderDuration, dt * 1000),
              now,
            );
            if (qualityState.tier !== prevTier) {
              const nextProfile = getMobileRenderProfile({
                tier: qualityState.tier,
                devicePixelRatio: window.devicePixelRatio,
                isMobile: true,
                isSoft,
              });
              renderer.setPixelRatio(nextProfile.pixelRatio);
              renderer.transmissionResolutionScale =
                nextProfile.transmissionResolutionScale;
              container.setAttribute('data-quality-tier', nextProfile.tier);
              stateRef.current.onQualityTierChange?.(nextProfile.tier);
            }
          }
        } else if (!canvasCleared) {
          renderer.clear();
          canvasCleared = true;
        }

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || stillMoving)) {
            requestRender();
          }
        };

        if (isSoft && anyVisible) {
          afterDraw(done);
        } else {
          done();
        }
      });
    };

    triggerUpdateRef.current = requestRender;

    // Hero-only non-blocking 3D jar raycasting for direct click/tap product selection
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const hitTargets: THREE.Object3D[] = [];
    const INTERACTIVE_UI_SELECTOR =
      'button, a, input, select, textarea, label, summary, header, nav, [role="button"], [role="dialog"], [role="slider"]';

    let activePointer: { id: number; x: number; y: number } | null = null;
    let cursorApplied = false;

    const setHeroCursor = (pointer: boolean) => {
      if (cursorApplied === pointer) return;
      cursorApplied = pointer;
      const heroEl = document.getElementById('hero');
      if (heroEl) {
        heroEl.style.cursor = pointer ? 'pointer' : '';
      }
    };

    const isInteractiveUiTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(target.closest(INTERACTIVE_UI_SELECTOR));
    };

    const isHeroInteractiveNow = (): boolean => {
      if (lastReportedScene !== 'hero') return false;
      if (window.scrollY > window.innerHeight * 0.45) return false;
      if (document.querySelector('[role="dialog"]')) return false;
      return true;
    };

    const raycastHeroBottle = (clientX: number, clientY: number): FlavourId | null => {
      if (hitTargets.length === 0) return null;
      const heroEl = document.getElementById('hero');
      if (!heroEl) return null;
      const heroRect = heroEl.getBoundingClientRect();
      if (
        clientX < heroRect.left ||
        clientX > heroRect.right ||
        clientY < heroRect.top ||
        clientY > heroRect.bottom
      ) {
        return null;
      }

      const ndc = clientToCanvasNdc(clientX, clientY, getCanvasRect());
      pointerNdc.set(ndc.x, ndc.y);
      camera.updateMatrixWorld();
      rigs.bergamot?.group.updateMatrixWorld(true);
      rigs.fig?.group.updateMatrixWorld(true);
      raycaster.setFromCamera(pointerNdc, camera);

      const hits = raycaster.intersectObjects(hitTargets, true);
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (rigs.bergamot && obj === rigs.bergamot.group) {
            return currentByFlavour.bergamot.opacity > 0.15 ? 'bergamot' : null;
          }
          if (rigs.fig && obj === rigs.fig.group) {
            return currentByFlavour.fig.opacity > 0.15 ? 'fig' : null;
          }
          obj = obj.parent;
        }
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!isHeroInteractiveNow()) {
        activePointer = null;
        return;
      }
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (isInteractiveUiTarget(e.target)) {
        activePointer = null;
        return;
      }
      activePointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };

    const handlePointerCancel = () => {
      activePointer = null;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!activePointer || e.pointerId !== activePointer.id) return;
      const start = activePointer;
      activePointer = null;

      if (!isHeroInteractiveNow() || isInteractiveUiTarget(e.target)) return;
      if (!isTapGesture(start.x, start.y, e.clientX, e.clientY)) return;

      const hitFlavour = raycastHeroBottle(e.clientX, e.clientY);
      const nextFlavour = resolveHeroProductClick(
        hitFlavour,
        stateRef.current.activeFlavour,
      );
      if (nextFlavour) {
        stateRef.current.onSelectFlavour?.(nextFlavour);
        setHeroCursor(false);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!isHeroInteractiveNow()) {
        setHeroCursor(false);
        if (pointerTargetX !== 0 || pointerTargetY !== 0) {
          pointerTargetX = 0;
          pointerTargetY = 0;
          requestRender();
        }
        return;
      }

      if (!isSoft && !stateRef.current.reducedMotion && window.innerWidth >= 1024) {
        const ndc = clientToCanvasNdc(e.clientX, e.clientY, getCanvasRect());
        if (
          Math.abs(ndc.x - pointerTargetX) > 0.018 ||
          Math.abs(ndc.y - pointerTargetY) > 0.018
        ) {
          pointerTargetX = ndc.x;
          pointerTargetY = ndc.y;
          requestRender();
        }
      }

      if (isInteractiveUiTarget(e.target)) {
        setHeroCursor(false);
        return;
      }
      const hitFlavour = raycastHeroBottle(e.clientX, e.clientY);
      const nextFlavour = resolveHeroProductClick(
        hitFlavour,
        stateRef.current.activeFlavour,
      );
      setHeroCursor(nextFlavour !== null);
    };

    const handleScroll = () => {
      if (window.scrollY > window.innerHeight * 0.45) {
        setHeroCursor(false);
      }
      // Zero-reflow cached evaluation keeps scroll events instant & avoids layout thrashing
      const immediateEval = evaluateTargets();
      const immediate = immediateEval.stage;
      if (immediate.activeScene !== lastReportedScene) {
        lastReportedScene = immediate.activeScene;
        stateRef.current.onSceneChange(immediate.activeScene);
      }
      applyCollectionHandoffCss(immediate.collectionHandoffAlpha);
      const coarseHandoff = immediate.collectionHandoffAlpha >= 0.99 ? 1 : 0;
      if (coarseHandoff !== lastReportedHandoff) {
        lastReportedHandoff = coarseHandoff;
        stateRef.current.onCollectionHandoffChange(coarseHandoff);
      }
      const targetHidden =
        immediate.activeBottle.opacity <= 0.01 &&
        immediate.secondaryBottle.opacity <= 0.01;
      if (targetHidden) {
        container.style.visibility = 'hidden';
        // Skip scheduling a WebGL frame if already settled & cleared (0 GPU work inside Collection/Finale/Craft)
        if (
          canvasCleared &&
          currentByFlavour.bergamot.opacity <= 0.01 &&
          currentByFlavour.fig.opacity <= 0.01
        ) {
          return;
        }
      }
      requestRender();
    };

    let lastCanvasW = Math.max(1, Math.round(window.innerWidth));
    let lastCanvasH = Math.max(1, Math.round(window.innerHeight));
    let lastPixelRatio = initialProfile.pixelRatio;
    let resizeRafId = 0;

    const handleResize = () => {
      layoutDirty = true;
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width || window.innerWidth));
      const h = Math.max(1, Math.round(rect.height || window.innerHeight));
      const isMobileNow = window.innerWidth < 1024;
      const profile = getMobileRenderProfile({
        tier: qualityState.tier,
        devicePixelRatio: window.devicePixelRatio,
        isMobile: isMobileNow,
        isSoft,
      });
      const pr = profile.pixelRatio;
      renderer.transmissionResolutionScale = profile.transmissionResolutionScale;
      container.setAttribute('data-quality-tier', profile.tier);

      const dimsChanged = w !== lastCanvasW || h !== lastCanvasH;
      if (dimsChanged || pr !== lastPixelRatio) {
        lastCanvasW = w;
        lastCanvasH = h;
        lastPixelRatio = pr;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(pr);
        renderer.setSize(w, h, false);
      }

      if (dimsChanged && rigs.bergamot && rigs.fig) {
        const latestEval = evaluateTargets();
        const latestStage = latestEval.stage;
        applyCollectionHandoffCss(latestStage.collectionHandoffAlpha);
        const activeNow = stateRef.current.activeFlavour;
        currentByFlavour.bergamot = cloneTransform(
          activeNow === 'bergamot'
            ? latestStage.activeBottle
            : latestStage.secondaryBottle,
        );
        currentByFlavour.fig = cloneTransform(
          activeNow === 'fig'
            ? latestStage.activeBottle
            : latestStage.secondaryBottle,
        );
        applyRigTransform(
          rigs.bergamot,
          currentByFlavour.bergamot,
          activeNow === 'bergamot',
        );
        applyRigTransform(
          rigs.fig,
          currentByFlavour.fig,
          activeNow === 'fig',
        );
      }
      if (resizeRafId) {
        window.cancelAnimationFrame(resizeRafId);
      }
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = 0;
        if (!disposed) {
          layoutDirty = true;
          requestRender();
        }
      });
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        lastTime = performance.now();
        layoutDirty = true;
        requestRender();
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (!disposed) {
        container.style.visibility = 'hidden';
        stateRef.current.onModelsReady?.(false);
        stateRef.current.onWebGLStatus(false);
      }
    };

    const handleContextRestored = () => {
      if (!disposed) {
        layoutDirty = true;
        stateRef.current.onWebGLStatus(true);
        if (rigs.bergamot && rigs.fig) {
          stateRef.current.onModelsReady?.(true);
        }
        requestRender();
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            layoutDirty = true;
            handleResize();
          })
        : null;
    resizeObserver?.observe(container);
    const mainEl = document.querySelector('main');
    if (mainEl) {
      resizeObserver?.observe(mainEl);
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed) {
          layoutDirty = true;
          requestRender();
        }
      });
    }

    const unsubscribeFamilyPoise = subscribeFamilyJarPoise((signal) => {
      familyFocusedFormat = signal.focusedFormat;
      if (!disposed) {
        requestRender();
      }
    });

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerCancel, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    // Preload & decode the two official transparent bottle display assets once,
    // then mount the high-fidelity hybrid Three.js photographic rigs
    void (async () => {
      try {
        await preloadOfficialBottleImages();
        const [calmRig, periodRig] = await Promise.all([
          loadOfficialPhotoBottleRig('bergamot', maxAniso),
          loadOfficialPhotoBottleRig('fig', maxAniso),
        ]);

        if (disposed) {
          calmRig.dispose();
          periodRig.dispose();
          return;
        }

        rigs.bergamot = calmRig;
        rigs.fig = periodRig;
        baseBoundsByFlavour.bergamot.copy(calmRig.normalizedSize);
        baseBoundsByFlavour.fig.copy(periodRig.normalizedSize);

        scene.add(calmRig.group);
        scene.add(periodRig.group);
        hitTargets.push(calmRig.group, periodRig.group);

        if (!isSoft) {
          renderer.compile(scene, camera);
        }

        // Share the exact same cached official high-resolution transparent WebP assets
        // across Collection, Finale, PDP, Cart, Checkout, and Footer (zero duplicate fetches)
        if (!disposed) {
          stateRef.current.onSnapshotsReady?.({
            ...OFFICIAL_BOTTLE_DISPLAY_URLS,
          });
        }

        const latestEval = evaluateTargets();
        const latestStage = latestEval.stage;
        const activeNow = stateRef.current.activeFlavour;
        currentByFlavour.bergamot = cloneTransform(
          activeNow === 'bergamot'
            ? latestStage.activeBottle
            : latestStage.secondaryBottle,
        );
        currentByFlavour.fig = cloneTransform(
          activeNow === 'fig'
            ? latestStage.activeBottle
            : latestStage.secondaryBottle,
        );
        applyRigTransform(
          rigs.bergamot,
          currentByFlavour.bergamot,
          activeNow === 'bergamot',
        );
        applyRigTransform(
          rigs.fig,
          currentByFlavour.fig,
          activeNow === 'fig',
        );
        applyCollectionHandoffCss(latestStage.collectionHandoffAlpha);
        if (latestStage.activeScene !== lastReportedScene) {
          lastReportedScene = latestStage.activeScene;
          stateRef.current.onSceneChange(latestStage.activeScene);
        }
        const initialVisible =
          currentByFlavour.bergamot.opacity > 0.01 ||
          currentByFlavour.fig.opacity > 0.01;
        container.style.visibility = initialVisible ? 'visible' : 'hidden';
        if (initialVisible) {
          canvasCleared = false;
          renderer.render(scene, camera);
        } else {
          renderer.clear();
          canvasCleared = true;
        }

        container.setAttribute('data-models-loaded', 'true');
        container.setAttribute('data-env-source', 'official-photo-hybrid');
        stateRef.current.onModelsReady?.(true);
        layoutDirty = true;
        requestRender();
      } catch (err) {
        console.error('[HappiMe] Failed to load official bottle assets:', err);
        if (!disposed) {
          container.setAttribute('data-models-loaded', 'error');
          stateRef.current.onModelsReady?.(false);
          stateRef.current.onWebGLStatus(false);
        }
      }
    })();

    return () => {
      disposed = true;
      setHeroCursor(false);
      triggerUpdateRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.cancelAnimationFrame(resizeRafId);
      window.clearTimeout(afterDrawTimerId);
      unsubscribeFamilyPoise();
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);

      rigs.bergamot?.dispose();
      rigs.fig?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="product-stage-canvas"
      aria-hidden="true"
      className="fixed inset-0 z-20 pointer-events-none"
    />
  );
}

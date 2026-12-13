import * as THREE from 'three';
import type { FlavourId } from '../data/products';
import { resolveJarOpacityState, TARGET_JAR_WORLD_HEIGHT } from '../utils/jarNormalization';
import {
  computePhotoBottleWorldSize,
  loadDecodedBottleImage,
} from '../utils/officialBottleAssets';

export interface PhotoBottleRig {
  group: THREE.Group;
  flavourId: FlavourId;
  normalizedSize: THREE.Vector3;
  setOpacity: (alpha: number) => void;
  setDepthRole: (role: 'front' | 'back') => void;
  dispose: () => void;
}

function createGroundedContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 118);
  grad.addColorStop(0, 'rgba(6, 18, 24, 0.36)');
  grad.addColorStop(0.5, 'rgba(6, 18, 24, 0.16)');
  grad.addColorStop(0.8, 'rgba(6, 18, 24, 0.03)');
  grad.addColorStop(1, 'rgba(6, 18, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createStudioSilhouetteLiftTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 206, 18, 128, 206, 126);
  grad.addColorStop(0, 'rgba(4, 24, 30, 0.34)');
  grad.addColorStop(0.58, 'rgba(4, 24, 30, 0.16)');
  grad.addColorStop(0.85, 'rgba(4, 24, 30, 0.04)');
  grad.addColorStop(1, 'rgba(4, 24, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a high-fidelity hybrid Three.js photographic bottle rig inside the
 * existing ProductStage WebGL scene & perspective camera.
 *
 * Uses the tightly trimmed, alpha-cleaned official transparent bottle display
 * asset with exact visible-bounds normalization, faithful sRGB color output
 * (`toneMapped: false`), soft grounded contact shadow, and dynamic depth sorting
 * so switching, scrolling, raycasting, and handoffs remain 60 FPS and crisp.
 */
export async function loadOfficialPhotoBottleRig(
  flavourId: FlavourId,
  maxAnisotropy = 4,
): Promise<PhotoBottleRig> {
  const img = await loadDecodedBottleImage(flavourId);
  const worldSize = computePhotoBottleWorldSize(flavourId, TARGET_JAR_WORLD_HEIGHT);

  const texture = new THREE.Texture(img);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  // Main photographic bottle plane sized strictly to visible bottle proportions
  const bottleGeo = new THREE.PlaneGeometry(worldSize.width, worldSize.height, 1, 1);
  const bottleMat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
  });
  const bottleMesh = new THREE.Mesh(bottleGeo, bottleMat);
  bottleMesh.name = `happime_photo_bottle_mesh_${flavourId}`;

  // Subtle studio backdrop lift shadow slightly behind the bottle so the Deep Teal
  // Calm bottle & Pink Period bottle separate cleanly from matching campaign walls
  const liftTex = createStudioSilhouetteLiftTexture();
  const liftGeo = new THREE.PlaneGeometry(
    worldSize.width * 1.18,
    worldSize.height * 1.06,
  );
  const liftMat = new THREE.MeshBasicMaterial({
    map: liftTex,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
  });
  const liftMesh = new THREE.Mesh(liftGeo, liftMat);
  liftMesh.position.set(0.06, -0.08, -0.14);
  liftMesh.raycast = () => {};

  // Grounded studio contact shadow directly under the bottle base
  const contactTex = createGroundedContactShadowTexture();
  const contactGeo = new THREE.CircleGeometry(worldSize.shadowRadius, 36);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    depthTest: true,
    toneMapped: false,
  });
  const contactMesh = new THREE.Mesh(contactGeo, contactMat);
  contactMesh.rotation.x = -Math.PI / 2;
  contactMesh.position.y = worldSize.shadowY;
  contactMesh.raycast = () => {};

  const root = new THREE.Group();
  root.name = `happime_jar_${flavourId}`;
  root.add(contactMesh);
  root.add(liftMesh);
  root.add(bottleMesh);

  let lastAppliedAlpha = -1;
  let lastDepthRole: 'front' | 'back' | null = null;

  const setDepthRole = (role: 'front' | 'back') => {
    if (role === lastDepthRole) return;
    lastDepthRole = role;
    if (role === 'front') {
      contactMesh.renderOrder = 4;
      liftMesh.renderOrder = 5;
      bottleMesh.renderOrder = 6;
    } else {
      contactMesh.renderOrder = 1;
      liftMesh.renderOrder = 2;
      bottleMesh.renderOrder = 3;
    }
  };

  setDepthRole('front');

  const setOpacity = (alpha: number) => {
    const state = resolveJarOpacityState(alpha);
    root.visible = state.visible;
    if (!state.visible) {
      lastAppliedAlpha = 0;
      return;
    }
    if (Math.abs(state.effectiveAlpha - lastAppliedAlpha) < 0.004) return;
    lastAppliedAlpha = state.effectiveAlpha;

    bottleMat.opacity = state.effectiveAlpha;
    liftMat.opacity = 0.44 * state.effectiveAlpha;
    contactMat.opacity = 0.3 * state.effectiveAlpha;
  };

  const dispose = () => {
    bottleGeo.dispose();
    bottleMat.dispose();
    texture.dispose();
    liftGeo.dispose();
    liftMat.dispose();
    liftTex.dispose();
    contactGeo.dispose();
    contactMat.dispose();
    contactTex.dispose();
  };

  return {
    group: root,
    flavourId,
    normalizedSize: new THREE.Vector3(
      worldSize.width,
      worldSize.height,
      worldSize.depth,
    ),
    setOpacity,
    setDepthRole,
    dispose,
  };
}

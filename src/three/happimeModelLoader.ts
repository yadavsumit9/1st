import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FlavourId } from '../data/products';
import {
  computeJarNormalization,
  resolveJarOpacityState,
  TARGET_JAR_WORLD_HEIGHT,
} from '../utils/jarNormalization';
import {
  getHappimeAssetURL,
  type HappimeAssetKey,
} from './happimeAssetLoader';

THREE.Cache.enabled = true;

export interface ProductRig {
  group: THREE.Group;
  flavourId: FlavourId;
  normalizedSize: THREE.Vector3;
  setOpacity: (alpha: number) => void;
  dispose: () => void;
}

interface TrackedMaterialState {
  material: THREE.Material;
  baseTransparent: boolean;
  baseOpacity: number;
  baseDepthWrite: boolean;
  baseTransmission: number | null;
  isTransmissive: boolean;
  isLabel: boolean;
  isFoil: boolean;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 118);
  grad.addColorStop(0, 'rgba(8, 12, 22, 0.36)');
  grad.addColorStop(0.5, 'rgba(8, 12, 22, 0.16)');
  grad.addColorStop(0.8, 'rgba(8, 12, 22, 0.03)');
  grad.addColorStop(1, 'rgba(8, 12, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function flavourToAssetKey(flavourId: FlavourId): Exclude<HappimeAssetKey, 'hdr'> {
  return flavourId === 'bergamot' ? 'calm' : 'period';
}

/**
 * Loads the decoded neutral studio HDR environment into a PMREM texture for
 * realistic clear-plastic refraction and silver-foil metallic reflections.
 * Intended strictly for scene.environment (never replaces visible website backgrounds).
 */
export async function loadNeutralStudioEnvironment(
  renderer: THREE.WebGLRenderer,
): Promise<{ envTarget: THREE.WebGLRenderTarget; source: 'hdr' | 'room-fallback' }> {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  try {
    const hdrUrl = await getHappimeAssetURL('hdr');
    const hdrLoader = new HDRLoader();
    hdrLoader.setDataType(THREE.HalfFloatType);

    const hdrTexture = await new Promise<THREE.DataTexture>((resolve, reject) => {
      hdrLoader.load(hdrUrl, resolve, undefined, reject);
    });
    hdrTexture.mapping = THREE.EquirectangularReflectionMapping;

    const envTarget = pmrem.fromEquirectangular(hdrTexture);
    hdrTexture.dispose();
    pmrem.dispose();
    return { envTarget, source: 'hdr' };
  } catch (err) {
    console.warn('[HappiMe] HDR studio environment fallback to RoomEnvironment:', err);
    const room = new RoomEnvironment();
    const envTarget = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
    return { envTarget, source: 'room-fallback' };
  }
}

/**
 * Patches transmissive clear PET materials ONLY for empty-background transparent
 * canvas pixels (material.transmissionAlpha < 0.99) so premultiplied WebGL compositing
 * never adds milky white haze over royal-blue or pink CSS backgrounds, while keeping
 * KHR_materials_transmission, IOR 1.49, volume refraction, and foil visibility 100% intact.
 */
function applyClearPetCanvasAlphaFix(mat: THREE.MeshPhysicalMaterial): void {
  mat.customProgramCacheKey = () => 'happime-clear-pet-alpha-v1';
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #ifdef OPAQUE
      diffuseColor.a = 1.0;
      #endif
      #ifdef USE_TRANSMISSION
      diffuseColor.a *= material.transmissionAlpha;
      if ( material.transmissionAlpha < 0.99 ) {
        float viewGrazing = 1.0 - clamp( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 0.0, 1.0 );
        float fresnelRim = pow( viewGrazing, 2.0 );
        vec3 balancedSpec = outgoingLight * ( 0.34 + 0.66 * fresnelRim );
        float specMax = max( balancedSpec.r, max( balancedSpec.g, balancedSpec.b ) );
        float edgeOcclusion = fresnelRim * 0.30;
        float glassAlpha = clamp( max( diffuseColor.a, max( specMax, 0.09 ) + edgeOcclusion ), 0.0, 0.92 );
        outgoingLight = min( balancedSpec, vec3( glassAlpha ) );
        diffuseColor.a = glassAlpha;
      }
      #endif
      gl_FragColor = vec4( outgoingLight, diffuseColor.a );
      `,
    );
  };
}

function enhancePreservedMaterial(
  mat: THREE.Material,
  maxAnisotropy: number,
): TrackedMaterialState {
  const nameLower = (mat.name || '').toLowerCase();
  const isLabel = nameLower.includes('label');
  const isFoil = nameLower.includes('foil') || nameLower.includes('aluminum');
  const phys = mat as THREE.MeshPhysicalMaterial;
  const isTransmissive =
    typeof phys.transmission === 'number' && phys.transmission > 0;

  // Keep embedded photo-derived label textures in sRGB with maximum crispness
  if ('map' in mat && mat.map instanceof THREE.Texture) {
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.map.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
    mat.map.needsUpdate = true;
  }

  // Calibrated neutral studio HDR response per material class:
  // - Printed satin laminate label stays deep, rich, and true-to-photo
  // - Crinkled metallic aluminum foil preserves crisp bright/dark specular contrast
  // - Clear PET jar wall & screw cap stay crystal-clear with refined studio highlights
  if (mat instanceof THREE.MeshStandardMaterial) {
    if (isLabel) {
      mat.envMapIntensity = 0.36;
    } else if (isFoil) {
      mat.envMapIntensity = 0.78;
    } else if (isTransmissive) {
      mat.envMapIntensity = 0.72;
      applyClearPetCanvasAlphaFix(phys);
    } else {
      mat.envMapIntensity = 0.65;
    }
    mat.needsUpdate = true;
  }

  return {
    material: mat,
    baseTransparent: mat.transparent,
    baseOpacity: mat.opacity,
    baseDepthWrite: mat.depthWrite,
    baseTransmission: isTransmissive ? phys.transmission : null,
    isTransmissive,
    isLabel,
    isFoil,
  };
}

/**
 * Loads one decoded HappiMe V2 realistic GLB jar model, preserving all imported
 * KHR_materials_transmission / ior / volume / clearcoat PBR materials and
 * applying uniform bounding-box scaling centered at origin.
 */
export async function loadHappimeJarRig(
  flavourId: FlavourId,
  maxAnisotropy = 4,
): Promise<ProductRig> {
  const assetKey = flavourToAssetKey(flavourId);
  const glbUrl = await getHappimeAssetURL(assetKey);
  const loader = new GLTFLoader();

  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.load(glbUrl, resolve, undefined, reject);
  });

  const importedScene = gltf.scene;
  importedScene.updateMatrixWorld(true);

  const rawBox = new THREE.Box3().setFromObject(importedScene);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  const rawCenter = rawBox.getCenter(new THREE.Vector3());

  const norm = computeJarNormalization(
    rawSize,
    rawCenter,
    TARGET_JAR_WORLD_HEIGHT,
  );

  // Uniform scaling preserves exact original jar proportions (zero stretching)
  importedScene.scale.setScalar(norm.uniformScale);
  importedScene.position.set(norm.offset.x, norm.offset.y, norm.offset.z);

  const trackedMaterials: TrackedMaterialState[] = [];
  const seenMaterials = new Set<THREE.Material>();

  importedScene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat || seenMaterials.has(mat)) continue;
      seenMaterials.add(mat);
      trackedMaterials.push(enhancePreservedMaterial(mat, maxAnisotropy));
    }
    // Ensure opaque internal foil & label render cleanly before transmissive PET walls
    const primaryMat = mats[0] as THREE.MeshPhysicalMaterial | undefined;
    if (primaryMat && typeof primaryMat.transmission === 'number' && primaryMat.transmission > 0) {
      obj.renderOrder = 3;
    } else {
      obj.renderOrder = 1;
    }
  });

  const root = new THREE.Group();
  root.name = `happime_jar_${flavourId}`;
  root.add(importedScene);

  // Soft grounded studio contact shadow hugging directly under the jar base
  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.CircleGeometry(norm.shadowRadius, 36);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = norm.shadowY;
  shadowMesh.renderOrder = 0;
  root.add(shadowMesh);

  let lastAppliedAlpha = -1;

  const setOpacity = (alpha: number) => {
    const state = resolveJarOpacityState(alpha);
    root.visible = state.visible;
    if (!state.visible) {
      lastAppliedAlpha = 0;
      return;
    }
    if (Math.abs(state.effectiveAlpha - lastAppliedAlpha) < 0.004) return;
    lastAppliedAlpha = state.effectiveAlpha;

    shadowMat.opacity = 0.28 * state.effectiveAlpha;

    for (const entry of trackedMaterials) {
      const mat = entry.material;
      if (state.preserveImportedTransmission) {
        if (mat.transparent !== entry.baseTransparent) {
          mat.transparent = entry.baseTransparent;
          mat.needsUpdate = true;
        }
        mat.opacity = entry.baseOpacity;
        mat.depthWrite = entry.baseDepthWrite;
        if (entry.baseTransmission !== null) {
          (mat as THREE.MeshPhysicalMaterial).transmission = entry.baseTransmission;
        }
      } else {
        if (!mat.transparent) {
          mat.transparent = true;
          mat.needsUpdate = true;
        }
        mat.opacity = entry.baseOpacity * state.effectiveAlpha;
        mat.depthWrite = false;
        if (entry.baseTransmission !== null) {
          (mat as THREE.MeshPhysicalMaterial).transmission =
            entry.baseTransmission * state.effectiveAlpha;
        }
      }
    }
  };

  const dispose = () => {
    importedScene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture) {
            value.dispose();
          }
        }
        mat.dispose();
      }
    });
    shadowGeo.dispose();
    shadowMat.dispose();
    shadowTex.dispose();
  };

  return {
    group: root,
    flavourId,
    normalizedSize: new THREE.Vector3(
      norm.normalizedSize.x,
      norm.normalizedSize.y,
      norm.normalizedSize.z,
    ),
    setOpacity,
    dispose,
  };
}

/**
 * Configures restrained neutral white studio accent lights that let the decoded
 * happime-neutral-studio.hdr drive reflections and foil contrast without blowing out
 * highlights or tinting packaging colours.
 */
export function addNeutralStudioLights(scene: THREE.Scene): void {
  const hemi = new THREE.HemisphereLight(0xffffff, 0xdbe2ec, 0.18);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 0.44);
  keyLight.position.set(3.6, 5.2, 5.8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xf6f9ff, 0.34);
  rimLight.position.set(-4.2, 2.8, -3.4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xffffff, 0.14);
  fillLight.position.set(-3.2, 0.2, 4.5);
  scene.add(fillLight);
}

/**
 * Captures crisp transparent PNG snapshots of both already-loaded HappiMe V2 jars
 * directly from the active ProductStage renderer & neutral HDR scene — zero second
 * WebGL context, zero duplicate GLB parsing, and guaranteed visual parity with 3D.
 */
export function captureJarSnapshotsFromStage(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  rigs: Record<FlavourId, ProductRig>,
): Record<FlavourId, string> | null {
  const snapW = 460;
  const snapH = 520;
  const prevSize = renderer.getSize(new THREE.Vector2());
  const prevPixelRatio = renderer.getPixelRatio();

  try {
    const snapCamera = new THREE.PerspectiveCamera(26, snapW / snapH, 0.1, 30);
    snapCamera.position.set(0, 0.1, 6.8);
    snapCamera.lookAt(0, 0, 0);

    renderer.setPixelRatio(1);
    renderer.setSize(snapW, snapH, false);

    const result = {} as Record<FlavourId, string>;
    for (const id of ['bergamot', 'fig'] as FlavourId[]) {
      const otherId: FlavourId = id === 'bergamot' ? 'fig' : 'bergamot';
      rigs[otherId].setOpacity(0);
      rigs[id].group.position.set(0, 0, 0);
      rigs[id].group.rotation.set(0.05, -0.08, 0);
      rigs[id].group.scale.setScalar(1);
      rigs[id].setOpacity(1);

      renderer.render(scene, snapCamera);
      result[id] = renderer.domElement.toDataURL('image/png');
    }

    return result;
  } catch (err) {
    console.warn('[HappiMe] Stage snapshot capture skipped:', err);
    return null;
  } finally {
    renderer.setPixelRatio(prevPixelRatio);
    renderer.setSize(prevSize.x, prevSize.y, false);
  }
}

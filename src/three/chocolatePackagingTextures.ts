import * as THREE from 'three';
import type { FlavourId } from '../data/products';

export const PAPER_LABEL_ASSET_URLS: Record<FlavourId, string> = {
  bergamot: '/assets/chocolate/calm-bite-paper-label.webp',
  fig: '/assets/chocolate/period-bite-paper-label.webp',
};

/** Deterministic hash in [0, 1) for matte paper fiber grain. */
function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Draws realistic uncoated / lightly satin white confectionery paper stock
 * with subtle organic fiber grain and gentle edge roll-off (NEVER metallic).
 */
function paintMattePaperStock(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  warmTint: [number, number, number],
): void {
  // Subtle vertical luminance roll-off across the paper band height
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(
    0,
    `rgb(${warmTint[0] - 5}, ${warmTint[1] - 5}, ${warmTint[2] - 4})`,
  );
  grad.addColorStop(
    0.1,
    `rgb(${warmTint[0]}, ${warmTint[1]}, ${warmTint[2]})`,
  );
  grad.addColorStop(
    0.5,
    `rgb(${Math.min(255, warmTint[0] + 2)}, ${Math.min(255, warmTint[1] + 2)}, ${Math.min(255, warmTint[2] + 2)})`,
  );
  grad.addColorStop(
    0.9,
    `rgb(${warmTint[0]}, ${warmTint[1]}, ${warmTint[2]})`,
  );
  grad.addColorStop(
    1,
    `rgb(${warmTint[0] - 6}, ${warmTint[1] - 6}, ${warmTint[2] - 5})`,
  );
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Fine matte paper fiber specks (gives print tactile realism under macro light)
  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const n1 = (hash2(x * 0.65, y * 0.65) - 0.5) * 6.5;
      const n2 = (hash2(x * 0.14 + 31, y * 0.42 + 17) - 0.5) * 4.0;
      const delta = n1 + n2;
      d[idx] = Math.max(0, Math.min(255, Math.round(d[idx] + delta)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(d[idx + 1] + delta)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(d[idx + 2] + delta)));
    }
  }
  ctx.putImageData(img, 0, 0);

  // Ultra-subtle cut paper border highlight at top & bottom edges of the band
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillRect(0, 0, width, 3);
  ctx.fillStyle = 'rgba(120, 114, 108, 0.12)';
  ctx.fillRect(0, height - 3, width, 3);
}

/**
 * Draws the reconstructed front printed white paper band artwork onto a canvas:
 * - Happy Calm Bites (`bergamot`):
 *     Left portion: thin dark blue-green "Calm"
 *     Right portion: large heavy teal / cyan-blue "Bite"
 * - Happy Period Bites (`fig`):
 *     Left portion: two-line thin red-pink "LOVE" / "YOUR"
 *     Right portion: two-line bold heavy red-pink "PERIOD" / "DAYS"
 *
 * Central overlap margin around x = 48..51% stays clean white so the physical
 * overlapping paper seam splits cleanly between the left and right word groups.
 */
export function renderPaperLabelCanvas(
  flavour: FlavourId,
  width = 1024,
  height = 512,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const isCalm = flavour === 'bergamot';
  paintMattePaperStock(
    ctx,
    width,
    height,
    isCalm ? [249, 248, 245] : [250, 248, 249],
  );

  ctx.textBaseline = 'middle';
  const fontFamily =
    '"Plus Jakarta Sans", "Montserrat", "Inter", "Helvetica Neue", Arial, sans-serif';

  if (isCalm) {
    // Left portion: "Calm" — relatively thin, dark blue-green lettering
    ctx.save();
    ctx.fillStyle = '#0E4E5C';
    ctx.font = `300 ${Math.round(height * 0.34)}px ${fontFamily}`;
    ctx.textAlign = 'right';
    ctx.fillText('Calm', width * 0.458, height * 0.515);
    ctx.restore();

    // Right portion: "Bite" — large, heavy teal / cyan-blue lettering
    ctx.save();
    ctx.fillStyle = '#0896B8';
    ctx.font = `800 ${Math.round(height * 0.44)}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText('Bite', width * 0.516, height * 0.505);
    ctx.restore();
  } else {
    // Left portion: two lines "LOVE" / "YOUR" — relatively thin red-pink lettering
    ctx.save();
    ctx.fillStyle = '#D93768';
    ctx.font = `300 ${Math.round(height * 0.255)}px ${fontFamily}`;
    ctx.textAlign = 'right';
    ctx.fillText('LOVE', width * 0.456, height * 0.365);
    ctx.fillText('YOUR', width * 0.456, height * 0.655);
    ctx.restore();

    // Right portion: two lines "PERIOD" / "DAYS" — bold, heavy red-pink lettering
    ctx.save();
    ctx.fillStyle = '#C91D52';
    ctx.font = `800 ${Math.round(height * 0.27)}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText('PERIOD', width * 0.514, height * 0.362);
    ctx.fillText('DAYS', width * 0.514, height * 0.655);
    ctx.restore();
  }

  return canvas;
}

/**
 * Generates subtle linear matte paper-grain normal & roughness maps
 * so the printed paper band responds like real uncoated/lightly satin paper
 * under studio lighting (roughness ~0.78..0.90, metalness ~0.02).
 */
export function createMattePaperMicroMaps(maxAnisotropy: number): {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const size = 256;
  const height = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const normalData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fine = hash2(x * 1.13 + 5.2, y * 1.13 + 8.7);
      const fiberH = hash2(Math.floor(x * 0.28), y * 0.92) * 0.55;
      const fiberV = hash2(x * 0.92, Math.floor(y * 0.28)) * 0.45;
      const h = fine * 0.55 + (fiberH + fiberV) * 0.45;
      height[y * size + x] = h;

      // Matte paper roughness 0.78..0.90
      const rVal = Math.round((0.8 + (h - 0.5) * 0.11) * 255);
      const idx = (y * size + x) * 4;
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const at = (x: number, y: number) =>
    height[((y + size) % size) * size + ((x + size) % size)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dX = (at(x + 1, y) - at(x - 1, y)) * 0.65;
      const dY = (at(x, y + 1) - at(x, y - 1)) * 0.65;
      let nx = -dX;
      let ny = -dY;
      let nz = 1.0;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const idx = (y * size + x) * 4;
      normalData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(4, 2);
  normalMap.anisotropy = Math.min(4, maxAnisotropy);
  normalMap.generateMipmaps = true;
  normalMap.minFilter = THREE.LinearMipmapLinearFilter;
  normalMap.magFilter = THREE.LinearFilter;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 2);
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);
  roughnessMap.generateMipmaps = true;
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.magFilter = THREE.LinearFilter;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

export interface PaperLabelTextureBundle {
  textures: Record<FlavourId, THREE.Texture>;
  dispose: () => void;
}

/**
 * Creates immediately-ready cached SRGB label textures for both Happy Calm Bites
 * and Happy Period Bites, then upgrades seamlessly from the static WebP assets
 * under `/assets/chocolate/*.webp` (so frame 1 is always razor-sharp and replacing
 * the WebP files later automatically updates the 3D wrapper).
 */
export function createPaperLabelTextures(
  maxAnisotropy: number,
  onTextureUpdated?: () => void,
): PaperLabelTextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const disposables: THREE.Texture[] = [];

  const configureTexture = (tex: THREE.Texture) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = aniso;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  // Synchronous CanvasTexture pre-seed guarantees instant crisp rendering on frame 1
  const textures: Record<FlavourId, THREE.Texture> = {
    bergamot: configureTexture(
      new THREE.CanvasTexture(renderPaperLabelCanvas('bergamot')),
    ),
    fig: configureTexture(
      new THREE.CanvasTexture(renderPaperLabelCanvas('fig')),
    ),
  };
  disposables.push(textures.bergamot, textures.fig);

  // Also load the static WebP label artwork files asynchronously & upgrade cleanly
  let isDisposed = false;
  const loader = new THREE.TextureLoader();

  for (const id of ['bergamot', 'fig'] as FlavourId[]) {
    loader.load(
      PAPER_LABEL_ASSET_URLS[id],
      (loadedTex) => {
        if (isDisposed) {
          loadedTex.dispose();
          return;
        }
        configureTexture(loadedTex);
        textures[id] = loadedTex;
        disposables.push(loadedTex);
        onTextureUpdated?.();
      },
      undefined,
      () => {
        // Keep the synchronous canvas-rendered texture as clean fallback
      },
    );
  }

  return {
    textures,
    dispose() {
      isDisposed = true;
      for (const tex of disposables) {
        tex.dispose();
      }
    },
  };
}

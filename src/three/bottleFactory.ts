import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FLAVOURS, type FlavourId, type FlavourProduct } from '../data/products';
import { BRAND_NAME } from '../utils/brandName';

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

/**
 * Generates a razor-sharp 2048x1024 wrap-around cotton-paper label texture
 * covering both the front display face and authentic rear composition panel.
 */
function createWrapLabelTexture(
  product: FlavourProduct,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const spec = product.bottle3D;

  // Cotton paper base
  ctx.fillStyle = spec.labelPaper;
  ctx.fillRect(0, 0, width, height);

  // Subtle tactile cotton-paper micro-grain
  ctx.save();
  for (let i = 0; i < 4200; i++) {
    const gx = (i * 733) % width;
    const gy = (i * 419) % height;
    ctx.fillStyle =
      product.id === 'bergamot'
        ? 'rgba(24, 26, 23, 0.022)'
        : 'rgba(244, 239, 239, 0.026)';
    ctx.fillRect(gx, gy, 2, 1);
  }
  ctx.restore();

  // Top & bottom debossed border hairlines across full wrap
  ctx.strokeStyle = spec.labelBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.lineTo(width, 34);
  ctx.moveTo(0, height - 34);
  ctx.lineTo(width, height - 34);
  ctx.stroke();

  // CylinderGeometry UV convention:
  // u = 0.5 faces +Z (Front center), u = 0.0 / 1.0 faces -Z (Back center)
  // Front panel spans x = [560 .. 1488] (centered at 1024)
  const frontCenterX = width * 0.5;

  // Outer architectural frame for front panel
  ctx.strokeStyle = spec.labelBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(frontCenterX - 410, 74, 820, height - 148);
  ctx.strokeRect(frontCenterX - 396, 88, 792, height - 176);

  // Fallback 3D procedural label copy (used only if GLB assets cannot load)
  const lockedLabel =
    product.id === 'bergamot'
      ? {
          brand: BRAND_NAME,
          location: 'INDIA',
          partA: 'Happy Calm',
          partB: 'Bites',
          fullName: 'Happy Calm Bites',
          subtitle: 'DARK CHOCOLATE BITES',
          volumeAbv: 'PRODUCT 01    ·    DARK CHOCOLATE BITES    ·    INDIA',
          batchCode: 'PRODUCT 01 · CALM BITES',
          ingredientsLine:
            'Dark Chocolate, Blended Magnesium, Blended Calcium, Sodium & Potassium. Complete legal ingredient declaration pending final packaging approval.',
          categoryLabel: 'Dark Chocolate Bites',
          nutritionNote: 'Pending verification',
          packNote: 'Pending final pack approval',
          originLine: 'HappiMe · Product 01 · Dark Chocolate Bites · India',
        }
      : {
          brand: BRAND_NAME,
          location: 'INDIA',
          partA: 'Happy Period',
          partB: 'Bites',
          fullName: 'Happy Period Bites',
          subtitle: 'DARK CHOCOLATE BITES',
          volumeAbv: 'PRODUCT 02    ·    DARK CHOCOLATE BITES    ·    INDIA',
          batchCode: 'PRODUCT 02 · PERIOD BITES',
          ingredientsLine:
            'Dark Chocolate, Blended Magnesium, Sodium & Potassium, Blended Iron. Complete legal ingredient declaration pending final packaging approval.',
          categoryLabel: 'Dark Chocolate Bites',
          nutritionNote: 'Pending verification',
          packNote: 'Pending final pack approval',
          originLine: 'HappiMe · Product 02 · Dark Chocolate Bites · India',
        };

  // Edition & Origin header
  ctx.fillStyle = spec.labelAccent;
  ctx.textAlign = 'center';
  ctx.font = '500 24px "Manrope", sans-serif';
  ctx.fillText(
    `${product.bottle3D.editionNumber}   ·   ${lockedLabel.location}`,
    frontCenterX,
    172,
  );

  // Monumental Brand Wordmark
  ctx.fillStyle = spec.labelInk;
  ctx.font = '700 124px "Bricolage Grotesque", sans-serif';
  ctx.fillText(lockedLabel.brand, frontCenterX, 336);

  // Subtle decorative hairline rule
  ctx.strokeStyle = spec.labelAccent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(frontCenterX - 180, 386);
  ctx.lineTo(frontCenterX - 28, 386);
  ctx.moveTo(frontCenterX + 28, 386);
  ctx.lineTo(frontCenterX + 180, 386);
  ctx.stroke();

  // Minimalist diamond emblem
  ctx.save();
  ctx.translate(frontCenterX, 386);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = spec.labelAccent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-9, -9, 18, 18);
  ctx.restore();

  // Product Name (two-line display lockup)
  ctx.fillStyle = spec.labelInk;
  ctx.font = '700 66px "Bricolage Grotesque", sans-serif';
  ctx.fillText(lockedLabel.partA, frontCenterX, 492);
  ctx.font = '700 72px "Bricolage Grotesque", sans-serif';
  ctx.fillText(lockedLabel.partB, frontCenterX, 568);

  // Subtitle
  ctx.fillStyle = spec.labelAccent;
  ctx.font = '600 23px "Manrope", sans-serif';
  ctx.fillText(lockedLabel.subtitle, frontCenterX, 646);

  // Descriptor
  ctx.fillStyle = spec.labelInk;
  ctx.globalAlpha = 0.78;
  ctx.font = '500 22px "Manrope", sans-serif';
  ctx.fillText('DARK CHOCOLATE WITH SELECTED MINERALS', frontCenterX, 718);
  ctx.globalAlpha = 1;

  // Fine bottom divider inside front frame
  ctx.strokeStyle = spec.labelBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(frontCenterX - 310, 774);
  ctx.lineTo(frontCenterX + 310, 774);
  ctx.stroke();

  // Bottom specs row
  ctx.fillStyle = spec.labelInk;
  ctx.font = '500 24px "Manrope", sans-serif';
  ctx.fillText(lockedLabel.volumeAbv, frontCenterX, 836);

  ctx.fillStyle = spec.labelAccent;
  ctx.font = '500 19px "Manrope", sans-serif';
  ctx.fillText(lockedLabel.batchCode, frontCenterX, 888);

  // =========================================================================
  // BACK PANEL (centered on the UV seam x = 0 / x = 2048 so it faces -Z cleanly)
  // Helper renders symmetrically across both seam halves
  // =========================================================================
  const drawBackPanelAt = (cx: number) => {
    ctx.save();
    ctx.strokeStyle = spec.labelBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 340, 96, 680, height - 192);

    ctx.textAlign = 'center';
    ctx.fillStyle = spec.labelAccent;
    ctx.font = '500 22px "Manrope", sans-serif';
    ctx.fillText(`${lockedLabel.brand}  ·  ${spec.editionNumber}`, cx, 174);

    ctx.fillStyle = spec.labelInk;
    ctx.font = '700 48px "Bricolage Grotesque", sans-serif';
    ctx.fillText(lockedLabel.fullName, cx, 240);

    ctx.strokeStyle = spec.labelBorder;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 240, 276);
    ctx.lineTo(cx + 240, 276);
    ctx.stroke();

    // Ingredient Highlights heading & wrapped text
    ctx.fillStyle = spec.labelAccent;
    ctx.font = '600 20px "Manrope", sans-serif';
    ctx.fillText('INGREDIENT HIGHLIGHTS', cx, 332);

    ctx.fillStyle = spec.labelInk;
    ctx.globalAlpha = 0.86;
    ctx.font = '400 22px "Manrope", sans-serif';
    const nextY = drawWrappedText(
      ctx,
      lockedLabel.ingredientsLine,
      cx,
      378,
      560,
      34,
    );
    ctx.globalAlpha = 1;

    // Key product specs table
    const specStartY = Math.max(nextY + 26, 515);
    const rows: [string, string][] = [
      ['CATEGORY', lockedLabel.categoryLabel],
      ['NUTRITION', lockedLabel.nutritionNote],
      ['PACK & STORAGE', lockedLabel.packNote],
    ];

    ctx.textAlign = 'left';
    let rowY = specStartY;
    for (const [label, val] of rows) {
      ctx.strokeStyle = spec.labelBorder;
      ctx.beginPath();
      ctx.moveTo(cx - 270, rowY - 28);
      ctx.lineTo(cx + 270, rowY - 28);
      ctx.stroke();

      ctx.fillStyle = spec.labelAccent;
      ctx.font = '600 18px "Manrope", sans-serif';
      ctx.fillText(label, cx - 270, rowY + 4);

      ctx.fillStyle = spec.labelInk;
      ctx.font = '400 20px "Manrope", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(val, cx + 270, rowY + 4);
      ctx.textAlign = 'left';
      rowY += 56;
    }

    // Minimalist barcode & origin footer
    ctx.textAlign = 'center';
    ctx.fillStyle = spec.labelInk;
    ctx.globalAlpha = 0.72;
    ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(lockedLabel.originLine, cx, 780);

    // Subtle crisp vertical barcode lines
    const barStartX = cx - 95;
    const barPattern = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 1, 2, 4, 1, 2];
    let bx = barStartX;
    for (let i = 0; i < barPattern.length; i++) {
      const w = barPattern[i] * 2;
      if (i % 2 === 0) {
        ctx.fillRect(bx, 808, w, 58);
      }
      bx += w + 3;
    }
    ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      product.id === 'bergamot' ? '8 054192 010750' : '8 054192 020757',
      cx,
      892,
    );
    ctx.restore();
  };

  drawBackPanelAt(0);
  drawBackPanelAt(width);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function createNeckBandTexture(
  product: FlavourProduct,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const spec = product.bottle3D;

  ctx.fillStyle = spec.labelPaper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = spec.labelAccent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(canvas.width, 20);
  ctx.moveTo(0, canvas.height - 20);
  ctx.lineTo(canvas.width, canvas.height - 20);
  ctx.stroke();

  ctx.fillStyle = spec.labelInk;
  ctx.textAlign = 'center';
  ctx.font = '700 40px "Bricolage Grotesque", sans-serif';
  ctx.fillText(
    `${BRAND_NAME}  ·  ${spec.editionNumber}`,
    canvas.width * 0.5,
    112,
  );
  ctx.font = '500 32px "Manrope", sans-serif';
  ctx.fillStyle = spec.labelAccent;
  ctx.fillText(product.abv.toUpperCase(), 0, 108);
  ctx.fillText(product.abv.toUpperCase(), canvas.width, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createBrushedMetalBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 115 + ((y * 37) % 28);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(18, 16, 14, 0.56)');
  grad.addColorStop(0.45, 'rgba(18, 16, 14, 0.24)');
  grad.addColorStop(0.8, 'rgba(18, 16, 14, 0.05)');
  grad.addColorStop(1, 'rgba(18, 16, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export interface BottleRig {
  group: THREE.Group;
  flavourId: FlavourId;
  setOpacity: (alpha: number) => void;
  dispose: () => void;
}

/**
 * Builds an architectural 9-part procedural 3D luxury apéritif bottle.
 * Centered vertically around y = 0 (total height ~3.45 units) for smooth orbital rotation.
 */
export function createLuxuryBottle(
  flavourId: FlavourId,
  maxAnisotropy = 4,
): BottleRig {
  const product = FLAVOURS[flavourId];
  const spec = product.bottle3D;

  const root = new THREE.Group();
  root.name = `bottle_${flavourId}`;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const yOffset = -1.72; // centers bottle vertically at origin

  // 1. Outer Sculpted Apéritif Glass Vessel (LatheGeometry)
  const glassPoints = [
    new THREE.Vector2(0.0, 0.0 + yOffset),
    new THREE.Vector2(0.47, 0.0 + yOffset),
    new THREE.Vector2(0.51, 0.04 + yOffset),
    new THREE.Vector2(0.525, 0.14 + yOffset),
    new THREE.Vector2(0.525, 1.98 + yOffset),
    new THREE.Vector2(0.515, 2.16 + yOffset),
    new THREE.Vector2(0.45, 2.34 + yOffset),
    new THREE.Vector2(0.31, 2.52 + yOffset),
    new THREE.Vector2(0.195, 2.70 + yOffset),
    new THREE.Vector2(0.175, 2.86 + yOffset),
    new THREE.Vector2(0.172, 3.16 + yOffset),
    new THREE.Vector2(0.195, 3.20 + yOffset),
    new THREE.Vector2(0.195, 3.27 + yOffset),
    new THREE.Vector2(0.165, 3.28 + yOffset),
  ];
  const glassGeo = new THREE.LatheGeometry(glassPoints, 48);
  geometries.push(glassGeo);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.glassColor),
    roughness: 0.07,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
    envMapIntensity: 1.45,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  materials.push(glassMat);

  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.renderOrder = 4;
  root.add(glassMesh);

  // 2. Heavy Optical Glass Base Punt
  const puntPoints = [
    new THREE.Vector2(0.0, 0.19 + yOffset),
    new THREE.Vector2(0.26, 0.15 + yOffset),
    new THREE.Vector2(0.47, 0.03 + yOffset),
    new THREE.Vector2(0.505, 0.06 + yOffset),
    new THREE.Vector2(0.505, 0.23 + yOffset),
    new THREE.Vector2(0.0, 0.25 + yOffset),
  ];
  const puntGeo = new THREE.LatheGeometry(puntPoints, 36);
  geometries.push(puntGeo);

  const puntMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.glassColor),
    roughness: 0.11,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
    transparent: true,
    opacity: 0.78,
  });
  materials.push(puntMat);

  const puntMesh = new THREE.Mesh(puntGeo, puntMat);
  puntMesh.renderOrder = 2;
  root.add(puntMesh);

  // 3. Inner Botanical Elixir Liquid Volume
  const liquidPoints = [
    new THREE.Vector2(0.0, 0.23 + yOffset),
    new THREE.Vector2(0.475, 0.23 + yOffset),
    new THREE.Vector2(0.482, 1.98 + yOffset),
    new THREE.Vector2(0.46, 2.15 + yOffset),
    new THREE.Vector2(0.39, 2.31 + yOffset),
    new THREE.Vector2(0.24, 2.52 + yOffset),
    new THREE.Vector2(0.152, 2.68 + yOffset),
    new THREE.Vector2(0.0, 2.68 + yOffset),
  ];
  const liquidGeo = new THREE.LatheGeometry(liquidPoints, 40);
  geometries.push(liquidGeo);

  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.liquidColor),
    emissive: new THREE.Color(spec.liquidEmissive),
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.7,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.15,
    transparent: true,
    opacity: 0.96,
  });
  materials.push(liquidMat);

  const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
  liquidMesh.renderOrder = 1;
  root.add(liquidMesh);

  // 4. Lower Architectural Glass Fluting (24 instanced vertical ribs)
  const ribCount = 24;
  const ribGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.48, 8);
  geometries.push(ribGeo);
  const ribMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.glassColor),
    roughness: 0.09,
    metalness: 0.08,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  materials.push(ribMat);

  const flutes = new THREE.InstancedMesh(ribGeo, ribMat, ribCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const theta = (i / ribCount) * Math.PI * 2;
    dummy.position.set(
      Math.sin(theta) * 0.518,
      0.42 + yOffset,
      Math.cos(theta) * 0.518,
    );
    dummy.rotation.set(0, theta, 0);
    dummy.updateMatrix();
    flutes.setMatrixAt(i, dummy.matrix);
  }
  flutes.instanceMatrix.needsUpdate = true;
  flutes.computeBoundingSphere();
  flutes.renderOrder = 5;
  root.add(flutes);

  // 5. Crisp Front & Back Cotton-Paper Wrap Label
  const labelTexture = createWrapLabelTexture(product, maxAnisotropy);
  textures.push(labelTexture);

  const labelGeo = new THREE.CylinderGeometry(0.533, 0.533, 1.24, 56, 1, true);
  geometries.push(labelGeo);

  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTexture,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    transparent: true,
    opacity: 1,
  });
  materials.push(labelMat);

  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.y = 1.32 + yOffset;
  labelMesh.rotation.y = Math.PI;
  labelMesh.renderOrder = 6;
  root.add(labelMesh);

  // 6. Brushed Metallic Neck Foil Sleeve
  const bumpTex = createBrushedMetalBumpTexture();
  textures.push(bumpTex);

  const foilPoints = [
    new THREE.Vector2(0.181, 2.86 + yOffset),
    new THREE.Vector2(0.178, 3.16 + yOffset),
    new THREE.Vector2(0.201, 3.20 + yOffset),
    new THREE.Vector2(0.201, 3.285 + yOffset),
    new THREE.Vector2(0.16, 3.29 + yOffset),
  ];
  const foilGeo = new THREE.LatheGeometry(foilPoints, 36);
  geometries.push(foilGeo);

  const foilMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.collarMetal),
    roughness: 0.28,
    metalness: 0.88,
    bumpMap: bumpTex,
    bumpScale: 0.004,
    envMapIntensity: 1.3,
    transparent: true,
    opacity: 1,
  });
  materials.push(foilMat);

  const foilMesh = new THREE.Mesh(foilGeo, foilMat);
  foilMesh.renderOrder = 6;
  root.add(foilMesh);

  // 7. Printed Neck Collar Typography Band
  const neckBandTex = createNeckBandTexture(product, maxAnisotropy);
  textures.push(neckBandTex);

  const neckBandGeo = new THREE.CylinderGeometry(0.183, 0.194, 0.22, 36, 1, true);
  geometries.push(neckBandGeo);

  const neckBandMat = new THREE.MeshStandardMaterial({
    map: neckBandTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.32,
    transparent: true,
    opacity: 1,
  });
  materials.push(neckBandMat);

  const neckBandMesh = new THREE.Mesh(neckBandGeo, neckBandMat);
  neckBandMesh.position.y = 2.75 + yOffset;
  neckBandMesh.rotation.y = Math.PI;
  neckBandMesh.renderOrder = 6;
  root.add(neckBandMesh);

  // 8. Natural Cork Gasket + Heavy Debossed Metallic Crown Cap
  const corkGeo = new THREE.CylinderGeometry(0.165, 0.165, 0.07, 28);
  geometries.push(corkGeo);
  const corkMat = new THREE.MeshStandardMaterial({
    color: 0x9c7c57,
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    opacity: 1,
  });
  materials.push(corkMat);
  const corkMesh = new THREE.Mesh(corkGeo, corkMat);
  corkMesh.position.y = 3.31 + yOffset;
  root.add(corkMesh);

  const capGeo = new THREE.CylinderGeometry(0.205, 0.21, 0.17, 36);
  geometries.push(capGeo);
  const capMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.capMetal),
    roughness: 0.22,
    metalness: 0.9,
    bumpMap: bumpTex,
    bumpScale: 0.003,
    envMapIntensity: 1.35,
    transparent: true,
    opacity: 1,
  });
  materials.push(capMat);
  const capMesh = new THREE.Mesh(capGeo, capMat);
  capMesh.position.y = 3.41 + yOffset;
  capMesh.renderOrder = 7;
  root.add(capMesh);

  // Subtle gold/champagne top rim ring on cap
  const rimGeo = new THREE.TorusGeometry(0.198, 0.011, 12, 36);
  geometries.push(rimGeo);
  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.collarMetal),
    roughness: 0.18,
    metalness: 0.95,
    transparent: true,
    opacity: 1,
  });
  materials.push(rimMat);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = 3.495 + yOffset;
  rimMesh.renderOrder = 7;
  root.add(rimMesh);

  // 9. Soft Grounded Studio Contact Shadow Plane
  const shadowTex = createContactShadowTexture();
  textures.push(shadowTex);
  const shadowGeo = new THREE.CircleGeometry(0.86, 36);
  geometries.push(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  materials.push(shadowMat);
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = yOffset - 0.04;
  shadowMesh.renderOrder = 0;
  root.add(shadowMesh);

  // Track base opacities for clean global fade during section handoffs
  const opacityPairs: Array<{ mat: THREE.Material; base: number }> = [
    { mat: glassMat, base: 0.42 },
    { mat: puntMat, base: 0.78 },
    { mat: liquidMat, base: 0.96 },
    { mat: ribMat, base: 0.48 },
    { mat: labelMat, base: 1.0 },
    { mat: foilMat, base: 1.0 },
    { mat: neckBandMat, base: 1.0 },
    { mat: corkMat, base: 1.0 },
    { mat: capMat, base: 1.0 },
    { mat: rimMat, base: 1.0 },
    { mat: shadowMat, base: 0.42 },
  ];

  const setOpacity = (alpha: number) => {
    const clamped = Math.max(0, Math.min(1, alpha));
    root.visible = clamped > 0.01;
    if (!root.visible) return;
    for (const entry of opacityPairs) {
      entry.mat.opacity = entry.base * clamped;
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { group: root, flavourId, setOpacity, dispose };
}

/**
 * Generates crisp transparent studio PNG snapshots of both 3D bottles using
 * the identical procedural geometry, labels, and lighting rig so Shopping Cards,
 * Cart thumbnails, and the Brand Finale match the live 3D ProductStage 100%.
 */
export function renderBottleSnapshots(): Record<FlavourId, string> | null {
  if (!isWebGLAvailable()) return null;

  const width = 560;
  const height = 780;
  const isSoft = detectSoftwareWebGL();

  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoft,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoft ? 1 : 1.5);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 30);
    camera.position.set(0, 0.15, 7.9);
    camera.lookAt(0, 0.0, 0);

    // 3-point warm/cool luxury studio lighting
    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x3b332b, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(3.8, 5.2, 5.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbe7ff, 1.35);
    rimLight.position.set(-4.2, 2.8, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xfff6ea, 0.75);
    fillLight.position.set(-3.2, -1.0, 4.0);
    scene.add(fillLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const result = {} as Record<FlavourId, string>;

    for (const id of ['bergamot', 'fig'] as FlavourId[]) {
      const rig = createLuxuryBottle(id, maxAniso);
      rig.group.rotation.set(0.03, -0.06, 0);
      scene.add(rig.group);
      renderer.render(scene, camera);
      result[id] = renderer.domElement.toDataURL('image/png');
      scene.remove(rig.group);
      rig.dispose();
    }

    envTarget.dispose();
    renderer.dispose();
    return result;
  } catch {
    return null;
  }
}

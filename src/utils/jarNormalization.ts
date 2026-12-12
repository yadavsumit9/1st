export interface Vec3Like {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface JarNormalizationResult {
  readonly uniformScale: number;
  readonly offset: Vec3Like;
  readonly normalizedSize: Vec3Like;
  readonly shadowY: number;
  readonly shadowRadius: number;
}

/**
 * Target normalized height (in ProductStage world units) for the 123 mm × 89 mm
 * HappiMe V2 cylindrical jars. Chosen so jars occupy ~55–60% of hero height and
 * sit naturally proportional across Story, Ingredients, and 360° Studio without
 * stretching or obscuring UI typography.
 */
export const TARGET_JAR_WORLD_HEIGHT = 2.62;

/**
 * Computes uniform scale and centering offset from a model's measured Box3 so
 * the jar stays strictly proportional (zero axis stretching) and rotates around
 * its exact geometric center (0, 0, 0).
 */
export function computeJarNormalization(
  rawSize: Vec3Like,
  rawCenter: Vec3Like,
  targetHeight = TARGET_JAR_WORLD_HEIGHT,
): JarNormalizationResult {
  const safeHeight =
    Number.isFinite(rawSize.y) && rawSize.y > 1e-6 ? rawSize.y : 0.123;
  const safeX = Number.isFinite(rawSize.x) && rawSize.x > 0 ? rawSize.x : 0.0894;
  const safeZ = Number.isFinite(rawSize.z) && rawSize.z > 0 ? rawSize.z : 0.0894;

  const uniformScale = targetHeight / safeHeight;
  const normalizedWidth = safeX * uniformScale;
  const normalizedDepth = safeZ * uniformScale;
  const normalizedHeight = safeHeight * uniformScale;

  return {
    uniformScale,
    offset: {
      x: -rawCenter.x * uniformScale,
      y: -rawCenter.y * uniformScale,
      z: -rawCenter.z * uniformScale,
    },
    normalizedSize: {
      x: normalizedWidth,
      y: normalizedHeight,
      z: normalizedDepth,
    },
    shadowY: -normalizedHeight * 0.5 - 0.008,
    shadowRadius: Math.max(normalizedWidth, normalizedDepth) * 0.56,
  };
}

export interface MaterialOpacityState {
  readonly visible: boolean;
  readonly preserveImportedTransmission: boolean;
  readonly effectiveAlpha: number;
}

/**
 * Resolves visibility and material opacity behavior so KHR_materials_transmission
 * stays completely intact whenever a jar is shown (including the slightly
 * recessed secondary Hero jar), fading only during section exit handoffs.
 */
export function resolveJarOpacityState(alpha: number): MaterialOpacityState {
  const clamped = Number.isFinite(alpha)
    ? Math.max(0, Math.min(1, alpha))
    : 0;

  if (clamped <= 0.01) {
    return {
      visible: false,
      preserveImportedTransmission: true,
      effectiveAlpha: 0,
    };
  }

  if (clamped >= 0.88) {
    return {
      visible: true,
      preserveImportedTransmission: true,
      effectiveAlpha: 1,
    };
  }

  return {
    visible: true,
    preserveImportedTransmission: false,
    effectiveAlpha: clamped,
  };
}

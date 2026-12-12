/**
 * Adaptive graphics quality controller & mobile render profile selector.
 *
 * Keeps desktop (>= 1024px) 100% locked to its existing render settings while
 * allowing mobile WebGL devices to dynamically step across High / Balanced /
 * Lightweight quality tiers based on measured rolling frame times with
 * hysteresis so transitions never oscillate.
 */

export type QualityTier = 'high' | 'balanced' | 'lightweight';

export interface AdaptiveQualityState {
  tier: QualityTier;
  emaFrameMs: number;
  slowStreak: number;
  fastStreak: number;
  lastChangeMs: number;
}

export interface RenderProfile {
  tier: QualityTier;
  pixelRatio: number;
  transmissionResolutionScale: number;
  enableIdleChocolateFloat: boolean;
  maxMobileDroplets: number;
}

const DOWNGRADE_FRAME_MS = 26;
const UPGRADE_FRAME_MS = 17.5;
const DOWNGRADE_STREAK_REQUIRED = 10;
const UPGRADE_STREAK_REQUIRED = 28;
const TIER_CHANGE_COOLDOWN_MS = 2200;

export interface DeviceCapabilityHints {
  isMobile: boolean;
  isSoft: boolean;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  saveData?: boolean;
  reducedMotion?: boolean;
}

/**
 * Selects the starting quality tier based on device capability hints
 * (CPU cores, RAM, data-saver preference, and software WebGL fallback).
 * Desktop (>= 1024px) is always locked to 'high'.
 */
export function selectInitialQualityTier(
  hints: DeviceCapabilityHints,
): QualityTier {
  if (!hints.isMobile) return 'high';
  if (hints.saveData) return 'lightweight';

  const cores = hints.hardwareConcurrency;
  const mem = hints.deviceMemory;

  if (
    (typeof mem === 'number' && mem > 0 && mem <= 2) ||
    (typeof cores === 'number' && cores > 0 && cores <= 2)
  ) {
    return 'lightweight';
  }

  if (
    hints.isSoft ||
    hints.reducedMotion ||
    (typeof mem === 'number' && mem > 0 && mem <= 4) ||
    (typeof cores === 'number' && cores > 0 && cores <= 4)
  ) {
    return 'balanced';
  }

  return 'high';
}

export function createAdaptiveQualityState(
  initialTier: QualityTier = 'high',
): AdaptiveQualityState {
  return {
    tier: initialTier,
    emaFrameMs: 16.6,
    slowStreak: 0,
    fastStreak: 0,
    lastChangeMs: 0,
  };
}

/**
 * Feeds a measured frame duration (ms) into the hysteresis-protected controller
 * and returns the next state. Ignores isolated spikes from background tabs (> 180ms).
 */
export function recordFrameSample(
  state: AdaptiveQualityState,
  frameMs: number,
  nowMs: number,
): AdaptiveQualityState {
  if (!Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 180) {
    return state;
  }

  const clamped = Math.max(4, Math.min(120, frameMs));
  const emaFrameMs = state.emaFrameMs * 0.82 + clamped * 0.18;

  let slowStreak = emaFrameMs > DOWNGRADE_FRAME_MS ? state.slowStreak + 1 : 0;
  let fastStreak = emaFrameMs < UPGRADE_FRAME_MS ? state.fastStreak + 1 : 0;
  let tier = state.tier;
  let lastChangeMs = state.lastChangeMs;

  const cooldownElapsed =
    lastChangeMs === 0 || nowMs - lastChangeMs >= TIER_CHANGE_COOLDOWN_MS;

  if (cooldownElapsed && slowStreak >= DOWNGRADE_STREAK_REQUIRED) {
    if (tier === 'high') {
      tier = 'balanced';
      slowStreak = 0;
      fastStreak = 0;
      lastChangeMs = nowMs;
    } else if (tier === 'balanced') {
      tier = 'lightweight';
      slowStreak = 0;
      fastStreak = 0;
      lastChangeMs = nowMs;
    }
  } else if (cooldownElapsed && fastStreak >= UPGRADE_STREAK_REQUIRED) {
    if (tier === 'lightweight') {
      tier = 'balanced';
      slowStreak = 0;
      fastStreak = 0;
      lastChangeMs = nowMs;
    } else if (tier === 'balanced') {
      tier = 'high';
      slowStreak = 0;
      fastStreak = 0;
      lastChangeMs = nowMs;
    }
  }

  return {
    tier,
    emaFrameMs,
    slowStreak,
    fastStreak,
    lastChangeMs,
  };
}

/**
 * Computes exact DPR and transmission resolution parameters.
 * Desktop (>= 1024px) always returns the exact locked desktop profile.
 */
export function getMobileRenderProfile(params: {
  tier: QualityTier;
  devicePixelRatio: number;
  isMobile: boolean;
  isSoft: boolean;
}): RenderProfile {
  const { tier, devicePixelRatio, isMobile, isSoft } = params;
  const safeDpr = Math.max(1, devicePixelRatio || 1);

  if (!isMobile) {
    return {
      tier: 'high',
      pixelRatio: isSoft ? 1 : Math.min(safeDpr, 2),
      transmissionResolutionScale: isSoft ? 0.72 : 1.0,
      enableIdleChocolateFloat: true,
      maxMobileDroplets: 4,
    };
  }

  if (tier === 'lightweight') {
    return {
      tier: 'lightweight',
      pixelRatio: 1,
      transmissionResolutionScale: 0.55,
      enableIdleChocolateFloat: false,
      maxMobileDroplets: 0,
    };
  }

  if (tier === 'balanced') {
    return {
      tier: 'balanced',
      pixelRatio: isSoft ? 1 : Math.min(safeDpr, 1.25),
      transmissionResolutionScale: 0.68,
      enableIdleChocolateFloat: true,
      maxMobileDroplets: 2,
    };
  }

  return {
    tier: 'high',
    pixelRatio: isSoft ? 1 : Math.min(safeDpr, 1.5),
    transmissionResolutionScale: isSoft ? 0.65 : 0.85,
    enableIdleChocolateFloat: true,
    maxMobileDroplets: 4,
  };
}

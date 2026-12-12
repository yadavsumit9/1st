export const ABOUT_DIFFERENCE_ASSETS = {
  chocolateMacro: '/src/assets/images/happime_about_chocolate_1796885858473.jpg',
  everydayMoment: '/src/assets/images/happime_everyday_campaign_1796971973010.jpg',
} as const;

export interface MacroParallaxParams {
  viewportProgress: number;
  isMobile: boolean;
  reducedMotion: boolean;
}

export interface MacroParallaxTransform {
  translateYPx: number;
  scale: number;
  cssTransform: string;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Computes normalized [0..1] viewport travel progress for an element as it moves
 * from just entering the bottom of the viewport (0) to leaving the top (1).
 */
export function computeViewportProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
): number {
  const travel = Math.max(1, viewportHeight + Math.max(0, rectHeight));
  const passed = viewportHeight - rectTop;
  return clamp01(passed / travel);
}

/**
 * Computes bounded GPU-compositor-only parallax transform for the Dark Chocolate
 * Macro frame. Overscan scale guarantees image edges never expose container bounds.
 */
export function computeMacroParallaxTransform({
  viewportProgress,
  isMobile,
  reducedMotion,
}: MacroParallaxParams): MacroParallaxTransform {
  if (reducedMotion) {
    return {
      translateYPx: 0,
      scale: 1,
      cssTransform: 'translate3d(0, 0px, 0) scale(1)',
    };
  }

  const p = clamp01(viewportProgress);
  const centered = (p - 0.5) * 2; // -1..+1
  const maxTravelPx = isMobile ? 8 : 18;
  const scale = isMobile ? 1.06 : 1.12;
  const translateYPx = Number((centered * maxTravelPx).toFixed(2));

  return {
    translateYPx,
    scale,
    cssTransform: `translate3d(0, ${translateYPx}px, 0) scale(${scale})`,
  };
}

/**
 * Pure desktop viewport scaling & canvas-relative coordinate mathematics for HappiMe.
 *
 * Recreates the balanced ~80%-zoom desktop visual proportions natively at 100% browser
 * zoom across standard desktop resolutions (1024×768 through 2560×1440) without using
 * CSS zoom hacks or breaking mobile/tablet responsiveness.
 */

export interface CanvasBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DesktopHeroFraming {
  activeScale: number;
  activeY: number;
  secondaryScale: number;
  secondaryX: number;
  secondaryY: number;
}

export interface DesktopDiscoveryFraming {
  scale: number;
  y: number;
}

export interface SlotAnchorMetrics {
  x: number; // -1..1 relative to canvas
  y: number; // -1..1 relative to canvas
  heightRatio: number; // slotHeight / canvasHeight
  bottomEdgeNdc: number; // -1..1 NDC of slot bottom edge
  visible: boolean;
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Converts client pointer coordinates to Three.js NDC [-1, 1] using the actual
 * rendered canvas bounding rect rather than assuming full-window offsets.
 * Remains exact under any layout offset, scrollbar width, or browser zoom level.
 */
export function clientToCanvasNdc(
  clientX: number,
  clientY: number,
  canvasRect: CanvasBounds,
): { x: number; y: number } {
  const safeW = canvasRect.width > 0 ? canvasRect.width : 1;
  const safeH = canvasRect.height > 0 ? canvasRect.height : 1;
  return {
    x: ((clientX - canvasRect.left) / safeW) * 2 - 1,
    y: -((clientY - canvasRect.top) / safeH) * 2 + 1,
  };
}

/**
 * Computes a smooth desktop viewport scale multiplier (~0.74–0.84) relative to
 * the original 100%-oversized framing so desktop 3D jars always preserve generous
 * breathing room above the Hero dock, inside the Story panel, inside the Discovery
 * chocolate arena, and seated on the 360° Studio turntable across 1024×768..2560×1440.
 */
export function computeDesktopViewportFactor(
  viewportWidth: number,
  viewportHeight: number,
): number {
  const safeW = Math.max(1024, viewportWidth || 1440);
  const safeH = Math.max(600, viewportHeight || 900);

  // Height-driven restraint for 720px–768px laptops (1280×720, 1366×768, 1024×768)
  const heightNorm = clamp((safeH - 680) / (1080 - 680), 0, 1);
  // Width-driven restraint for 1024px–1280px desktops, gently capped on ultrawide
  const widthNorm = clamp((safeW - 1024) / (1920 - 1024), 0, 1);

  // Weighted blend: height is the dominant constraint against vertical crowding
  const blend = heightNorm * 0.68 + widthNorm * 0.32;
  return 0.74 + blend * 0.1; // 0.74 on compact laptops -> 0.84 on 1920×1080+
}

/**
 * Computes desktop Hero 3D twin-jar transforms calibrated so both jars float in
 * the open center optical zone above the bottom dock and below the header at 100% zoom.
 */
export function computeDesktopHeroFraming(
  viewportWidth: number,
  viewportHeight: number,
): DesktopHeroFraming {
  const safeW = Math.max(1024, viewportWidth || 1440);
  const safeH = Math.max(600, viewportHeight || 900);
  const aspect = safeW / safeH;
  const factor = computeDesktopViewportFactor(safeW, safeH);

  // Target ~75-81% of original 0.96 scale -> 0.70..0.80
  const activeScale = Number((0.94 * factor).toFixed(4));
  const secondaryScale = Number((activeScale * 0.71).toFixed(4));

  // Lift jars gently on shorter viewports (1280×720 / 1366×768) to preserve generous dock separation
  const shortScreenLift = safeH < 820 ? clamp((820 - safeH) / 140, 0, 1) * 0.055 : 0;
  const activeY = Number((0.095 + shortScreenLift).toFixed(4));
  const secondaryY = Number((activeY - 0.045).toFixed(4));

  // Keep secondary jar tucked cleanly beside active jar across narrow (4:3) and ultrawide (16:9) ratios
  const secondaryX = Number(clamp(0.325 - (aspect - 1.33) * 0.09, 0.22, 0.31).toFixed(4));

  return {
    activeScale,
    activeY,
    secondaryScale,
    secondaryX,
    secondaryY,
  };
}

/**
 * Computes fallback desktop Discovery (Section 03) 3D jar scale & vertical center
 * when the DOM center exclusion zone has not yet been measured.
 */
export function computeDesktopDiscoveryFraming(
  viewportWidth: number,
  viewportHeight: number,
): DesktopDiscoveryFraming {
  const factor = computeDesktopViewportFactor(viewportWidth, viewportHeight);
  // 0.64 on compact 1280×720 -> 0.74 on 1920×1080+
  const scale = Number((0.86 * factor).toFixed(4));
  const y = viewportHeight < 780 ? 0.025 : 0.015;
  return { scale, y };
}

/**
 * Computes mathematically exact desktop Discovery 3D jar placement directly from
 * the measured [data-testid="discovery-center-zone"] rect so the jar + chocolate
 * splash always sit centered inside the open arena between the top masthead and
 * bottom selector buttons with zero overlap across 1024×768..2560×1440.
 */
export function computeDesktopDiscoveryPlacement(params: {
  slot: SlotAnchorMetrics;
  jarWorldHeight: number;
  viewportHeight: number;
  viewportWidth?: number;
  cameraFovDeg?: number;
  cameraZ?: number;
  jarZ?: number;
}): { x: number; y: number; scale: number } {
  const {
    slot,
    jarWorldHeight,
    viewportHeight,
    viewportWidth = 1440,
    cameraFovDeg = 30,
    cameraZ = 8.6,
    jarZ = 0.22,
  } = params;

  const safeW = Math.max(1024, viewportWidth || 1440);
  const safeH = Math.max(600, viewportHeight || 900);
  const aspect = safeW / safeH;

  const dist = cameraZ - jarZ;
  const visibleWorldHeight = 2 * Math.tan((cameraFovDeg * Math.PI) / 360) * dist;
  const visibleWorldWidth = visibleWorldHeight * aspect;
  const jarWorldWidth = jarWorldHeight * 0.727;

  // Target ~66-70% of the dedicated measurable Zone B central stage height so the
  // HappiMe jar feels authoritative while leaving generous clearance for the chocolate
  // splash below Zone A (header) and above Zone C (product name & selector controls).
  const targetArenaFill = safeH < 780 ? 0.65 : 0.69;
  const desiredFractionOfCanvas = clamp(slot.heightRatio, 0.36, 0.76) * targetArenaFill;
  const scaleByHeight =
    (desiredFractionOfCanvas * visibleWorldHeight) / Math.max(0.5, jarWorldHeight);

  // Horizontal safety guard: jar width stays <= 22% of canvas width (well inside 50% central stage)
  const scaleByWidth = (0.22 * visibleWorldWidth) / Math.max(0.4, jarWorldWidth);
  const scale = clamp(Math.min(scaleByHeight, scaleByWidth), 0.56, 0.76);

  // Subtle upward optical centering inside Zone B so the lower foreground chocolate
  // curve sits comfortably above Zone C's top edge on every desktop resolution.
  const upwardBiasNdc = clamp(slot.heightRatio, 0.36, 0.76) * 2 * (safeH < 780 ? 0.03 : 0.02);
  const y = clamp(slot.y + upwardBiasNdc, -1.45, 1.45);

  return {
    x: Number(slot.x.toFixed(4)),
    y: Number(y.toFixed(4)),
    scale: Number(scale.toFixed(4)),
  };
}

/**
 * Computes the exact 3D jar scale and vertical NDC center for the 360° Studio
 * turntable slot so the jar's base sits squarely on the turntable contact shadow
 * without floating high or colliding with the section heading.
 *
 * Uses camera vertical FOV (30deg) and camera-to-jar distance (z = 8.6 - 0.32)
 * together with TARGET_JAR_WORLD_HEIGHT (2.62) for mathematically grounded seating.
 */
export function computeExplorerTurntablePlacement(params: {
  slot: SlotAnchorMetrics;
  isMobile: boolean;
  jarWorldHeight: number;
  cameraFovDeg?: number;
  cameraZ?: number;
  jarZ?: number;
}): { x: number; y: number; scale: number } {
  const {
    slot,
    isMobile,
    jarWorldHeight,
    cameraFovDeg = 30,
    cameraZ = 8.6,
    jarZ = 0.32,
  } = params;

  const dist = cameraZ - jarZ;
  const visibleWorldHeight = 2 * Math.tan((cameraFovDeg * Math.PI) / 360) * dist;

  // Desired jar projected height as fraction of slot height (~58% desktop, ~62% mobile)
  const targetSlotFill = isMobile ? 0.62 : 0.58;
  const desiredFractionOfCanvas = slot.heightRatio * targetSlotFill;
  const rawScale = (desiredFractionOfCanvas * visibleWorldHeight) / Math.max(0.5, jarWorldHeight);
  const scale = isMobile
    ? clamp(rawScale, 0.48, 0.64)
    : clamp(rawScale, 0.52, 0.68);

  // Compute exact projected half-height in NDC so the jar base rests cleanly on the turntable contact shadow
  const projectedHalfHeightNdc = (jarWorldHeight * scale) / visibleWorldHeight;

  // Turntable contact shadow center sits ~14% up from the bottom edge of [data-explorer-slot] on desktop (~15% mobile)
  const shadowOffsetFromSlotBottomNdc = slot.heightRatio * 2 * (isMobile ? 0.155 : 0.145);
  const targetBaseNdc = slot.bottomEdgeNdc + shadowOffsetFromSlotBottomNdc;
  const y = targetBaseNdc + projectedHalfHeightNdc;

  return {
    x: slot.x,
    y: Number(y.toFixed(4)),
    scale: Number(scale.toFixed(4)),
  };
}

/**
 * Computes exact desktop Story panel 3D jar scale & vertical center so the jar
 * sits harmoniously centered over the CALM / PERIOD wordmark and overlaps the
 * lower panel edge cleanly above the contact shadow.
 */
export function computeStoryPanelPlacement(params: {
  slot: SlotAnchorMetrics;
  isMobile: boolean;
  jarWorldHeight: number;
  cameraFovDeg?: number;
  cameraZ?: number;
  jarZ?: number;
}): { x: number; y: number; scale: number } {
  const {
    slot,
    isMobile,
    jarWorldHeight,
    cameraFovDeg = 30,
    cameraZ = 8.6,
    jarZ = 0.24,
  } = params;

  const dist = cameraZ - jarZ;
  const visibleWorldHeight = 2 * Math.tan((cameraFovDeg * Math.PI) / 360) * dist;

  // Jar height ~74% of panel height on desktop (matching approved editorial balance), ~68% on mobile
  const targetPanelFill = isMobile ? 0.68 : 0.74;
  const desiredFractionOfCanvas = slot.heightRatio * targetPanelFill;
  const rawScale = (desiredFractionOfCanvas * visibleWorldHeight) / Math.max(0.5, jarWorldHeight);
  const scale = isMobile
    ? clamp(rawScale, 0.42, 0.54)
    : clamp(rawScale, 0.54, 0.76);

  return {
    x: slot.x,
    y: Number((slot.y - (isMobile ? 0.025 : 0.012)).toFixed(4)),
    scale: Number(scale.toFixed(4)),
  };
}

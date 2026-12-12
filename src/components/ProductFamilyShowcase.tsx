import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import {
  CINEMATIC_TIMELINE_MS,
  computeFamilyFocusEmphasis,
  computeFamilyParallaxOffsets,
  computeUnifiedFamilyComposition,
  getAllProductFamilyAssetUrls,
  getAutoHighlightFromPhase,
  getProductFamilyCopy,
  getProductFamilyPalette,
  PRODUCT_FAMILY_ASSETS,
  publishFamilyJarPoise,
  WORLD_SWITCH_TIMING_MS,
  type CinematicShowcasePhase,
  type PackagingFormatId,
  type StageBoxRect,
  type StageShadowEllipse,
  type WorldSwitchStage,
} from '../utils/productFamilyShowcase';
import { BottleFallbackSvg } from './BottleFallbackSvg';
import { BrandText } from './BrandText';

export interface ProductFamilyShowcaseProps {
  activeFlavour: FlavourId;
  reducedMotion: boolean;
  webglAvailable: boolean;
  modelsReady?: boolean;
  onSelectFlavour: (id: FlavourId) => void;
  onExploreProduct: (id: FlavourId) => void;
}

const FLAVOUR_IDS: readonly FlavourId[] = ['bergamot', 'fig'];
const CINEMATIC_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * Outlined commercial packaging SVG icons (uniform 24×24 viewBox, 1.5px stroke)
 * representing the Signature Jar, Everyday Pouch, and Individually Wrapped Bite.
 */
function PackagingIcon({ id }: { id: PackagingFormatId }) {
  if (id === 'jar') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5 shrink-0"
        aria-hidden="true"
      >
        <rect x="6.5" y="3.5" width="11" height="3.2" rx="1" />
        <path d="M7.5 6.7V8c0 .5-.4.9-.9 1.1C5.6 9.5 5 10.4 5 11.6v7.4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7.4c0-1.2-.6-2.1-1.6-2.5-.5-.2-.9-.6-.9-1.1V6.7" />
        <rect x="7.5" y="11.5" width="9" height="5.5" rx="0.75" />
      </svg>
    );
  }
  if (id === 'pouch') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5 shrink-0"
        aria-hidden="true"
      >
        <path d="M6.5 4h11a1.5 1.5 0 0 1 1.5 1.5L19.6 19a2 2 0 0 1-2 2H6.4a2 2 0 0 1-2-2L5 5.5A1.5 1.5 0 0 1 6.5 4Z" />
        <line x1="5.3" y1="7.5" x2="18.7" y2="7.5" />
        <circle cx="12" cy="14" r="3" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5 shrink-0"
      aria-hidden="true"
    >
      <rect x="4.5" y="4.5" width="15" height="15" rx="2.2" />
      <line x1="4.5" y1="9.2" x2="19.5" y2="9.2" />
      <line x1="4.5" y1="14.8" x2="19.5" y2="14.8" />
      <line x1="9.5" y1="12" x2="14.5" y2="12" />
    </svg>
  );
}

/**
 * Dual-Depth Sculptural Satin Flowing Ribbon.
 * Rendered in two cleanly separated z-planes ('rear' at z-[7] behind the Pouch & Hero 3D Jar,
 * and 'front' at z-[22] sweeping smoothly across the lower waist of the live z-20 3D GLB Jar
 * and behind the foreground silver foil bites) so the ribbon physically orbits the 3D jar in space.
 */
function FlowingRibbonLayer({
  layer,
  activeFlavour,
  variant,
  revealed,
  isOutgoingSwitch,
  opacityScale,
  reducedMotion,
  isVisibleOnScreen,
  parallaxX,
  parallaxY,
}: {
  layer: 'rear' | 'front';
  activeFlavour: FlavourId;
  variant: 'desktop' | 'compact';
  revealed: boolean;
  isOutgoingSwitch: boolean;
  opacityScale: number;
  reducedMotion: boolean;
  isVisibleOnScreen: boolean;
  parallaxX: number;
  parallaxY: number;
}) {
  const isRear = layer === 'rear';
  const uid = `${variant}-${layer}`;

  // Sculptural calligraphic tapered silk ribbon geometry in 1000x806 rig viewBox:
  // Rear arc tapers gracefully from upper-right (988, 198) well clear of the translucent 3D jar cap,
  // sweeps behind the opaque mid-body of the Hero Jar & Pouch shoulder, and curves smoothly into the left bend.
  const rearBodyPath =
    'M 988 198 C 875 206, 720 272, 540 356 C 360 440, 178 486, 56 508 C 42 511, 42 529, 58 534 C 186 520, 378 474, 562 396 C 736 322, 878 238, 988 198 Z';
  const rearHighlightPath =
    'M 968 202 C 862 214, 714 278, 542 360 C 364 442, 184 489, 60 511';
  const rearFilamentPath =
    'M 960 176 C 842 184, 688 248, 514 332 C 344 414, 174 464, 52 488';

  // Front sweep continues seamlessly from the rounded left orbital bend (56, 508), hugs the lower
  // transparent base of the Hero 3D Jar (below the printed label typography), and tapers organically to far-right.
  const frontBodyPath =
    'M 56 508 C 40 518, 46 544, 72 572 C 186 686, 408 726, 636 668 C 788 628, 902 548, 990 442 C 904 522, 782 586, 622 622 C 408 672, 200 638, 86 542 C 70 528, 62 514, 56 508 Z';
  const frontHighlightPath =
    'M 64 522 C 178 648, 398 696, 628 638 C 780 600, 896 530, 976 454';
  const frontFilamentPath =
    'M 92 608 C 216 716, 434 752, 658 692 C 804 652, 908 578, 984 488';

  const bodyPath = isRear ? rearBodyPath : frontBodyPath;
  const highlightPath = isRear ? rearHighlightPath : frontHighlightPath;
  const filamentPath = isRear ? rearFilamentPath : frontFilamentPath;

  const entryTranslate = isRear ? 'translate3d(28px, -16px, 0)' : 'translate3d(-26px, 18px, 0)';

  return (
    <div
      aria-hidden="true"
      data-testid={`family-ribbon-${layer}${variant === 'compact' ? '-mobile' : ''}`}
      className={`absolute inset-0 pointer-events-none ${
        isRear ? 'z-[7]' : 'z-[22]'
      } ${!isVisibleOnScreen ? 'family-motion-paused' : ''}`}
      style={{
        opacity: revealed ? opacityScale * (isOutgoingSwitch ? 0.55 : 1) : 0,
        transform: reducedMotion
          ? 'none'
          : revealed
            ? `translate3d(${parallaxX}px, ${parallaxY}px, 0) scale(${
                isOutgoingSwitch ? 0.97 : 1
              })`
            : `${entryTranslate} scale(0.95)`,
        transition: reducedMotion
          ? 'opacity 220ms ease'
          : `opacity 620ms ${CINEMATIC_EASE} ${isRear ? 80 : 210}ms, transform 840ms ${CINEMATIC_EASE} ${
              isRear ? 60 : 190
            }ms`,
      }}
    >
      <div
        className={`w-full h-full ${
          !reducedMotion && variant === 'desktop' ? 'family-ribbon-breath' : ''
        }`}
      >
        {FLAVOUR_IDS.map((fid) => {
          const isCurrent = fid === activeFlavour;
          const rPal = getProductFamilyPalette(fid).ribbon;
          const gradId = `happime-ribbon-grad-${uid}-${fid}`;
          const glowId = `happime-ribbon-glow-${uid}-${fid}`;
          const edgeId = `happime-ribbon-edge-${uid}-${fid}`;
          const targetOpacity = isRear ? rPal.rearOpacity : rPal.frontOpacity;

          return (
            <svg
              key={fid}
              viewBox="0 0 1000 806"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full overflow-visible"
              style={{
                opacity: isCurrent ? targetOpacity : 0,
                transition: reducedMotion
                  ? 'opacity 200ms ease'
                  : `opacity 540ms ${CINEMATIC_EASE}`,
              }}
            >
              <defs>
                <linearGradient
                  id={gradId}
                  x1={isRear ? '98%' : '4%'}
                  y1={isRear ? '24%' : '64%'}
                  x2={isRear ? '5%' : '98%'}
                  y2={isRear ? '66%' : '54%'}
                >
                  <stop
                    offset="0%"
                    stopColor={rPal.stop0}
                    stopOpacity={isRear ? '0' : '0.42'}
                  />
                  <stop offset="14%" stopColor={rPal.stop0} stopOpacity="0.92" />
                  <stop offset="46%" stopColor={rPal.stop1} stopOpacity="0.95" />
                  <stop offset="80%" stopColor={rPal.stop2} stopOpacity="0.88" />
                  <stop
                    offset="100%"
                    stopColor={rPal.stop3}
                    stopOpacity={isRear ? '0.62' : '0'}
                  />
                </linearGradient>
                <linearGradient
                  id={glowId}
                  x1={isRear ? '98%' : '4%'}
                  y1={isRear ? '24%' : '64%'}
                  x2={isRear ? '5%' : '98%'}
                  y2={isRear ? '66%' : '54%'}
                >
                  <stop offset="0%" stopColor={rPal.glowColor} stopOpacity="0" />
                  <stop offset="22%" stopColor={rPal.glowColor} stopOpacity="0.42" />
                  <stop offset="78%" stopColor={rPal.glowColor} stopOpacity="0.38" />
                  <stop offset="100%" stopColor={rPal.glowColor} stopOpacity="0" />
                </linearGradient>
                <linearGradient id={edgeId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={rPal.highlightEdge} stopOpacity="0" />
                  <stop offset="28%" stopColor={rPal.highlightEdge} stopOpacity="0.86" />
                  <stop offset="72%" stopColor={rPal.highlightEdge} stopOpacity="0.62" />
                  <stop offset="100%" stopColor={rPal.highlightEdge} stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Soft feathered satin ambient depth under-stroke */}
              <path
                d={bodyPath}
                fill={`url(#${glowId})`}
                transform={isRear ? 'translate(0, 6)' : 'translate(0, 9)'}
              />
              {/* Main sculptural tapered satin ribbon */}
              <path d={bodyPath} fill={`url(#${gradId})`} />
              {/* Luminous silk specular rim highlight */}
              <path
                d={highlightPath}
                fill="none"
                stroke={`url(#${edgeId})`}
                strokeWidth={isRear ? '2.2' : '2.6'}
                strokeLinecap="round"
              />
              {/* Delicate companion motion filament */}
              <path
                d={filamentPath}
                fill="none"
                stroke={rPal.filamentStroke}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Section 04 — THE HAPPIME COLLECTION | MORE THAN CHOCOLATE.
 * Floating Commercial Campaign Product Composition (Calm + Period Worlds).
 *
 * Layered floating architecture participating directly in root stacking context with
 * fixed z-20 ProductStage travelling 3D GLB jar (ZERO stacking-context traps, ZERO stone platforms):
 * - Layer 01 (z-0):    Synchronized crossfading Calm (#0B6477) / Period (#F7B5AD) studio gradients
 * - Layer 02 (z-[1]):  Soft diagonal studio illumination shafts
 * - Layer 03 (z-[2]):  Refined editorial italic serif backdrop typography (Calm / Period) + jar-lid mask
 * - Layer 04 (z-[4]):  Ultra-soft floating-space ambient depth cue (zero physical podium)
 * - Layer 05 (z-[7]):  Sculptural Satin Flowing Ribbon — REAR ARC (behind pouch & hero jar)
 * - Layer 06 (z-[8]):  Rear floating dark chocolate square (upper-right depth plane)
 * - Layer 07 (z-10):   Supporting Resealable Pouch floating at sculpted counter-tilt
 * - Layer 08 (z-20):   Live travelling 3D GLB Hero Jar floating at intentional luxury tilt
 * - Layer 09 (z-[22]): Sculptural Satin Flowing Ribbon — FOREGROUND SWEEP (wraps front of 3D jar!)
 * - Layer 10 (z-[24]): Mid-left & lower-right floating dark chocolate pieces + subtle cocoa droplets
 * - Layer 11 (z-[25..26]): Independent Front (HappiMe) & Alternate (Calm Bite / Love Your Period Days) silver foil bites
 * - Layer 12 (z-[30]): Clean, editorial Zone A typography, switcher, Jar/Pouch/Bite controls & CTA
 */
export function ProductFamilyShowcase({
  activeFlavour,
  reducedMotion,
  webglAvailable,
  modelsReady = true,
  onSelectFlavour,
  onExploreProduct,
}: ProductFamilyShowcaseProps) {
  const { language } = useHappiMeLocale();
  const palette = getProductFamilyPalette(activeFlavour);
  const copy = getProductFamilyCopy(language, activeFlavour);
  const showFallbackJar = !webglAvailable || !modelsReady;

  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [isVisibleOnScreen, setIsVisibleOnScreen] = useState(false);
  const [phase, setPhase] = useState<CinematicShowcasePhase>(
    reducedMotion ? 'resting' : 'idle',
  );
  const [manualOverride, setManualOverride] = useState(false);
  const [hoveredFormat, setHoveredFormat] = useState<PackagingFormatId | null>(null);
  const [pinnedFormat, setPinnedFormat] = useState<PackagingFormatId | null>(null);
  const [switchStage, setSwitchStage] = useState<WorldSwitchStage>('idle');
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [scrollOffset, setScrollOffset] = useState(0);
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false,
  );
  const [fallbackJarFailed, setFallbackJarFailed] = useState<Record<FlavourId, boolean>>({
    bergamot: false,
    fig: false,
  });
  const [announcement, setAnnouncement] = useState('');
  const [foilSweepKey, setFoilSweepKey] = useState(0);

  const prevFlavourRef = useRef<FlavourId>(activeFlavour);
  const autoTourPlayedRef = useRef(false);
  const phaseTimersRef = useRef<number[]>([]);
  const switchTimersRef = useRef<number[]>([]);
  const rafPointerRef = useRef<number | null>(null);

  const autoFormat = !manualOverride ? getAutoHighlightFromPhase(phase) : null;
  const activeFormat = hoveredFormat ?? pinnedFormat ?? autoFormat;
  const emphasis = computeFamilyFocusEmphasis(activeFormat, reducedMotion);
  const parallax = computeFamilyParallaxOffsets({
    pointerX: pointer.x,
    pointerY: pointer.y,
    scrollOffset,
    isCompact,
    reducedMotion,
  });

  const clearPhaseTimers = useCallback(() => {
    for (const id of phaseTimersRef.current) {
      window.clearTimeout(id);
    }
    phaseTimersRef.current = [];
  }, []);

  const clearSwitchTimers = useCallback(() => {
    for (const id of switchTimersRef.current) {
      window.clearTimeout(id);
    }
    switchTimersRef.current = [];
  }, []);

  // Preload and async-decode all floating Calm & Period assets non-blockingly
  useEffect(() => {
    const urls = getAllProductFamilyAssetUrls();
    const preloaders: HTMLImageElement[] = [];
    for (const url of urls) {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {
          /* ignore background decode failures */
        });
      }
      preloaders.push(img);
    }
    return () => {
      preloaders.length = 0;
    };
  }, []);

  // Responsive breakpoint sync for device-adaptive lighting & parallax
  useEffect(() => {
    const syncBreakpoint = () => {
      const compact = window.innerWidth < 1024;
      setIsCompact(compact);
      if (compact) {
        setPointer({ x: 0, y: 0 });
      }
    };
    syncBreakpoint();
    window.addEventListener('resize', syncBreakpoint, { passive: true });
    window.addEventListener('orientationchange', syncBreakpoint, { passive: true });
    return () => {
      window.removeEventListener('resize', syncBreakpoint);
      window.removeEventListener('orientationchange', syncBreakpoint);
    };
  }, []);

  // Intersection observer: triggers Phase 01/02 assembly on entry & pauses offscreen motion
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      setIsVisibleOnScreen(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting;
        setIsVisibleOnScreen(visible);
        if (visible) {
          setInView(true);
        }
      },
      { threshold: [0.05, 0.35], rootMargin: '60px 0px 60px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Signature 5-Phase Floating Assembly & Optional One-Time Format Emphasis Tour
  useEffect(() => {
    if (reducedMotion) {
      clearPhaseTimers();
      setPhase('resting');
      return;
    }
    if (!inView || !isVisibleOnScreen) return;
    if (autoTourPlayedRef.current || manualOverride) {
      if (phase === 'idle' || phase === 'reveal') {
        setPhase('resting');
      }
      return;
    }

    autoTourPlayedRef.current = true;
    clearPhaseTimers();
    setPhase('reveal');

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      phaseTimersRef.current.push(id);
    };

    schedule(() => setPhase('assemble'), CINEMATIC_TIMELINE_MS.assemblyReady);
    schedule(() => setPhase('jar'), CINEMATIC_TIMELINE_MS.jarStart);
    schedule(() => setPhase('pouch'), CINEMATIC_TIMELINE_MS.pouchStart);
    schedule(() => setPhase('bites'), CINEMATIC_TIMELINE_MS.bitesStart);
    schedule(() => setPhase('resting'), CINEMATIC_TIMELINE_MS.restingStart);

    return () => {
      clearPhaseTimers();
    };
  }, [inView, isVisibleOnScreen, reducedMotion, manualOverride, clearPhaseTimers]);

  // Trigger synchronized metallic foil sheen across both bites on Bite focus
  useEffect(() => {
    if (activeFormat === 'bites' && !reducedMotion) {
      setFoilSweepKey((k) => k + 1);
    }
  }, [activeFormat, reducedMotion]);

  // Coordinated Calm <-> Period World Transformation (cancels pending timers on rapid switching)
  useEffect(() => {
    if (prevFlavourRef.current === activeFlavour) return;
    prevFlavourRef.current = activeFlavour;
    setAnnouncement(copy.liveAnnouncement);

    clearSwitchTimers();
    if (reducedMotion) {
      setSwitchStage('idle');
      return;
    }

    setSwitchStage('outgoing');
    const t1 = window.setTimeout(() => {
      setSwitchStage('incoming');
    }, WORLD_SWITCH_TIMING_MS.outgoingDuration);
    const t2 = window.setTimeout(() => {
      setSwitchStage('settling');
    }, WORLD_SWITCH_TIMING_MS.incomingSettle);
    const t3 = window.setTimeout(() => {
      setSwitchStage('idle');
    }, WORLD_SWITCH_TIMING_MS.complete);

    switchTimersRef.current = [t1, t2, t3];
    return () => {
      clearSwitchTimers();
    };
  }, [activeFlavour, copy.liveAnnouncement, reducedMotion, clearSwitchTimers]);

  // Gentle scroll-linked depth parallax strictly on desktop while section is near viewport
  useEffect(() => {
    if (reducedMotion || isCompact) {
      setScrollOffset(0);
      return;
    }
    let ticking = false;
    const updateScroll = () => {
      ticking = false;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      const centerDelta = (rect.top + rect.height * 0.5 - vh * 0.5) / Math.max(1, vh);
      const clamped = Math.max(-1, Math.min(1, centerDelta));
      setScrollOffset((prev) => (Math.abs(prev - clamped) > 0.015 ? clamped : prev));
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScroll);
      }
    };
    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isCompact, reducedMotion]);

  // Publish active packaging-format focus to ProductStage so the live 3D GLB jar responds fluidly
  useEffect(() => {
    publishFamilyJarPoise({ focusedFormat: activeFormat });
    return () => {
      publishFamilyJarPoise({ focusedFormat: null });
    };
  }, [activeFormat]);

  useEffect(() => {
    return () => {
      clearPhaseTimers();
      clearSwitchTimers();
      if (rafPointerRef.current !== null) {
        window.cancelAnimationFrame(rafPointerRef.current);
      }
    };
  }, [clearPhaseTimers, clearSwitchTimers]);

  const cancelAutoTour = useCallback(() => {
    if (!manualOverride) {
      clearPhaseTimers();
      setManualOverride(true);
      setPhase('resting');
    }
  }, [manualOverride, clearPhaseTimers]);

  const handleProductSwitch = useCallback(
    (targetId: FlavourId) => {
      cancelAutoTour();
      if (targetId !== activeFlavour) {
        onSelectFlavour(targetId);
      }
    },
    [activeFlavour, cancelAutoTour, onSelectFlavour],
  );

  const handleFormatSelect = useCallback(
    (formatId: PackagingFormatId) => {
      cancelAutoTour();
      setPinnedFormat((current) => (current === formatId ? null : formatId));
    },
    [cancelAutoTour],
  );

  const handleFormatHover = useCallback(
    (formatId: PackagingFormatId | null) => {
      if (formatId) {
        cancelAutoTour();
      }
      setHoveredFormat(formatId);
    },
    [cancelAutoTour],
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (isCompact || reducedMotion || e.pointerType !== 'mouse') return;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      if (rafPointerRef.current !== null) return;
      rafPointerRef.current = window.requestAnimationFrame(() => {
        rafPointerRef.current = null;
        setPointer({
          x: Math.max(-1, Math.min(1, nx)),
          y: Math.max(-1, Math.min(1, ny)),
        });
      });
    },
    [isCompact, reducedMotion],
  );

  const handleStagePointerLeave = useCallback(() => {
    setPointer({ x: 0, y: 0 });
  }, []);

  const revealed = inView || reducedMotion;
  const assembled =
    reducedMotion ||
    phase === 'assemble' ||
    phase === 'jar' ||
    phase === 'pouch' ||
    phase === 'bites' ||
    phase === 'resting';
  const isOutgoingSwitch = switchStage === 'outgoing' && !reducedMotion;
  const activeFormatMeta = activeFormat
    ? copy.formats.find((f) => f.id === activeFormat) ?? null
    : null;

  const boxStyle = (box: StageBoxRect) => ({
    left: `${(box.left * 100).toFixed(3)}%`,
    bottom: `${(box.bottom * 100).toFixed(3)}%`,
    width: `${(box.width * 100).toFixed(3)}%`,
    height: `${(box.height * 100).toFixed(3)}%`,
  });

  const shadowStyle = (sh: StageShadowEllipse) => ({
    left: `${(sh.left * 100).toFixed(3)}%`,
    bottom: `${(sh.bottom * 100).toFixed(3)}%`,
    width: `${(sh.width * 100).toFixed(3)}%`,
    height: `${(sh.height * 100).toFixed(3)}%`,
  });

  const floatAnimEnabled = !reducedMotion && isVisibleOnScreen;

  /**
   * Unified aspect-locked Floating Product Composition Rig rendered in Desktop Zone B
   * OR Mobile/Tablet dedicated stacked stage.
   * ZERO CSS stacking-context traps wrap the rig so layers interleave cleanly around
   * the live fixed z-20 travelling 3D GLB Hero Jar in ProductStage.
   */
  const renderProductFamilyStage = (variant: 'desktop' | 'compact') => {
    const isDesktopStage = variant === 'desktop';
    const suffix = isDesktopStage ? '' : '-mobile';
    const jarSlotAttr = isDesktopStage
      ? { 'data-family-jar-slot': 'true', 'data-explorer-slot': 'true' }
      : { 'data-family-jar-slot-mobile': 'true' };

    const comp = computeUnifiedFamilyComposition(activeFlavour, variant);
    const mask = comp.serifExclusionMask;
    const serifMaskGradient = `radial-gradient(${mask.radiusXPercent}% ${mask.radiusYPercent}% at ${mask.centerXPercent}% ${mask.centerYFromTopPercent}%, transparent 0%, transparent 56%, rgba(0, 0, 0, 0.35) 76%, #000 100%)`;
    const activeAssets = PRODUCT_FAMILY_ASSETS[activeFlavour];

    return (
      <div
        data-testid={
          isDesktopStage ? 'family-stage-desktop' : 'family-stage-mobile'
        }
        data-family-stage={variant}
        className={
          isDesktopStage
            ? 'hidden lg:flex relative w-full items-center justify-center select-none pointer-events-none'
            : 'lg:hidden relative w-full flex items-center justify-center my-0.5 select-none pointer-events-none'
        }
      >
        {/* Single Authoritative Aspect-Locked Floating Rig (no z-index / transform trap) */}
        <div
          data-testid={`family-composition-rig${suffix}`}
          data-composition-center={comp.unionBounds.centerX}
          data-composition-style="floating"
          className={`relative w-full ${!isVisibleOnScreen ? 'family-motion-paused' : ''}`}
          style={{
            aspectRatio: `${comp.rigAspect}`,
            maxWidth: isDesktopStage
              ? `min(100%, calc(76svh * ${comp.rigAspect}), 860px)`
              : `min(100%, calc(50svh * ${comp.rigAspect}), 500px)`,
          }}
        >
          {/* LAYER 03 (z-[2]) — Refined Editorial Italic Serif Backdrop Wordmark (Calm / Period) with Jar-Cap Mask */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-[2] flex items-start justify-center overflow-hidden pointer-events-none"
            style={{
              WebkitMaskImage: serifMaskGradient,
              maskImage: serifMaskGradient,
            }}
          >
            <div className="relative w-full text-center pt-[2%] -translate-x-[3%]">
              {(['calm', 'period'] as const).map((themeKey) => {
                const isSelected = palette.id === themeKey;
                const word = themeKey === 'calm' ? 'Calm' : 'Period';
                const wordColor =
                  themeKey === 'calm'
                    ? PRODUCT_FAMILY_PALETTES_WORD_COLORS.calm
                    : PRODUCT_FAMILY_PALETTES_WORD_COLORS.period;
                const desktopFontSize =
                  themeKey === 'calm'
                    ? 'clamp(7.4rem, min(14.5vw, 22vh), 14.4rem)'
                    : 'clamp(6.4rem, min(12.2vw, 18.5vh), 12.2rem)';
                const compactFontSize =
                  themeKey === 'calm'
                    ? 'clamp(4.4rem, 23vw, 8.8rem)'
                    : 'clamp(3.8rem, 19.5vw, 7.6rem)';
                return (
                  <span
                    key={themeKey}
                    data-testid={
                      isSelected && isDesktopStage
                        ? 'family-decorative-word'
                        : undefined
                    }
                    className={
                      themeKey === 'calm'
                        ? 'block font-family-serif font-medium italic leading-[0.82] tracking-[-0.02em] select-none'
                        : 'absolute inset-0 flex items-start justify-center font-family-serif font-medium italic leading-[0.82] tracking-[-0.02em] select-none'
                    }
                    style={{
                      fontSize: isDesktopStage ? desktopFontSize : compactFontSize,
                      color: wordColor,
                      opacity:
                        revealed && isSelected ? (isOutgoingSwitch ? 0.25 : 1) : 0,
                      transform: reducedMotion
                        ? 'none'
                        : `translate3d(${parallax.wordX}px, ${
                            parallax.wordY + (revealed && isSelected ? 0 : 20)
                          }px, 0)`,
                      transition: reducedMotion
                        ? 'opacity 180ms ease'
                        : `opacity 520ms ${CINEMATIC_EASE}, transform 640ms ${CINEMATIC_EASE}`,
                    }}
                  >
                    {word}
                  </span>
                );
              })}
            </div>
          </div>

          {/* LAYER 04 (z-[4]) — Soft Atmospheric Volumetric Halo & Floating-Space Depth Cue (ZERO Stone Pedestals) */}
          <div
            aria-hidden="true"
            className="absolute inset-x-[12%] top-[12%] bottom-[16%] rounded-full z-[3] pointer-events-none"
            style={{
              background: `radial-gradient(ellipse at 52% 48%, ${palette.ambientHaloColor} 0%, transparent 68%)`,
              opacity: revealed ? 0.92 : 0,
              transition: `opacity 600ms ${CINEMATIC_EASE}`,
            }}
          />
          <div
            aria-hidden="true"
            className="absolute rounded-full z-[4] pointer-events-none blur-[12px]"
            style={{
              ...shadowStyle(comp.shadows.ambientCluster),
              background: `radial-gradient(ellipse at center, ${palette.ambientSpaceShadow} 0%, transparent 72%)`,
              opacity: revealed ? 0.72 : 0,
              transition: `opacity 600ms ${CINEMATIC_EASE}`,
            }}
          />
          <div
            aria-hidden="true"
            className="absolute rounded-full z-[4] pointer-events-none blur-[9px]"
            style={{
              ...shadowStyle(comp.shadows.jarAmbient),
              background: `radial-gradient(ellipse at center, ${palette.ambientSpaceShadow} 0%, transparent 74%)`,
              opacity: assembled ? (activeFormat === 'jar' ? 0.84 : 0.62) : 0,
              transition: `opacity 520ms ${CINEMATIC_EASE}`,
            }}
          />

          {/* LAYER 05 (z-[7]) — Sculptural Flowing Satin Ribbon: REAR ARC (strictly BEHIND Pouch & Hero 3D Jar) */}
          <FlowingRibbonLayer
            layer="rear"
            activeFlavour={activeFlavour}
            variant={variant}
            revealed={revealed}
            isOutgoingSwitch={isOutgoingSwitch}
            opacityScale={emphasis.ribbonOpacity}
            reducedMotion={reducedMotion}
            isVisibleOnScreen={isVisibleOnScreen}
            parallaxX={parallax.ribbonX * 0.7}
            parallaxY={parallax.ribbonY * 0.7}
          />

          {/* LAYER 06 (z-[8]) — Rear Upper-Right Floating Dark Chocolate Piece */}
          <div
            data-testid={`family-chocolate-rear${suffix}`}
            className="absolute z-[8] flex items-center justify-center pointer-events-none"
            style={{
              ...boxStyle(comp.chocolates.rearUpper),
              transform: reducedMotion
                ? `rotate(${comp.chocolates.rearUpper.tiltDeg}deg)`
                : `translate3d(${
                    parallax.chocoRearX + (assembled ? 0 : 22)
                  }px, ${
                    parallax.chocoRearY + (assembled ? 0 : -18) + (isOutgoingSwitch ? -8 : 0)
                  }px, 0) rotate(${comp.chocolates.rearUpper.tiltDeg}deg) scale(${
                    emphasis.chocolateScale * (isOutgoingSwitch ? 0.92 : 1)
                  })`,
              opacity: assembled
                ? isOutgoingSwitch
                  ? 0.45
                  : emphasis.chocolateOpacity * 0.94
                : 0,
              transition: reducedMotion
                ? 'opacity 200ms ease'
                : `transform 780ms ${CINEMATIC_EASE} 220ms, opacity 480ms ${CINEMATIC_EASE} 180ms`,
            }}
          >
            <img
              src={activeAssets.chocolateRearUpper}
              alt={copy.altText.chocolatePiece}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-contain ${
                floatAnimEnabled ? 'family-float-choco-slow' : ''
              }`}
              style={{
                filter: `drop-shadow(0 14px 18px ${palette.dropShadowRgba})`,
              }}
            />
          </div>

          {/* LAYER 07 (z-10) — Supporting Resealable Pouch Floating at Sculpted Counter-Tilt (BEHIND z-20 3D Jar) */}
          <div
            data-testid={`family-pouch-layer${suffix}`}
            className="absolute z-10 flex items-center justify-center pointer-events-none"
            style={{
              ...boxStyle(comp.pouch),
              transform: reducedMotion
                ? `rotate(${comp.pouch.tiltDeg}deg)`
                : `translate3d(${
                    parallax.pouchX + (assembled ? 0 : -26) + (isOutgoingSwitch ? -12 : 0)
                  }px, ${
                    parallax.pouchY +
                    emphasis.pouchLiftY +
                    (assembled ? 0 : 14) +
                    (isOutgoingSwitch ? 8 : 0)
                  }px, 0) rotate(${
                    comp.pouch.tiltDeg + emphasis.pouchTiltDelta + (assembled ? 0 : -3.5)
                  }deg) scale(${emphasis.pouchScale * (isOutgoingSwitch ? 0.95 : 1)})`,
              opacity: assembled ? (isOutgoingSwitch ? 0.5 : emphasis.pouchOpacity) : 0,
              transition: reducedMotion
                ? 'opacity 200ms ease'
                : `transform 740ms ${CINEMATIC_EASE} 70ms, opacity 480ms ${CINEMATIC_EASE} 60ms`,
            }}
          >
            <div
              className={`relative w-full h-full ${
                floatAnimEnabled ? 'family-float-pouch' : ''
              }`}
            >
              {FLAVOUR_IDS.map((fid) => {
                const isCurrent = fid === activeFlavour;
                const fidCopy = getProductFamilyCopy(language, fid);
                return (
                  <img
                    key={fid}
                    src={PRODUCT_FAMILY_ASSETS[fid].pouch}
                    alt={isCurrent ? fidCopy.altText.pouch : ''}
                    aria-hidden={!isCurrent}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain"
                    style={{
                      filter: `drop-shadow(0 20px 26px ${palette.dropShadowRgba})`,
                      opacity: isCurrent ? 1 : 0,
                      transform: reducedMotion
                        ? 'none'
                        : isCurrent
                          ? 'translate3d(0, 0, 0) scale(1)'
                          : 'translate3d(-12px, 10px, 0) scale(0.94)',
                      transition: reducedMotion
                        ? 'opacity 180ms ease'
                        : `opacity 460ms ${CINEMATIC_EASE} 60ms, transform 560ms ${CINEMATIC_EASE} 60ms`,
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* LAYER 08 — Measured Floating Anchor Slot for Live Fixed z-20 Tilted Travelling 3D GLB Hero Jar */}
          <div
            {...jarSlotAttr}
            data-testid={`family-jar-anchor${suffix}`}
            className="absolute z-[15] flex items-end justify-center pointer-events-none"
            style={boxStyle(comp.jar)}
          >
            {/* Authentic Static / No-WebGL Fallback ONLY when WebGL or GLB models are unavailable/loading */}
            {showFallbackJar && (
              <div
                data-testid={`family-jar-fallback${suffix}`}
                className="relative w-full h-full flex items-center justify-center"
                style={{
                  transform: reducedMotion
                    ? `rotate(${comp.jar.tiltDeg}deg)`
                    : `translate3d(0, ${assembled ? 0 : -18}px, 0) rotate(${
                        comp.jar.tiltDeg
                      }deg) scale(${emphasis.jarScale})`,
                  opacity: assembled ? 1 : 0,
                  transition: `transform 680ms ${CINEMATIC_EASE}, opacity 480ms ${CINEMATIC_EASE}`,
                }}
              >
                {FLAVOUR_IDS.map((fid) => {
                  const isCurrent = fid === activeFlavour;
                  const fidCopy = getProductFamilyCopy(language, fid);
                  if (fallbackJarFailed[fid]) {
                    return isCurrent ? (
                      <BottleFallbackSvg
                        key={fid}
                        flavourId={fid}
                        className="h-full w-auto"
                      />
                    ) : null;
                  }
                  return (
                    <img
                      key={fid}
                      src={PRODUCT_FAMILY_ASSETS[fid].jarFallback}
                      alt={isCurrent ? fidCopy.altText.jar : ''}
                      aria-hidden={!isCurrent}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFallbackJarFailed((prev) => ({ ...prev, [fid]: true }))
                      }
                      className="absolute inset-0 w-full h-full object-contain"
                      style={{
                        filter: `drop-shadow(0 24px 30px ${palette.dropShadowRgba})`,
                        opacity: isCurrent ? 1 : 0,
                        transform: reducedMotion
                          ? 'none'
                          : isCurrent
                            ? 'translate3d(0, 0, 0) scale(1)'
                            : 'translate3d(0, 12px, 0) scale(0.95)',
                        transition: reducedMotion
                          ? 'opacity 180ms ease'
                          : `opacity 460ms ${CINEMATIC_EASE}, transform 540ms ${CINEMATIC_EASE}`,
                      }}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* LAYER 09 (z-[22]) — Sculptural Flowing Satin Ribbon: FOREGROUND SWEEP (wraps IN FRONT OF live z-20 3D Jar!) */}
          <FlowingRibbonLayer
            layer="front"
            activeFlavour={activeFlavour}
            variant={variant}
            revealed={revealed}
            isOutgoingSwitch={isOutgoingSwitch}
            opacityScale={emphasis.ribbonOpacity}
            reducedMotion={reducedMotion}
            isVisibleOnScreen={isVisibleOnScreen}
            parallaxX={parallax.ribbonX}
            parallaxY={parallax.ribbonY}
          />

          {/* LAYER 10a (z-[24]) — Mid-Left Floating Dark Chocolate Square */}
          <div
            data-testid={`family-chocolate-left${suffix}`}
            className="absolute z-[24] flex items-center justify-center pointer-events-none"
            style={{
              ...boxStyle(comp.chocolates.midLeft),
              transform: reducedMotion
                ? `rotate(${comp.chocolates.midLeft.tiltDeg}deg)`
                : `translate3d(${
                    parallax.chocoFrontX * 0.7 + (assembled ? 0 : -24)
                  }px, ${
                    parallax.chocoFrontY * 0.7 + (assembled ? 0 : 12) + (isOutgoingSwitch ? 6 : 0)
                  }px, 0) rotate(${comp.chocolates.midLeft.tiltDeg}deg) scale(${
                    emphasis.chocolateScale * (isOutgoingSwitch ? 0.92 : 1)
                  })`,
              opacity: assembled
                ? isOutgoingSwitch
                  ? 0.45
                  : emphasis.chocolateOpacity
                : 0,
              transition: reducedMotion
                ? 'opacity 200ms ease'
                : `transform 780ms ${CINEMATIC_EASE} 250ms, opacity 480ms ${CINEMATIC_EASE} 210ms`,
            }}
          >
            <img
              src={activeAssets.chocolateHeroLeft}
              alt={copy.altText.chocolatePiece}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-contain ${
                floatAnimEnabled ? 'family-float-choco-counter' : ''
              }`}
              style={{
                filter: `drop-shadow(0 16px 20px ${palette.dropShadowRgba})`,
              }}
            />
          </div>

          {/* LAYER 10b (z-[24]) — Foreground Lower-Right Floating Dark Chocolate Square with Glossy Swirl */}
          <div
            data-testid={`family-chocolate-right${suffix}`}
            className="absolute z-[24] flex items-center justify-center pointer-events-none"
            style={{
              ...boxStyle(comp.chocolates.frontRight),
              transform: reducedMotion
                ? `rotate(${comp.chocolates.frontRight.tiltDeg}deg)`
                : `translate3d(${
                    parallax.chocoFrontX + (assembled ? 0 : 24)
                  }px, ${
                    parallax.chocoFrontY + (assembled ? 0 : 18) + (isOutgoingSwitch ? 8 : 0)
                  }px, 0) rotate(${comp.chocolates.frontRight.tiltDeg}deg) scale(${
                    emphasis.chocolateScale * (isOutgoingSwitch ? 0.92 : 1)
                  })`,
              opacity: assembled
                ? isOutgoingSwitch
                  ? 0.48
                  : emphasis.chocolateOpacity
                : 0,
              transition: reducedMotion
                ? 'opacity 200ms ease'
                : `transform 800ms ${CINEMATIC_EASE} 280ms, opacity 480ms ${CINEMATIC_EASE} 240ms`,
            }}
          >
            <img
              src={activeAssets.chocolateFrontRight}
              alt={copy.altText.chocolatePiece}
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-contain ${
                floatAnimEnabled ? 'family-float-choco-slow' : ''
              }`}
              style={{
                filter: `drop-shadow(0 18px 24px ${palette.dropShadowRgba})`,
              }}
            />
          </div>

          {/* Subtle Desktop-Only Sculptural Cocoa Droplets along the Ribbon Trajectory */}
          {isDesktopStage && (
            <>
              <img
                src={activeAssets.cocoaDropletA}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className={`absolute z-[24] w-[3.4%] h-auto object-contain pointer-events-none ${
                  floatAnimEnabled ? 'family-float-choco-counter' : ''
                }`}
                style={{
                  left: '17%',
                  bottom: '24%',
                  opacity: assembled ? emphasis.chocolateOpacity * 0.82 : 0,
                  transition: `opacity 520ms ${CINEMATIC_EASE} 300ms`,
                }}
              />
              <img
                src={activeAssets.cocoaDropletB}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className={`absolute z-[24] w-[3.0%] h-auto object-contain pointer-events-none ${
                  floatAnimEnabled ? 'family-float-choco-slow' : ''
                }`}
                style={{
                  left: '74%',
                  bottom: '42%',
                  opacity: assembled ? emphasis.chocolateOpacity * 0.78 : 0,
                  transition: `opacity 520ms ${CINEMATIC_EASE} 320ms`,
                }}
              />
            </>
          )}

          {/* LAYER 11a (z-[25]) — Silver Foil Bite: FRONT FACE (Authentic HappiMe Circular Seal) */}
          <div
            data-testid={`family-bite-front${suffix}`}
            className="absolute z-[25] flex items-center justify-center pointer-events-none"
            style={{
              ...boxStyle(comp.biteFront),
              transform: reducedMotion
                ? `rotate(${comp.biteFront.tiltDeg}deg)`
                : `translate3d(${
                    parallax.biteFrontX + (assembled ? 0 : -22)
                  }px, ${
                    parallax.biteFrontY +
                    emphasis.bitesLiftY +
                    (assembled ? 0 : 24) +
                    (isOutgoingSwitch ? 10 : 0)
                  }px, 0) rotate(${
                    comp.biteFront.tiltDeg + emphasis.biteFrontTiltDelta + (assembled ? 0 : -4)
                  }deg) scale(${emphasis.bitesScale * (isOutgoingSwitch ? 0.93 : 1)})`,
              opacity: assembled ? (isOutgoingSwitch ? 0.45 : emphasis.bitesOpacity) : 0,
              transition: reducedMotion
                ? 'opacity 200ms ease'
                : `transform 740ms ${CINEMATIC_EASE} 140ms, opacity 460ms ${CINEMATIC_EASE} 120ms`,
            }}
          >
            <div
              className={`relative w-full h-full ${
                floatAnimEnabled ? 'family-float-bite-front' : ''
              }`}
            >
              {FLAVOUR_IDS.map((fid) => {
                const isCurrent = fid === activeFlavour;
                const fidCopy = getProductFamilyCopy(language, fid);
                return (
                  <img
                    key={fid}
                    src={PRODUCT_FAMILY_ASSETS[fid].biteFront}
                    alt={isCurrent ? fidCopy.altText.biteFront : ''}
                    aria-hidden={!isCurrent}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain"
                    style={{
                      filter: `drop-shadow(0 16px 20px ${palette.dropShadowRgba})`,
                      opacity: isCurrent ? 1 : 0,
                      transform: reducedMotion
                        ? 'none'
                        : isCurrent
                          ? 'translate3d(0, 0, 0) scale(1)'
                          : 'translate3d(-8px, 10px, 0) scale(0.92)',
                      transition: reducedMotion
                        ? 'opacity 180ms ease'
                        : `opacity 460ms ${CINEMATIC_EASE} 90ms, transform 540ms ${CINEMATIC_EASE} 90ms`,
                    }}
                  />
                );
              })}

              {emphasis.foilGlintActive && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 overflow-hidden rounded-[14%] pointer-events-none"
                >
                  <div
                    key={`front-${foilSweepKey}`}
                    className="family-foil-glint absolute inset-y-1 left-0 w-1/2 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.62) 50%, transparent 100%)',
                      mixBlendMode: 'overlay',
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* LAYER 11b (z-[26]) — Silver Foil Bite: ALTERNATE / BACK FACE (Calm Bite / Love Your Period Days) */}
          <div
            data-testid={`family-bite-alt${suffix}`}
            className="absolute z-[26] flex items-center justify-center pointer-events-none"
            style={{
              ...boxStyle(comp.biteAlt),
              transform: reducedMotion
                ? `rotate(${comp.biteAlt.tiltDeg}deg)`
                : `translate3d(${
                    parallax.biteAltX + (assembled ? 0 : 18)
                  }px, ${
                    parallax.biteAltY +
                    emphasis.bitesLiftY +
                    (assembled ? 0 : 28) +
                    (isOutgoingSwitch ? 12 : 0)
                  }px, 0) rotate(${
                    comp.biteAlt.tiltDeg + emphasis.biteAltTiltDelta + (assembled ? 0 : 4)
                  }deg) scale(${emphasis.bitesScale * (isOutgoingSwitch ? 0.93 : 1)})`,
              opacity: assembled ? (isOutgoingSwitch ? 0.45 : emphasis.bitesOpacity) : 0,
              transition: reducedMotion
                ? 'opacity 200ms ease'
                : `transform 780ms ${CINEMATIC_EASE} 220ms, opacity 480ms ${CINEMATIC_EASE} 180ms`,
            }}
          >
            <div
              className={`relative w-full h-full ${
                floatAnimEnabled ? 'family-float-bite-alt' : ''
              }`}
            >
              {FLAVOUR_IDS.map((fid) => {
                const isCurrent = fid === activeFlavour;
                const fidCopy = getProductFamilyCopy(language, fid);
                return (
                  <img
                    key={fid}
                    src={PRODUCT_FAMILY_ASSETS[fid].biteAlt}
                    alt={isCurrent ? fidCopy.altText.biteAlt : ''}
                    aria-hidden={!isCurrent}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-contain"
                    style={{
                      filter: `drop-shadow(0 18px 22px ${palette.dropShadowRgba})`,
                      opacity: isCurrent ? 1 : 0,
                      transform: reducedMotion
                        ? 'none'
                        : isCurrent
                          ? 'translate3d(0, 0, 0) scale(1)'
                          : 'translate3d(8px, 12px, 0) scale(0.92)',
                      transition: reducedMotion
                        ? 'opacity 180ms ease'
                        : `opacity 480ms ${CINEMATIC_EASE} 120ms, transform 560ms ${CINEMATIC_EASE} 120ms`,
                    }}
                  />
                );
              })}

              {emphasis.foilGlintActive && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 overflow-hidden rounded-[14%] pointer-events-none"
                >
                  <div
                    key={`alt-${foilSweepKey}`}
                    className="family-foil-glint absolute inset-y-1 left-0 w-1/2 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.62) 50%, transparent 100%)',
                      mixBlendMode: 'overlay',
                      animationDelay: '140ms',
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="explorer"
      data-stage-scene="explorer"
      data-family-theme={palette.id}
      data-family-flavour={activeFlavour}
      data-family-phase={phase}
      data-family-switch-stage={switchStage}
      data-family-focused-format={activeFormat ?? 'none'}
      data-family-composition="floating"
      data-testid="product-family-section"
      aria-label={copy.sectionAriaLabel}
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      className="relative overflow-x-clip chromatic-transition lg:min-h-[100svh] lg:flex lg:items-center"
      style={{
        backgroundColor: palette.sectionBg,
        color: palette.primaryInk,
      }}
    >
      {/* Compatibility anchor for legacy #ritual deep links while preserving #explorer */}
      <span id="ritual" className="sr-only" aria-hidden="true" />

      {/* Polite screen-reader announcement for product world switches */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* LAYER 01a (z-0) — Synchronized Crossfading Calm (#0B6477) <-> Period (#F7B5AD) Brand Gradients */}
      {FLAVOUR_IDS.map((fid) => {
        const fidPalette = getProductFamilyPalette(fid);
        const isCurrent = fid === activeFlavour;
        return (
          <div
            key={`bg-${fid}`}
            aria-hidden="true"
            className="absolute inset-0 z-0 pointer-events-none"
            style={{
              backgroundImage: fidPalette.sectionGradient,
              opacity: isCurrent ? 1 : 0,
              transition: reducedMotion
                ? 'opacity 180ms ease'
                : `opacity 560ms ${CINEMATIC_EASE}`,
            }}
          />
        );
      })}

      {/* LAYER 01b–02 (z-0 / z-[1]) — Soft Studio Illumination & Subtle Diagonal Light Beams */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: palette.studioLighting,
          transition: `opacity 560ms ${CINEMATIC_EASE}`,
        }}
      />
      <div
        aria-hidden="true"
        className={`absolute -inset-x-10 inset-y-0 z-[1] pointer-events-none ${
          !isCompact && !reducedMotion ? 'family-studio-rays' : ''
        } ${!isVisibleOnScreen ? 'family-motion-paused' : ''}`}
        style={{
          background: palette.diagonalLightRays,
          opacity: revealed ? 0.85 : 0,
          transition: `opacity 680ms ${CINEMATIC_EASE}`,
        }}
      />

      {/* Main Responsive Content Container — NO z-index wrapper so child layers interleave cleanly with fixed z-20 ProductStage */}
      <div className="relative w-full happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 pt-[74px] pb-36 min-[375px]:pt-[82px] sm:pt-[92px] sm:pb-28 lg:pt-[92px] lg:pb-16 xl:pt-[96px] xl:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-7 lg:gap-8 xl:gap-10 items-center">
          {/* ZONE A — LEFT EDITORIAL COLUMN (~36% desktop safe zone; no z-index on wrapper so compact stage interleaves with fixed z-20 3D jar) */}
          <div
            data-testid="family-editorial-zone"
            className="relative lg:col-span-5 xl:col-span-4 flex flex-col items-start gap-3.5 min-[375px]:gap-4 sm:gap-5 lg:gap-5 xl:gap-6"
          >
            {/* 1. Luxury Calm Bites / Period Bites Sliding Capsule Switcher */}
            <div
              role="group"
              aria-label={copy.switcherAriaLabel}
              data-testid="family-product-switcher"
              className="relative z-[30] w-full sm:w-auto sm:min-w-[292px] lg:w-full max-w-[330px] grid grid-cols-2 p-1 rounded-full"
              style={{
                backgroundColor: palette.switcherBg,
                border: `1px solid ${palette.switcherBorder}`,
              }}
            >
              {/* Smooth Sliding Capsule Indicator */}
              <div
                aria-hidden="true"
                className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full pointer-events-none"
                style={{
                  backgroundColor: palette.switcherActiveBg,
                  transform:
                    activeFlavour === 'bergamot'
                      ? 'translate3d(0%, 0, 0)'
                      : 'translate3d(100%, 0, 0)',
                  transition: reducedMotion
                    ? 'none'
                    : `transform 420ms ${CINEMATIC_EASE}, background-color 420ms ${CINEMATIC_EASE}`,
                }}
              />

              {copy.switcherOptions.map((option) => {
                const selected = activeFlavour === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleProductSwitch(option.id)}
                    aria-pressed={selected}
                    data-testid={`family-switch-${option.id}`}
                    className="relative z-10 min-h-[44px] px-4 py-2 rounded-full flex items-center justify-center text-[12px] sm:text-[12.5px] font-bold tracking-[0.03em] whitespace-nowrap cursor-pointer transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      color: selected
                        ? palette.switcherActiveFg
                        : palette.switcherInactiveInk,
                      outlineColor: palette.focusRing,
                    }}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {/* 2. Collection Eyebrow + Editorial Hairline */}
            <div
              data-testid="family-eyebrow"
              className="relative z-[30] flex items-center gap-3.5 w-full"
              style={{
                opacity: revealed ? 1 : 0,
                transform:
                  revealed || reducedMotion ? 'none' : 'translate3d(0, 10px, 0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 420ms ${CINEMATIC_EASE}, transform 480ms ${CINEMATIC_EASE}`,
              }}
            >
              <p
                className="text-[11px] sm:text-[11.5px] font-extrabold tracking-[0.18em] uppercase whitespace-nowrap"
                style={{ color: palette.accentInk }}
              >
                <BrandText text={copy.eyebrow} />
              </p>
              <span
                aria-hidden="true"
                className="hidden min-[360px]:block h-px flex-1 max-w-[72px]"
                style={{ backgroundColor: palette.strongHairline }}
              />
            </div>

            {/* 3. Commanding Editorial Headline ("Little moments. / Many ways to make them yours.") */}
            <h2
              data-testid="family-headline"
              className="relative z-[30] font-display font-extrabold headline-balance text-[clamp(2.05rem,9.2vw,2.85rem)] sm:text-[clamp(2.55rem,5.4vw,3.35rem)] lg:text-[clamp(2.35rem,3.15vw,3.3rem)] leading-[0.98] tracking-[-0.036em]"
              style={{
                opacity: revealed ? 1 : 0,
                transform:
                  revealed || reducedMotion ? 'none' : 'translate3d(0, 16px, 0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 480ms ${CINEMATIC_EASE} 70ms, transform 560ms ${CINEMATIC_EASE} 70ms`,
              }}
            >
              <span className="block">{copy.headlineLine1}</span>
              <span className="block" style={{ color: palette.accentInk }}>
                {copy.headlineLine2}
              </span>
            </h2>

            {/* 4. Concise Supporting Line & Emotional Closing Line */}
            <div
              className="relative z-[30] space-y-2 max-w-[34ch]"
              style={{
                opacity: revealed ? 1 : 0,
                transform:
                  revealed || reducedMotion ? 'none' : 'translate3d(0, 12px, 0)',
                transition: reducedMotion
                  ? 'none'
                  : `opacity 500ms ${CINEMATIC_EASE} 120ms, transform 580ms ${CINEMATIC_EASE} 120ms`,
              }}
            >
              <p
                data-testid="family-description"
                className="text-[15px] sm:text-[16px] lg:text-[15.5px] leading-[1.56] font-medium"
                style={{ color: palette.mutedInk }}
              >
                {copy.supportingCopy}
              </p>
              <p
                data-testid="family-closing-line"
                className="font-display text-[14px] sm:text-[15px] lg:text-[14.5px] font-bold leading-[1.35] tracking-[-0.01em]"
                style={{ color: palette.accentInk }}
              >
                {copy.closingLine}
              </p>
            </div>

            {/* 5 (Mobile & Tablet Portrait Only). Dedicated Full-Width Floating Product Stage */}
            {renderProductFamilyStage('compact')}

            {/* 6. Interactive Packaging Exploration Controls (Jar | Pouch | Bite) */}
            <div className="relative z-[30] w-full max-w-[344px] flex flex-col gap-2.5 pt-1">
              <div
                role="group"
                aria-label={copy.formatsAriaLabel}
                data-testid="family-format-indicators"
                className="w-full grid grid-cols-3 gap-2.5"
              >
                {copy.formats.map((format, index) => {
                  const isEmphasized = activeFormat === format.id;
                  const isPinned = pinnedFormat === format.id;
                  return (
                    <button
                      key={format.id}
                      type="button"
                      aria-pressed={isPinned}
                      data-testid={`family-format-${format.id}`}
                      onMouseEnter={() => handleFormatHover(format.id)}
                      onMouseLeave={() => handleFormatHover(null)}
                      onFocus={() => handleFormatHover(format.id)}
                      onBlur={() => handleFormatHover(null)}
                      onClick={() => handleFormatSelect(format.id)}
                      className="group relative min-h-[68px] px-2.5 py-2.5 rounded-xl flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-[background-color,border-color,color,transform] duration-250 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        backgroundColor: isEmphasized
                          ? palette.controlActiveBg
                          : palette.controlBg,
                        border: `1px solid ${
                          isEmphasized
                            ? palette.controlActiveBorder
                            : palette.controlBorder
                        }`,
                        color: isEmphasized
                          ? palette.controlActiveInk
                          : palette.controlInactiveInk,
                        outlineColor: palette.focusRing,
                        opacity: revealed ? 1 : 0,
                        transform:
                          revealed || reducedMotion
                            ? 'none'
                            : 'translate3d(0, 12px, 0)',
                        transition: reducedMotion
                          ? 'background-color 180ms ease, border-color 180ms ease, color 180ms ease'
                          : `background-color 240ms ${CINEMATIC_EASE}, border-color 240ms ${CINEMATIC_EASE}, color 240ms ${CINEMATIC_EASE}, opacity 460ms ${CINEMATIC_EASE} ${
                              150 + index * 60
                            }ms, transform 520ms ${CINEMATIC_EASE} ${150 + index * 60}ms`,
                      }}
                    >
                      <PackagingIcon id={format.id} />
                      <span className="text-[12px] font-bold tracking-[0.04em] whitespace-nowrap">
                        {format.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1.5 left-1/2 -translate-x-1/2 h-[2px] w-6 rounded-full transition-transform duration-250"
                        style={{
                          backgroundColor: palette.accentInk,
                          transform: isEmphasized
                            ? 'translateX(-50%) scaleX(1)'
                            : 'translateX(-50%) scaleX(0)',
                        }}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Single-Line Verified Packaging Caption (stable height, zero layout shift) */}
              <div
                data-testid="family-format-caption"
                className="min-h-[36px] flex items-center"
              >
                <p
                  className="text-[12.5px] leading-[1.42] font-medium transition-opacity duration-250"
                  style={{
                    color: palette.mutedInk,
                    opacity: activeFormatMeta ? 0.94 : 0.66,
                  }}
                >
                  {activeFormatMeta
                    ? `${activeFormatMeta.fullName} — ${activeFormatMeta.caption}`
                    : copy.formats[0].caption}
                </p>
              </div>
            </div>

            {/* 7. Primary Rounded Product CTA -> Active Product Details Experience */}
            <div className="relative z-[30] w-full sm:w-auto pt-1">
              <button
                type="button"
                onClick={() => onExploreProduct(activeFlavour)}
                data-testid="family-explore-cta"
                className="w-full sm:w-auto min-h-[52px] px-7 py-3.5 rounded-full inline-flex items-center justify-center gap-2.5 text-[13.5px] sm:text-[14px] font-extrabold tracking-[0.02em] whitespace-nowrap cursor-pointer transition-[transform,opacity,background-color] duration-200 hover:opacity-92 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-3"
                style={{
                  backgroundColor: palette.ctaBg,
                  color: palette.ctaFg,
                  boxShadow: palette.ctaShadow,
                  outlineColor: palette.focusRing,
                }}
              >
                <span>{copy.ctaLabel}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* ZONE B (Desktop Only) — FLOATING COMMERCIAL PRODUCT-FAMILY STAGE (~62–66% width) */}
          <div className="hidden lg:block lg:col-span-7 xl:col-span-8">
            {renderProductFamilyStage('desktop')}
          </div>
        </div>
      </div>
    </section>
  );
}

const PRODUCT_FAMILY_PALETTES_WORD_COLORS = {
  calm: 'rgba(229, 243, 245, 0.13)',
  period: 'rgba(99, 46, 54, 0.12)',
} as const;

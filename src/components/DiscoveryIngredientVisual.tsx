import { useState, type CSSProperties } from 'react';
import type { FlavourId } from '../data/products';
import type { IngredientMarkerKind } from '../data/happimeContent';
import {
  getIngredientVisualSpec,
  type IngredientVisualPalette,
} from '../utils/ingredientVisualIdentity';

interface DiscoveryIngredientVisualProps {
  flavourId: FlavourId;
  marker: IngredientMarkerKind;
  reducedMotion: boolean;
  staggerMs: number;
  testId?: string;
}

function CocoaFallbackArt({ palette }: { palette: IngredientVisualPalette }) {
  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      aria-hidden="true"
      className="w-full h-full"
    >
      <path
        d="M24 72C22 44 43 22 72 24C86 25 90 36 86 52C81 74 59 90 36 87C27 86 24 79 24 72Z"
        fill={palette.surfaceTint}
        stroke={palette.strokePrimary}
        strokeWidth="1.8"
      />
      <ellipse cx="49" cy="56" rx="8" ry="12" transform="rotate(-32 49 56)" fill={palette.strokeSecondary} />
      <ellipse cx="62" cy="46" rx="7" ry="10" transform="rotate(-32 62 46)" fill={palette.strokePrimary} />
      <ellipse cx="59" cy="65" rx="7" ry="10" transform="rotate(-32 59 65)" fill={palette.strokeSecondary} />
    </svg>
  );
}

function CocoaPhotographicVisual({
  flavourId,
  palette,
  podSrc,
  beansSrc,
  podAlt,
  beansAlt,
  reducedMotion,
}: {
  flavourId: FlavourId;
  palette: IngredientVisualPalette;
  podSrc: string;
  beansSrc: string;
  podAlt: string;
  beansAlt: string;
  reducedMotion: boolean;
}) {
  const [podFailed, setPodFailed] = useState(false);
  const [beansFailed, setBeansFailed] = useState(false);

  return (
    <div
      data-visual-kind="cocoa-photo"
      data-visual-flavour={flavourId}
      className="discovery-visual-stage relative w-full h-full flex items-center justify-center overflow-visible"
    >
      {/* Delicate brand-coloured open-arc architectural outline */}
      <svg
        viewBox="0 0 112 112"
        fill="none"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      >
        <circle
          cx="56"
          cy="56"
          r="49"
          fill={palette.surfaceTint}
          className="discovery-emblem-disc chromatic-transition"
        />
        <path
          d="M 20 26 A 48 48 0 0 1 94 31"
          stroke={palette.strokePrimary}
          strokeWidth="1.5"
          strokeLinecap="round"
          pathLength={100}
          className={reducedMotion ? '' : 'discovery-line-draw'}
        />
        <path
          d="M 96 78 A 48 48 0 0 1 21 86"
          stroke={palette.strokeSecondary}
          strokeWidth="1.25"
          strokeLinecap="round"
          pathLength={100}
          className={reducedMotion ? '' : 'discovery-line-draw discovery-line-draw-delay'}
        />
        <circle
          cx="94"
          cy="31"
          r="2.2"
          fill={palette.accentNode}
          className={reducedMotion ? '' : 'discovery-node-pop'}
        />
        <circle
          cx="21"
          cy="86"
          r="2"
          fill={palette.strokePrimary}
          className={reducedMotion ? '' : 'discovery-node-pop'}
        />
      </svg>

      {podFailed && beansFailed ? (
        <CocoaFallbackArt palette={palette} />
      ) : (
        <>
          {/* Layer 1: Authentic studio cacao pod cutout */}
          {!podFailed && (
            <img
              src={podSrc}
              alt={podAlt}
              loading="eager"
              decoding="async"
              draggable={false}
              onError={() => setPodFailed(true)}
              data-testid="cocoa-pod-photo"
              className={`discovery-cocoa-pod relative z-[2] w-[78%] h-[78%] -translate-x-[10%] -translate-y-[8%] object-contain select-none pointer-events-none ${
                reducedMotion ? '' : 'discovery-cocoa-pod-anim'
              }`}
              style={{ filter: palette.photoDropShadow }}
            />
          )}

          {/* Layer 2: Coordinated roasted cocoa beans + snapped dark chocolate */}
          {!beansFailed && (
            <img
              src={beansSrc}
              alt={beansAlt}
              loading="eager"
              decoding="async"
              draggable={false}
              onError={() => setBeansFailed(true)}
              data-testid="cocoa-beans-photo"
              className={`discovery-cocoa-beans absolute z-[3] right-[-4%] bottom-[-2%] w-[58%] h-[58%] object-contain select-none pointer-events-none ${
                reducedMotion ? '' : 'discovery-cocoa-beans-anim'
              }`}
              style={{ filter: palette.photoDropShadow }}
            />
          )}
        </>
      )}
    </div>
  );
}

function MagnesiumEmblem({
  flavourId,
  palette,
  reducedMotion,
}: {
  flavourId: FlavourId;
  palette: IngredientVisualPalette;
  reducedMotion: boolean;
}) {
  const sheenId = `mg-sheen-${flavourId}`;
  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      role="img"
      aria-label="Mg"
      data-visual-kind="mineral-mg"
      data-visual-symbol="Mg"
      data-visual-flavour={flavourId}
      className="discovery-visual-stage w-full h-full overflow-visible"
    >
      <defs>
        <linearGradient id={sheenId} x1="12%" y1="10%" x2="88%" y2="90%">
          <stop offset="0%" stopColor={palette.surfaceHighlight} stopOpacity="0.85" />
          <stop offset="52%" stopColor={palette.surfaceTint} stopOpacity="0.92" />
          <stop offset="100%" stopColor={palette.surfaceTint} stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {/* Recessed dimensional circular base */}
      <circle
        cx="56"
        cy="56"
        r="41"
        fill={`url(#${sheenId})`}
        stroke={palette.strokeSubtle}
        strokeWidth="1.2"
        className="discovery-emblem-disc chromatic-transition"
      />

      {/* Refined outer orbital circular arcs (calm editorial luxury — not an atomic diagram) */}
      <path
        d="M 16 40 A 44 44 0 0 1 94 34"
        stroke={palette.strokePrimary}
        strokeWidth="1.8"
        strokeLinecap="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw'}
      />
      <path
        d="M 96 72 A 44 44 0 0 1 19 79"
        stroke={palette.strokeSecondary}
        strokeWidth="1.5"
        strokeLinecap="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw discovery-line-draw-delay'}
      />

      {/* Offset calibrated inner accent arc */}
      <path
        d="M 30 29 A 36 36 0 0 1 83 31"
        stroke={palette.strokeSubtle}
        strokeWidth="1.15"
        strokeLinecap="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw discovery-line-draw-delay'}
      />

      {/* Subtle anchor nodes */}
      <circle
        cx="94"
        cy="34"
        r="2.6"
        fill={palette.accentNode}
        className={reducedMotion ? '' : 'discovery-node-pop'}
      />
      <circle
        cx="19"
        cy="79"
        r="2.2"
        fill={palette.strokePrimary}
        className={reducedMotion ? '' : 'discovery-node-pop'}
      />

      {/* Dimensional Mg chemical monogram with directional mask reveal */}
      <g className={reducedMotion ? '' : 'discovery-monogram-mask'}>
        <text
          x="56"
          y="67"
          textAnchor="middle"
          fill={palette.symbolFill}
          className="font-display font-extrabold select-none chromatic-transition"
          style={{
            fontSize: '36px',
            letterSpacing: '-0.04em',
            filter: `drop-shadow(0 2px 5px ${palette.symbolShadow})`,
          }}
        >
          Mg
        </text>
      </g>

      {/* Subtle directional highlight sweep */}
      <path
        d="M 38 22 L 74 22"
        stroke={palette.sheenColor}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.72"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-highlight-sweep'}
      />
    </svg>
  );
}

function CalciumEmblem({
  flavourId,
  palette,
  reducedMotion,
}: {
  flavourId: FlavourId;
  palette: IngredientVisualPalette;
  reducedMotion: boolean;
}) {
  const sheenId = `ca-sheen-${flavourId}`;
  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      role="img"
      aria-label="Ca"
      data-visual-kind="mineral-ca"
      data-visual-symbol="Ca"
      data-visual-flavour={flavourId}
      className="discovery-visual-stage w-full h-full overflow-visible"
    >
      <defs>
        <linearGradient id={sheenId} x1="15%" y1="8%" x2="85%" y2="92%">
          <stop offset="0%" stopColor={palette.surfaceHighlight} stopOpacity="0.9" />
          <stop offset="56%" stopColor={palette.surfaceTint} stopOpacity="0.92" />
          <stop offset="100%" stopColor={palette.surfaceTint} stopOpacity="0.48" />
        </linearGradient>
      </defs>

      {/* Architectural chamfered octagonal facet fill */}
      <polygon
        points="56,11 89,25 101,56 89,87 56,101 23,87 11,56 23,25"
        fill={`url(#${sheenId})`}
        className="discovery-emblem-disc chromatic-transition"
      />

      {/* Outer geometric chamfered structure draws first */}
      <polygon
        points="56,11 89,25 101,56 89,87 56,101 23,87 11,56 23,25"
        stroke={palette.strokePrimary}
        strokeWidth="1.75"
        strokeLinejoin="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw'}
      />

      {/* Inner refined rotated facet frame */}
      <polygon
        points="56,19 83,31 93,56 83,81 56,93 29,81 19,56 29,31"
        stroke={palette.strokeSubtle}
        strokeWidth="1.1"
        strokeLinejoin="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw discovery-line-draw-delay'}
      />

      {/* Precision axial facet ticks */}
      <path
        d="M56 11V19M56 93V101M11 56H19M93 56H101"
        stroke={palette.strokeSecondary}
        strokeWidth="1.35"
        strokeLinecap="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw discovery-line-draw-delay'}
      />

      {/* Dimensional Ca monogram reveal inside structure */}
      <g className={reducedMotion ? '' : 'discovery-monogram-mask'}>
        <text
          x="56"
          y="67"
          textAnchor="middle"
          fill={palette.symbolFill}
          className="font-display font-extrabold select-none chromatic-transition"
          style={{
            fontSize: '36px',
            letterSpacing: '-0.03em',
            filter: `drop-shadow(0 2px 5px ${palette.symbolShadow})`,
          }}
        >
          Ca
        </text>
      </g>

      {/* Delicate directional facet highlight */}
      <path
        d="M 56 11 L 89 25"
        stroke={palette.sheenColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.82"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-highlight-sweep'}
      />
    </svg>
  );
}

function SodiumPotassiumEmblem({
  flavourId,
  palette,
  reducedMotion,
}: {
  flavourId: FlavourId;
  palette: IngredientVisualPalette;
  reducedMotion: boolean;
}) {
  const sheenId = `nak-sheen-${flavourId}`;
  return (
    <svg
      viewBox="0 0 136 92"
      fill="none"
      role="img"
      aria-label="Na + K"
      data-visual-kind="mineral-na-k"
      data-visual-symbol="Na + K"
      data-visual-flavour={flavourId}
      className="discovery-visual-stage w-full h-full overflow-visible"
    >
      <defs>
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.surfaceHighlight} stopOpacity="0.9" />
          <stop offset="100%" stopColor={palette.surfaceTint} stopOpacity="0.88" />
        </linearGradient>
      </defs>

      {/* Coordinating bridge line drawn cleanly between Na and K */}
      <line
        x1="52"
        y1="46"
        x2="84"
        y2="46"
        stroke={palette.strokePrimary}
        strokeWidth="2"
        strokeLinecap="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-bridge-draw'}
      />

      {/* Refined central + nexus */}
      <g className={reducedMotion ? '' : 'discovery-node-pop'}>
        <circle
          cx="68"
          cy="46"
          r="6.8"
          fill={palette.surfaceTint}
          stroke={palette.strokePrimary}
          strokeWidth="1.35"
        />
        <path
          d="M68 42.9V49.1M64.9 46H71.1"
          stroke={palette.symbolFill}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>

      {/* Left Mineral Emblem: Na (enters smoothly from left) */}
      <g className={reducedMotion ? '' : 'discovery-na-enter'}>
        <circle
          cx="28"
          cy="46"
          r="24"
          fill={`url(#${sheenId})`}
          stroke={palette.strokePrimary}
          strokeWidth="1.85"
          className="chromatic-transition"
        />
        <path
          d="M 12 30 A 23 23 0 0 1 43 29"
          stroke={palette.sheenColor}
          strokeWidth="1.3"
          strokeOpacity="0.72"
          strokeLinecap="round"
        />
        <text
          x="28"
          y="54"
          textAnchor="middle"
          fill={palette.symbolFill}
          className="font-display font-extrabold select-none chromatic-transition"
          style={{
            fontSize: '22px',
            letterSpacing: '-0.03em',
            filter: `drop-shadow(0 1px 4px ${palette.symbolShadow})`,
          }}
        >
          Na
        </text>
      </g>

      {/* Right Mineral Emblem: K (enters smoothly from right) */}
      <g className={reducedMotion ? '' : 'discovery-k-enter'}>
        <circle
          cx="108"
          cy="46"
          r="24"
          fill={`url(#${sheenId})`}
          stroke={palette.strokePrimary}
          strokeWidth="1.85"
          className="chromatic-transition"
        />
        <path
          d="M 92 30 A 23 23 0 0 1 123 29"
          stroke={palette.sheenColor}
          strokeWidth="1.3"
          strokeOpacity="0.72"
          strokeLinecap="round"
        />
        <text
          x="108"
          y="54.5"
          textAnchor="middle"
          fill={palette.symbolFill}
          className="font-display font-extrabold select-none chromatic-transition"
          style={{
            fontSize: '24px',
            letterSpacing: '-0.02em',
            filter: `drop-shadow(0 1px 4px ${palette.symbolShadow})`,
          }}
        >
          K
        </text>
      </g>

      {/* Subtle framing arcs above and below to unify the twin emblem */}
      <path
        d="M 38 15 Q 68 5 98 15"
        stroke={palette.strokeSubtle}
        strokeWidth="1.25"
        strokeLinecap="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw discovery-line-draw-delay'}
      />
      <path
        d="M 38 77 Q 68 87 98 77"
        stroke={palette.strokeSubtle}
        strokeWidth="1.25"
        strokeLinecap="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw discovery-line-draw-delay'}
      />
    </svg>
  );
}

function IronEmblem({
  flavourId,
  palette,
  reducedMotion,
}: {
  flavourId: FlavourId;
  palette: IngredientVisualPalette;
  reducedMotion: boolean;
}) {
  const sheenId = `fe-sheen-${flavourId}`;
  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      role="img"
      aria-label="Fe"
      data-visual-kind="mineral-fe"
      data-visual-symbol="Fe"
      data-visual-flavour={flavourId}
      className="discovery-visual-stage w-full h-full overflow-visible"
    >
      <defs>
        <linearGradient id={sheenId} x1="18%" y1="6%" x2="82%" y2="94%">
          <stop offset="0%" stopColor={palette.surfaceHighlight} stopOpacity="0.95" />
          <stop offset="50%" stopColor={palette.surfaceTint} stopOpacity="0.9" />
          <stop offset="100%" stopColor={palette.surfaceTint} stopOpacity="0.55" />
        </linearGradient>
      </defs>

      {/* Architectural faceted hexagonal crest (brushed mineral strength — no rust/nails) */}
      <polygon
        points="56,10 95,30 95,72 56,102 17,72 17,30"
        fill={`url(#${sheenId})`}
        className="discovery-emblem-disc chromatic-transition"
      />

      {/* Outer beveled shield structure draws smoothly */}
      <polygon
        points="56,10 95,30 95,72 56,102 17,72 17,30"
        stroke={palette.strokePrimary}
        strokeWidth="1.85"
        strokeLinejoin="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw'}
      />

      {/* Inner metallic-inspired faceted bevel */}
      <polygon
        points="56,19 86,35 86,68 56,92 26,68 26,35"
        stroke={palette.strokeSubtle}
        strokeWidth="1.15"
        strokeLinejoin="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw discovery-line-draw-delay'}
      />

      {/* Top & bottom crown facets */}
      <path
        d="M56 10V19M56 92V102"
        stroke={palette.strokeSecondary}
        strokeWidth="1.4"
        strokeLinecap="round"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-line-draw discovery-line-draw-delay'}
      />

      {/* Dimensional Fe monogram revealed cleanly inside crest */}
      <g className={reducedMotion ? '' : 'discovery-monogram-mask'}>
        <text
          x="56"
          y="67"
          textAnchor="middle"
          fill={palette.symbolFill}
          className="font-display font-extrabold select-none chromatic-transition"
          style={{
            fontSize: '36px',
            letterSpacing: '-0.03em',
            filter: `drop-shadow(0 2px 5px ${palette.symbolShadow})`,
          }}
        >
          Fe
        </text>
      </g>

      {/* Subtle reflective highlight across upper metallic bevel */}
      <path
        d="M 22 31 L 56 13 L 90 31"
        stroke={palette.sheenColor}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.86"
        pathLength={100}
        className={reducedMotion ? '' : 'discovery-highlight-sweep'}
      />
    </svg>
  );
}

export function DiscoveryIngredientVisual({
  flavourId,
  marker,
  reducedMotion,
  staggerMs,
  testId,
}: DiscoveryIngredientVisualProps) {
  const spec = getIngredientVisualSpec(flavourId, marker);
  const isDualEmblem = spec.kind === 'mineral-na-k';

  return (
    <div
      data-testid={testId}
      data-visual-asset-type={spec.assetType}
      data-visual-kind={spec.kind}
      data-visual-symbol={spec.chemicalSymbol ?? 'cocoa'}
      aria-label={spec.ariaLabel}
      className={`discovery-visual-frame relative shrink-0 flex items-center justify-center select-none ${
        isDualEmblem
          ? 'w-[86px] h-[60px] sm:w-[98px] sm:h-[68px] lg:w-[104px] lg:h-[72px] xl:w-[110px] xl:h-[76px]'
          : 'w-[70px] h-[70px] sm:w-[80px] sm:h-[80px] lg:w-[84px] lg:h-[84px] xl:w-[90px] xl:h-[90px]'
      }`}
      style={
        {
          '--disc-visual-delay': `${staggerMs}ms`,
        } as CSSProperties
      }
    >
      {spec.kind === 'cocoa-photo' && spec.photoLayers && (
        <CocoaPhotographicVisual
          flavourId={flavourId}
          palette={spec.palette}
          podSrc={spec.photoLayers.podSrc}
          beansSrc={spec.photoLayers.beansAndChocolateSrc}
          podAlt={spec.photoLayers.podAlt}
          beansAlt={spec.photoLayers.beansAlt}
          reducedMotion={reducedMotion}
        />
      )}
      {spec.kind === 'mineral-mg' && (
        <MagnesiumEmblem
          flavourId={flavourId}
          palette={spec.palette}
          reducedMotion={reducedMotion}
        />
      )}
      {spec.kind === 'mineral-ca' && (
        <CalciumEmblem
          flavourId={flavourId}
          palette={spec.palette}
          reducedMotion={reducedMotion}
        />
      )}
      {spec.kind === 'mineral-na-k' && (
        <SodiumPotassiumEmblem
          flavourId={flavourId}
          palette={spec.palette}
          reducedMotion={reducedMotion}
        />
      )}
      {spec.kind === 'mineral-fe' && (
        <IronEmblem
          flavourId={flavourId}
          palette={spec.palette}
          reducedMotion={reducedMotion}
        />
      )}
    </div>
  );
}

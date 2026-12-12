import { BRAND_INFO, FLAVOURS, type FlavourId } from '../data/products';

interface BottleFallbackSvgProps {
  flavourId: FlavourId;
  className?: string;
}

/**
 * High-craft architectural vector bottle fallback used strictly when WebGL
 * is unavailable or while studio snapshots initialize.
 */
export function BottleFallbackSvg({ flavourId, className = 'w-full h-full' }: BottleFallbackSvgProps) {
  const product = FLAVOURS[flavourId];
  const spec = product.bottle3D;

  return (
    <svg
      viewBox="0 0 260 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={`${BRAND_INFO.name} ${product.name} preview`}
    >
      <defs>
        <linearGradient id={`glass-${flavourId}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={spec.liquidColor} stopOpacity="0.92" />
          <stop offset="32%" stopColor={spec.glassColor} stopOpacity="0.98" />
          <stop offset="68%" stopColor={spec.liquidColor} stopOpacity="0.9" />
          <stop offset="100%" stopColor={spec.liquidEmissive} stopOpacity="0.96" />
        </linearGradient>
        <radialGradient id={`shadow-${flavourId}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#181614" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#181614" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="130" cy="416" rx="68" ry="12" fill={`url(#shadow-${flavourId})`} />

      {/* Cap & foil neck */}
      <rect x="108" y="18" width="44" height="22" rx="3" fill={spec.capMetal} />
      <rect x="111" y="40" width="38" height="44" fill={spec.collarMetal} />
      <rect x="110" y="84" width="40" height="20" fill={spec.labelPaper} />

      {/* Sculpted bottle body */}
      <path
        d="M111 104 C111 124 72 142 72 178 L72 392 C72 404 82 412 96 412 L164 412 C178 412 188 404 188 392 L188 178 C188 142 149 124 149 104 Z"
        fill={`url(#glass-${flavourId})`}
      />

      {/* Specular highlight line */}
      <path
        d="M88 182 L88 386"
        stroke="#FFFFFF"
        strokeOpacity="0.32"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Cotton paper label */}
      <rect
        x="76"
        y="192"
        width="108"
        height="148"
        rx="2"
        fill={spec.labelPaper}
        stroke={spec.labelBorder}
        strokeWidth="1.2"
      />
      <text
        x="130"
        y="222"
        textAnchor="middle"
        fill={spec.labelAccent}
        fontSize="8"
        letterSpacing="2"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {spec.editionNumber}
      </text>
      <text
        x="130"
        y="255"
        textAnchor="middle"
        fill={spec.labelInk}
        fontSize="22"
        fontFamily="Cormorant Garamond, Georgia, serif"
      >
        {BRAND_INFO.name}
      </text>
      <line x1="98" y1="268" x2="162" y2="268" stroke={spec.labelAccent} strokeWidth="0.8" />
      <text
        x="130"
        y="292"
        textAnchor="middle"
        fill={spec.labelInk}
        fontSize="11"
        fontStyle="italic"
        fontFamily="Cormorant Garamond, Georgia, serif"
      >
        {product.shortName}
      </text>
      <text
        x="130"
        y="324"
        textAnchor="middle"
        fill={spec.labelAccent}
        fontSize="7"
        letterSpacing="1.5"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        PREVIEW · INDIA
      </text>
    </svg>
  );
}

import type { FlavourId } from '../data/products';
import { getProductExperienceContent } from '../utils/productExperienceData';

interface WrapperPlateProps {
  flavourId: FlavourId;
  /** 0 = sealed paper band, 1 = paper seam opens, 2 = silver foil unfolds, 3 = rich dark chocolate bite revealed */
  stage?: number;
  reducedMotion?: boolean;
  compact?: boolean;
  size?: 'hero-mini' | 'compact' | 'default';
}

const CHOCOLATE_MACRO_IMG = '/src/assets/images/happime_about_chocolate_1796885858473.jpg';

/**
 * Lightweight, GPU-composited photorealistic macro showcase of HappiMe's authentic
 * individual square chocolate packaging:
 *   1. Embossed metallic silver inner foil
 *   2. Real printed white paper band (`Calm Bite` / `LOVE YOUR PERIOD DAYS`)
 *   3. Visible overlapping middle seam that parts FIRST before foil unfolds
 *   4. Rich dark chocolate bite revealed inside
 *
 * Uses zero extra WebGL renderers or continuous RAF loops.
 */
export function ProductWrapperShowcase({
  flavourId,
  stage = 0,
  reducedMotion = false,
  compact = false,
  size,
}: WrapperPlateProps) {
  const experience = getProductExperienceContent(flavourId);
  const isCalm = flavourId === 'bergamot';

  const bandOpen = stage >= 1;
  const foilOpen = stage >= 2;
  const biteRevealed = stage >= 3;

  const transitionClass = reducedMotion
    ? 'transition-none'
    : 'transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]';

  const resolvedSize = size ?? (compact ? 'compact' : 'default');
  const sizeClass =
    resolvedSize === 'hero-mini'
      ? 'w-[104px] h-[104px] sm:w-[132px] sm:h-[132px] lg:w-[146px] lg:h-[146px]'
      : resolvedSize === 'compact'
        ? 'w-[220px] h-[220px] sm:w-[260px] sm:h-[260px]'
        : 'w-[235px] h-[235px] sm:w-[290px] sm:h-[290px] lg:w-[310px] lg:h-[310px]';

  return (
    <div
      data-testid={`wrapper-showcase-${flavourId}`}
      data-unwrap-stage={stage}
      className="relative flex items-center justify-center select-none"
    >
      {/* Grounded directional studio shadow beneath the square chocolate packet */}
      <div
        aria-hidden="true"
        className={`absolute -bottom-5 w-[82%] h-8 rounded-full pointer-events-none ${transitionClass}`}
        style={{
          background: isCalm
            ? 'radial-gradient(ellipse at center, rgba(5, 45, 54, 0.52) 0%, rgba(5, 45, 54, 0.16) 54%, transparent 76%)'
            : 'radial-gradient(ellipse at center, rgba(72, 33, 40, 0.46) 0%, rgba(72, 33, 40, 0.14) 54%, transparent 76%)',
          transform: foilOpen ? 'scaleX(1.16)' : 'scaleX(1)',
        }}
      />

      {/* Square Packaging Stage */}
      <div className={`relative ${sizeClass}`}>
        {/* Layer 1: Unfolded Metallic Silver Foil Base Bed */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 rounded-[8px] overflow-hidden ${transitionClass}`}
          style={{
            background:
              'linear-gradient(135deg, #F5F7FA 0%, #CFD6DF 22%, #FFFFFF 41%, #AEB7C4 62%, #E8EDF3 82%, #B8C1CE 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -2px 6px rgba(15,23,42,0.22), 0 18px 36px -14px rgba(2, 12, 30, 0.42)',
            transform: foilOpen ? 'scale(1.06) rotate(-1.5deg)' : 'scale(1) rotate(0deg)',
          }}
        >
          {/* Embossed metallic silver foil diamond micro-crinkle texture */}
          <div
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, rgba(255,255,255,0.46) 0px, rgba(255,255,255,0.46) 2px, transparent 2px, transparent 7px), repeating-linear-gradient(-45deg, rgba(71,85,105,0.22) 0px, rgba(71,85,105,0.22) 2px, transparent 2px, transparent 7px)',
            }}
          />
          {/* Specular diagonal studio sheen */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(122deg, transparent 18%, rgba(255,255,255,0.62) 38%, rgba(255,255,255,0.08) 54%, transparent 74%)',
            }}
          />
        </div>

        {/* Layer 2: Rich Dark Chocolate Square Seated Inside the Foil */}
        <div
          className={`absolute inset-[13%] rounded-[6px] overflow-hidden ${transitionClass}`}
          style={{
            opacity: foilOpen ? 1 : 0.08,
            transform: biteRevealed
              ? 'scale(1.06) translateY(-4px)'
              : foilOpen
                ? 'scale(0.98) translateY(0)'
                : 'scale(0.84)',
            boxShadow: biteRevealed
              ? '0 20px 32px -10px rgba(20, 10, 6, 0.65), inset 0 1px 0 rgba(255,220,195,0.22)'
              : '0 8px 18px -6px rgba(20, 10, 6, 0.45)',
          }}
        >
          <img
            src={CHOCOLATE_MACRO_IMG}
            alt="Rich dark chocolate HappiMe bite revealed inside unfolded silver foil"
            className="w-full h-full object-cover scale-110"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(145deg, rgba(255,255,255,0.14) 0%, transparent 45%, rgba(18,8,4,0.34) 100%)',
            }}
          />
        </div>

        {/* Layer 3: Embossed Metallic Silver Foil Folded Flaps (Part outward in Stage 2+) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-visible"
        >
          {/* Left Foil Flap */}
          <div
            className={`absolute inset-y-0 left-0 w-1/2 rounded-l-[8px] border-r border-slate-400/50 ${transitionClass}`}
            style={{
              background:
                'linear-gradient(115deg, #EEF2F7 0%, #C5CED9 38%, #F8FAFC 68%, #B2BCC8 100%)',
              transformOrigin: 'left center',
              transform: biteRevealed
                ? 'translate3d(-34%, 0, 0) scaleX(0.32) rotate(-7deg)'
                : foilOpen
                  ? 'translate3d(-24%, 0, 0) scaleX(0.46) rotate(-4deg)'
                  : 'translate3d(0, 0, 0) scaleX(1)',
              opacity: biteRevealed ? 0.5 : foilOpen ? 0.85 : 1,
              boxShadow: 'inset -6px 0 14px rgba(15, 23, 42, 0.14)',
            }}
          >
            <div
              className="absolute inset-0 opacity-55"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, rgba(255,255,255,0.45) 0px, rgba(255,255,255,0.45) 2px, transparent 2px, transparent 6px), repeating-linear-gradient(-45deg, rgba(51,65,85,0.18) 0px, rgba(51,65,85,0.18) 2px, transparent 2px, transparent 6px)',
              }}
            />
          </div>

          {/* Right Foil Flap */}
          <div
            className={`absolute inset-y-0 right-0 w-1/2 rounded-r-[8px] border-l border-white/60 ${transitionClass}`}
            style={{
              background:
                'linear-gradient(245deg, #F1F5F9 0%, #BAC4D1 36%, #FFFFFF 66%, #C2CBD6 100%)',
              transformOrigin: 'right center',
              transform: biteRevealed
                ? 'translate3d(34%, 0, 0) scaleX(0.32) rotate(7deg)'
                : foilOpen
                  ? 'translate3d(24%, 0, 0) scaleX(0.46) rotate(4deg)'
                  : 'translate3d(0, 0, 0) scaleX(1)',
              opacity: biteRevealed ? 0.5 : foilOpen ? 0.85 : 1,
              boxShadow: 'inset 6px 0 14px rgba(15, 23, 42, 0.12)',
            }}
          >
            <div
              className="absolute inset-0 opacity-55"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, rgba(255,255,255,0.45) 0px, rgba(255,255,255,0.45) 2px, transparent 2px, transparent 6px), repeating-linear-gradient(-45deg, rgba(51,65,85,0.18) 0px, rgba(51,65,85,0.18) 2px, transparent 2px, transparent 6px)',
              }}
            />
          </div>
        </div>

        {/* Layer 4: Authentic Printed Matte-White Paper Band with Visible Overlapping Middle Seam */}
        <div
          className="absolute inset-x-[-2%] top-1/2 -translate-y-1/2 h-[48%] pointer-events-none"
          aria-label={`Authentic ${experience.wrapperArtworkName} printed paper band`}
        >
          {/* Left Half of Printed Paper Band (splits cleanly at the overlapping middle seam) */}
          <div
            className={`absolute inset-y-0 left-0 w-[51%] overflow-hidden bg-[#F9F9F6] ${transitionClass}`}
            style={{
              transform: biteRevealed
                ? 'translate3d(-72%, -10%, 0) rotate(-9deg)'
                : bandOpen
                  ? 'translate3d(-44%, -3%, 0) rotate(-4deg)'
                  : 'translate3d(0, 0, 0)',
              opacity: biteRevealed ? 0 : foilOpen ? 0.35 : 1,
              boxShadow:
                '0 10px 22px -8px rgba(15, 23, 42, 0.36), inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(15,23,42,0.08)',
              borderRight: '1px solid rgba(15, 23, 42, 0.14)',
            }}
          >
            <img
              src={experience.wrapperPaperLabelSrc}
              alt={`${experience.wrapperArtworkName} authentic individual chocolate wrapper paper band`}
              className="w-[196%] max-w-none h-full object-contain object-left px-3 py-2"
            />
          </div>

          {/* Right Half of Printed Paper Band (overlaps the middle seam slightly like real packaging) */}
          <div
            className={`absolute inset-y-0 right-0 w-[50%] overflow-hidden bg-[#FBFBF9] ${transitionClass}`}
            style={{
              transform: biteRevealed
                ? 'translate3d(72%, 10%, 0) rotate(9deg)'
                : bandOpen
                  ? 'translate3d(44%, 3%, 0) rotate(4deg)'
                  : 'translate3d(0, 0, 0)',
              opacity: biteRevealed ? 0 : foilOpen ? 0.35 : 1,
              boxShadow:
                '-3px 0 8px rgba(15, 23, 42, 0.14), 0 10px 22px -8px rgba(15, 23, 42, 0.36), inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(15,23,42,0.08)',
            }}
          >
            <img
              src={experience.wrapperPaperLabelSrc}
              alt=""
              aria-hidden="true"
              className="w-[200%] max-w-none h-full object-contain object-right -translate-x-1/2 px-3 py-2"
            />
          </div>

          {/* Crisp Visual Overlapping Middle Seam Line (visible when sealed) */}
          <div
            aria-hidden="true"
            className={`absolute top-0 bottom-0 left-[50.2%] w-[2px] ${transitionClass}`}
            style={{
              background:
                'linear-gradient(180deg, rgba(15,23,42,0.08) 0%, rgba(15,23,42,0.22) 50%, rgba(15,23,42,0.08) 100%)',
              opacity: bandOpen ? 0 : 1,
            }}
          />
        </div>
      </div>
    </div>
  );
}

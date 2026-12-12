import type { LittleMomentCombination } from '../utils/littleMoments';
import { PRODUCT_FAMILY_ASSETS } from '../utils/productFamilyShowcase';

interface LittleMomentArtworkProps {
  combination: LittleMomentCombination;
  isRevealed: boolean;
  isSelected: boolean;
  reducedMotion: boolean;
}

/**
 * Four individually art-directed photographic product stages for
 * THE HappiMe COLLECTION OF LITTLE MOMENTS.
 *
 * - Reuses verified authentic transparent WebP packaging cutouts (zero new WebGL contexts).
 * - Preserves authentic physical packaging proportions and labels (no recolouring).
 * - Zero stone platforms, plants, leaves, flowers, or neon effects.
 * - Purely GPU-composited CSS transforms & opacity, paused outside viewport / reduced-motion safe.
 */
export function LittleMomentArtwork({
  combination,
  isRevealed,
  isSelected,
  reducedMotion,
}: LittleMomentArtworkProps) {
  const calm = PRODUCT_FAMILY_ASSETS.bergamot;
  const period = PRODUCT_FAMILY_ASSETS.fig;

  const stateClass = reducedMotion
    ? 'lm-art-static'
    : isRevealed
      ? 'lm-art-revealed'
      : 'lm-art-waiting';

  const selectedClass = isSelected ? 'lm-art-selected' : '';

  // 01 — A MOMENT FOR ME. (10 Calm + 10 Period = 20 Bites)
  // Serene soft Deep Teal atmosphere, generous negative space, balanced pouch & silver-foil duo.
  if (combination.visualWorld === 'soft-teal') {
    return (
      <div
        data-testid={`little-moment-artwork-${combination.id}`}
        className={`lm-art-stage relative w-full aspect-[16/10] sm:aspect-[16/9.6] overflow-hidden rounded-[22px] select-none ${stateClass} ${selectedClass}`}
        style={{
          background:
            'linear-gradient(135deg, #F0F8F9 0%, #D9EFF2 56%, #E8F4F5 100%)',
        }}
      >
        {/* Soft studio directional light */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(60% 72% at 32% 34%, rgba(255, 255, 255, 0.72) 0%, transparent 66%), radial-gradient(48% 58% at 76% 62%, rgba(247, 181, 173, 0.22) 0%, transparent 70%)',
          }}
        />

        {/* Soft natural floor shadow */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 bottom-[8%] -translate-x-1/2 w-[72%] h-[10%] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(closest-side, rgba(7, 61, 73, 0.16) 0%, rgba(7, 61, 73, 0.05) 56%, transparent 100%)',
          }}
        />

        {/* Calm pouch — gentle approach from left */}
        <div
          className="lm-piece lm-from-left absolute left-[16%] bottom-[16%] w-[26.5%] z-[2]"
          style={{ ['--lm-rot' as string]: '-5deg' }}
        >
          <img
            src={calm.pouch}
            alt="Happy Calm Bites resealable pouch"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_14px_18px_rgba(7,61,73,0.18)]"
          />
        </div>

        {/* Period pouch — gentle approach from right */}
        <div
          className="lm-piece lm-from-right absolute right-[16%] bottom-[16%] w-[26.5%] z-[2]"
          style={{ ['--lm-rot' as string]: '5deg' }}
        >
          <img
            src={period.pouch}
            alt="Happy Period Bites resealable pouch"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_14px_18px_rgba(99,46,54,0.16)]"
          />
        </div>

        {/* Calm Bite foil wrapper (Calm Bite branded band) */}
        <div
          className="lm-piece lm-stagger-1 absolute left-[29%] bottom-[10%] w-[21%] z-[4]"
          style={{ ['--lm-rot' as string]: '-8deg' }}
        >
          <img
            src={calm.biteAlt}
            alt="Happy Calm Bites silver foil wrapper displaying Calm Bite"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_10px_14px_rgba(7,61,73,0.22)]"
          />
        </div>

        {/* Period Bite foil wrapper (Love Your Period Days band) */}
        <div
          className="lm-piece lm-stagger-2 absolute right-[28%] bottom-[10%] w-[21%] z-[4]"
          style={{ ['--lm-rot' as string]: '7deg' }}
        >
          <img
            src={period.biteAlt}
            alt="Happy Period Bites silver foil wrapper displaying Love Your Period Days"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_10px_14px_rgba(99,46,54,0.2)]"
          />
        </div>

        {/* Single dark chocolate square bridging foreground */}
        <div
          className="lm-piece lm-stagger-3 absolute left-[45%] bottom-[7%] w-[11.5%] z-[5]"
          style={{ ['--lm-rot' as string]: '10deg' }}
        >
          <img
            src={calm.chocolateFrontRight}
            alt="Dark chocolate square piece"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_8px_10px_rgba(7,61,73,0.24)]"
          />
        </div>
      </div>
    );
  }

  // 02 — IN THE MIDDLE OF IT ALL. (15 Calm + 15 Period = 30 Bites)
  // Warm Peach Pink editorial stage with expressive asymmetric rhythm & controlled chocolate accents.
  if (combination.visualWorld === 'soft-peach') {
    return (
      <div
        data-testid={`little-moment-artwork-${combination.id}`}
        className={`lm-art-stage relative w-full aspect-[16/10] sm:aspect-[16/9.6] overflow-hidden rounded-[22px] select-none ${stateClass} ${selectedClass}`}
        style={{
          background:
            'linear-gradient(138deg, #FFF5F2 0%, #FCE0DA 54%, #F7C7BE 100%)',
        }}
      >
        {/* Warm studio light + restrained Deep Teal reflection behind Calm side */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(54% 66% at 28% 42%, rgba(11, 100, 119, 0.14) 0%, transparent 68%), radial-gradient(58% 68% at 72% 32%, rgba(255, 250, 248, 0.72) 0%, transparent 66%)',
          }}
        />

        {/* Soft natural ambient shadow */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 bottom-[7%] -translate-x-1/2 w-[78%] h-[10%] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(closest-side, rgba(72, 33, 40, 0.18) 0%, rgba(72, 33, 40, 0.05) 56%, transparent 100%)',
          }}
        />

        {/* Calm Jar anchoring left asymmetric plane */}
        <div
          className="lm-piece lm-from-left absolute left-[14%] bottom-[15%] w-[29.5%] z-[2]"
          style={{ ['--lm-rot' as string]: '-4.5deg' }}
        >
          <img
            src={calm.jarFallback}
            alt="Happy Calm Bites transparent jar with foil-wrapped bites"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_16px_20px_rgba(72,33,40,0.18)]"
          />
        </div>

        {/* Period Jar companion tilted with expressive poise */}
        <div
          className="lm-piece lm-from-right absolute right-[15%] bottom-[17%] w-[29.5%] z-[3]"
          style={{ ['--lm-rot' as string]: '4.5deg' }}
        >
          <img
            src={period.jarFallback}
            alt="Happy Period Bites transparent jar with foil-wrapped bites"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_16px_20px_rgba(72,33,40,0.2)]"
          />
        </div>

        {/* Calm foil front & Period foil alt in flowing foreground diagonal */}
        <div
          className="lm-piece lm-stagger-1 absolute left-[35%] bottom-[12%] w-[16%] z-[4]"
          style={{ ['--lm-rot' as string]: '-11deg' }}
        >
          <img
            src={calm.biteFront}
            alt="Happy Calm Bites silver foil pack front logo"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_10px_14px_rgba(72,33,40,0.2)]"
          />
        </div>

        <div
          className="lm-piece lm-stagger-2 absolute right-[31%] bottom-[8.5%] w-[21%] z-[5]"
          style={{ ['--lm-rot' as string]: '8deg' }}
        >
          <img
            src={period.biteAlt}
            alt="Happy Period Bites silver foil wrapper displaying Love Your Period Days"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_12px_16px_rgba(72,33,40,0.22)]"
          />
        </div>

        {/* Two restrained floating dark chocolate details */}
        <div
          className="lm-piece lm-stagger-2 absolute left-[8%] top-[22%] w-[10.5%] z-[2]"
          style={{ ['--lm-rot' as string]: '-14deg' }}
        >
          <img
            src={calm.chocolateHeroLeft}
            alt="Floating dark chocolate piece"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_8px_12px_rgba(72,33,40,0.18)]"
          />
        </div>

        <div
          className="lm-piece lm-stagger-3 absolute right-[8.5%] bottom-[22%] w-[11%] z-[4]"
          style={{ ['--lm-rot' as string]: '14deg' }}
        >
          <img
            src={period.chocolateRearUpper}
            alt="Floating dark chocolate square"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_8px_12px_rgba(72,33,40,0.2)]"
          />
        </div>
      </div>
    );
  }

  // 03 — A MONTH OF ME. (28 Calm + 28 Period = 56 Bites — Largest Collection)
  // Rich Deep Teal editorial studio with expansive full-collection product depth.
  if (combination.visualWorld === 'rich-teal') {
    return (
      <div
        data-testid={`little-moment-artwork-${combination.id}`}
        className={`lm-art-stage relative w-full aspect-[16/10] sm:aspect-[16/9.6] overflow-hidden rounded-[22px] select-none ${stateClass} ${selectedClass}`}
        style={{
          background:
            'linear-gradient(142deg, #0E7085 0%, #094E5D 50%, #052D36 100%)',
        }}
      >
        {/* Luminous studio key light & subtle peach reflection */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(58% 66% at 50% 38%, rgba(101, 196, 207, 0.28) 0%, transparent 68%), radial-gradient(42% 52% at 82% 54%, rgba(247, 181, 173, 0.2) 0%, transparent 68%)',
          }}
        />

        {/* Grounded collection shadow */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 bottom-[6%] -translate-x-1/2 w-[84%] h-[11%] rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(closest-side, rgba(2, 18, 23, 0.52) 0%, rgba(2, 18, 23, 0.16) 58%, transparent 100%)',
          }}
        />

        {/* Rear Calm Pouch */}
        <div
          className="lm-piece lm-from-left absolute left-[7%] bottom-[22%] w-[21.5%] z-[1] opacity-95"
          style={{ ['--lm-rot' as string]: '-7deg' }}
        >
          <img
            src={calm.pouch}
            alt="Happy Calm Bites resealable pouch"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_14px_20px_rgba(2,18,23,0.42)]"
          />
        </div>

        {/* Rear Period Pouch */}
        <div
          className="lm-piece lm-from-right absolute right-[7%] bottom-[22%] w-[21.5%] z-[1] opacity-95"
          style={{ ['--lm-rot' as string]: '7deg' }}
        >
          <img
            src={period.pouch}
            alt="Happy Period Bites resealable pouch"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_14px_20px_rgba(2,18,23,0.42)]"
          />
        </div>

        {/* Hero Calm Jar */}
        <div
          className="lm-piece lm-from-left absolute left-[21.5%] bottom-[15%] w-[29%] z-[3]"
          style={{ ['--lm-rot' as string]: '-3deg' }}
        >
          <img
            src={calm.jarFallback}
            alt="Happy Calm Bites transparent jar"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_20px_24px_rgba(2,18,23,0.5)]"
          />
        </div>

        {/* Hero Period Jar */}
        <div
          className="lm-piece lm-from-right absolute right-[21.5%] bottom-[15%] w-[29%] z-[3]"
          style={{ ['--lm-rot' as string]: '3deg' }}
        >
          <img
            src={period.jarFallback}
            alt="Happy Period Bites transparent jar"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_20px_24px_rgba(2,18,23,0.5)]"
          />
        </div>

        {/* Abundant foreground spread of Calm & Period foil bites */}
        <div
          className="lm-piece lm-stagger-1 absolute left-[13%] bottom-[8.5%] w-[16%] z-[4]"
          style={{ ['--lm-rot' as string]: '-9deg' }}
        >
          <img
            src={calm.biteFront}
            alt="Happy Calm Bites silver foil front logo"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_10px_14px_rgba(2,18,23,0.44)]"
          />
        </div>

        <div
          className="lm-piece lm-stagger-2 absolute left-[30%] bottom-[6.5%] w-[19.5%] z-[5]"
          style={{ ['--lm-rot' as string]: '-5deg' }}
        >
          <img
            src={calm.biteAlt}
            alt="Happy Calm Bites silver foil wrapper displaying Calm Bite"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_12px_16px_rgba(2,18,23,0.46)]"
          />
        </div>

        <div
          className="lm-piece lm-stagger-2 absolute right-[30%] bottom-[6.5%] w-[19.5%] z-[5]"
          style={{ ['--lm-rot' as string]: '5deg' }}
        >
          <img
            src={period.biteAlt}
            alt="Happy Period Bites silver foil wrapper displaying Love Your Period Days"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_12px_16px_rgba(2,18,23,0.46)]"
          />
        </div>

        <div
          className="lm-piece lm-stagger-3 absolute right-[13%] bottom-[8.5%] w-[16%] z-[4]"
          style={{ ['--lm-rot' as string]: '9deg' }}
        >
          <img
            src={period.biteFront}
            alt="Happy Period Bites silver foil front logo"
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain drop-shadow-[0_10px_14px_rgba(2,18,23,0.44)]"
          />
        </div>
      </div>
    );
  }

  // 04 — ALL OF ME. (28 Calm + 10 Period = 38 Bites — Signature Dual-World Centrepiece)
  // Dual Deep Teal (#0B6477) + Peach Pink (#F7B5AD) worlds converging smoothly, giving Calm
  // proportionally stronger visual presence (reflecting 28:10) without distorting product proportions.
  return (
    <div
      data-testid={`little-moment-artwork-${combination.id}`}
      className={`lm-art-stage lm-art-signature relative w-full aspect-[16/10] sm:aspect-[16/9.6] overflow-hidden rounded-[22px] select-none ${stateClass} ${selectedClass}`}
      style={{
        backgroundColor: '#073D49',
      }}
    >
      {/* Signature Phase 06: Deep Teal (left ~73%) & Peach Pink (right ~27%) environments converging */}
      <div
        aria-hidden="true"
        className="lm-dual-teal absolute inset-y-0 left-0 w-[76%] pointer-events-none"
        style={{
          background:
            'linear-gradient(125deg, #073D49 0%, #0B6477 62%, #137B8F 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="lm-dual-peach absolute inset-y-0 right-0 w-[39%] pointer-events-none"
        style={{
          background:
            'linear-gradient(135deg, rgba(247, 181, 173, 0.94) 0%, #F7B5AD 45%, #FAD5CF 100%)',
          clipPath: 'polygon(22% 0%, 100% 0%, 100% 100%, 0% 100%)',
        }}
      />

      {/* Luminous studio bridge along the teal/peach horizon */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(50% 68% at 38% 40%, rgba(101, 196, 207, 0.28) 0%, transparent 66%), radial-gradient(40% 60% at 84% 46%, rgba(255, 245, 242, 0.45) 0%, transparent 68%)',
        }}
      />

      {/* Grounded dual-world ambient shadow */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 bottom-[6.5%] -translate-x-1/2 w-[84%] h-[11%] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(closest-side, rgba(5, 32, 40, 0.44) 0%, rgba(72, 33, 40, 0.14) 60%, transparent 100%)',
        }}
      />

      {/* CALM WORLD (28 bites — proportionally stronger ensemble: Pouch + Jar + 3 Foil Bites) */}
      <div
        className="lm-piece lm-from-left absolute left-[7%] bottom-[20%] w-[21.5%] z-[2]"
        style={{ ['--lm-rot' as string]: '-7deg' }}
      >
        <img
          src={calm.pouch}
          alt="Happy Calm Bites resealable pouch"
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-contain drop-shadow-[0_16px_20px_rgba(3,24,30,0.45)]"
        />
      </div>

      <div
        className="lm-piece lm-from-left absolute left-[24%] bottom-[15%] w-[30.5%] z-[3]"
        style={{ ['--lm-rot' as string]: '-3.5deg' }}
      >
        <img
          src={calm.jarFallback}
          alt="Happy Calm Bites transparent jar representing the 28 Calm Bites portion"
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-contain drop-shadow-[0_20px_26px_rgba(3,24,30,0.52)]"
        />
      </div>

      <div
        className="lm-piece lm-stagger-1 absolute left-[11.5%] bottom-[8.5%] w-[16%] z-[4]"
        style={{ ['--lm-rot' as string]: '-10deg' }}
      >
        <img
          src={calm.biteFront}
          alt="Happy Calm Bites silver foil pack front logo"
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-contain drop-shadow-[0_10px_14px_rgba(3,24,30,0.44)]"
        />
      </div>

      <div
        className="lm-piece lm-stagger-2 absolute left-[28.5%] bottom-[6.5%] w-[20%] z-[5]"
        style={{ ['--lm-rot' as string]: '-4deg' }}
      >
        <img
          src={calm.biteAlt}
          alt="Happy Calm Bites silver foil wrapper displaying Calm Bite"
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-contain drop-shadow-[0_12px_16px_rgba(3,24,30,0.46)]"
        />
      </div>

      <div
        className="lm-piece lm-stagger-2 absolute left-[46%] bottom-[16%] w-[14.5%] z-[4]"
        style={{ ['--lm-rot' as string]: '6deg' }}
      >
        <img
          src={calm.biteFront}
          alt="Additional Happy Calm Bites foil pack"
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-contain drop-shadow-[0_10px_14px_rgba(3,24,30,0.4)]"
        />
      </div>

      {/* PERIOD WORLD (10 bites — complementary Peach Pink presence: Pouch + Foil Bite, true proportions) */}
      <div
        className="lm-piece lm-from-right absolute right-[7.5%] bottom-[19%] w-[23.5%] z-[3]"
        style={{ ['--lm-rot' as string]: '5.5deg' }}
      >
        <img
          src={period.pouch}
          alt="Happy Period Bites resealable pouch representing the 10 Period Bites portion"
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-contain drop-shadow-[0_16px_20px_rgba(72,33,40,0.3)]"
        />
      </div>

      <div
        className="lm-piece lm-stagger-2 absolute right-[11.5%] bottom-[7.5%] w-[20%] z-[5]"
        style={{ ['--lm-rot' as string]: '7deg' }}
      >
        <img
          src={period.biteAlt}
          alt="Happy Period Bites silver foil wrapper displaying Love Your Period Days"
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-contain drop-shadow-[0_12px_16px_rgba(72,33,40,0.28)]"
        />
      </div>

      {/* Bridging dark chocolate square where Calm and Period worlds unite */}
      <div
        className="lm-piece lm-stagger-3 absolute left-[55.5%] bottom-[8.5%] w-[11.2%] z-[6]"
        style={{ ['--lm-rot' as string]: '-8deg' }}
      >
        <img
          src={calm.chocolateFrontRight}
          alt="Dark chocolate piece uniting Calm and Period bites"
          loading="lazy"
          decoding="async"
          className="w-full h-auto object-contain drop-shadow-[0_10px_14px_rgba(5,32,40,0.4)]"
        />
      </div>
    </div>
  );
}

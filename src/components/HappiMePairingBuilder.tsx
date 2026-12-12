import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { FLAVOURS, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { BRAND_NAME } from '../utils/brandName';
import { BrandText } from './BrandText';
import { HAPPIME_NEUTRALS } from '../theme/happimeTheme';
import {
  formatUnitPrice,
  HAPPIME_PRICING_CONFIG,
} from '../utils/pricing';
import {
  MAX_PAIRING_QTY,
  MIN_PAIRING_QTY,
  buildPairingPreviewSlots,
  computePairingSelectionState,
  getEnrichedPairingPresets,
} from '../utils/pairingBuilder';
import { BottleFallbackSvg } from './BottleFallbackSvg';

const EASE_OUT_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

interface HappiMePairingBuilderProps {
  snapshots: Record<FlavourId, string> | null;
  reducedMotion?: boolean;
  onAddDuo: (calmQty: number, periodQty: number) => void;
  onSelectionChange?: (selection: { calmQty: number; periodQty: number }) => void;
  onInViewChange?: (inView: boolean) => void;
}

export function HappiMePairingBuilder({
  snapshots,
  reducedMotion = false,
  onAddDuo,
  onSelectionChange,
  onInViewChange,
}: HappiMePairingBuilderProps) {
  const { language, locale } = useHappiMeLocale();
  const isHindi = language === 'hi';

  const [calmQty, setCalmQty] = useState(1);
  const [periodQty, setPeriodQty] = useState(1);
  const [calmTick, setCalmTick] = useState(0);
  const [periodTick, setPeriodTick] = useState(0);
  const [totalTick, setTotalTick] = useState(0);
  const [addedSuccess, setAddedSuccess] = useState(false);
  const [entered, setEntered] = useState(reducedMotion);

  const sectionRef = useRef<HTMLDivElement>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const presets = useMemo(() => getEnrichedPairingPresets(), []);
  const state = useMemo(
    () => computePairingSelectionState(calmQty, periodQty),
    [calmQty, periodQty],
  );
  const previewSlots = useMemo(
    () => buildPairingPreviewSlots(calmQty, periodQty),
    [calmQty, periodQty],
  );

  useEffect(() => {
    if (reducedMotion) {
      setEntered(true);
      return;
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    onSelectionChange?.({ calmQty, periodQty });
  }, [calmQty, periodQty, onSelectionChange]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !onInViewChange || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          onInViewChange(entry.isIntersecting);
        }
      },
      { threshold: 0.22, rootMargin: '-12% 0px -18% 0px' },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      onInViewChange(false);
    };
  }, [onInViewChange]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const updateCalm = (next: number) => {
    const clamped = Math.max(MIN_PAIRING_QTY, Math.min(MAX_PAIRING_QTY, next));
    if (clamped === calmQty) return;
    setCalmQty(clamped);
    setCalmTick((t) => t + 1);
    setTotalTick((t) => t + 1);
    setAddedSuccess(false);
  };

  const updatePeriod = (next: number) => {
    const clamped = Math.max(MIN_PAIRING_QTY, Math.min(MAX_PAIRING_QTY, next));
    if (clamped === periodQty) return;
    setPeriodQty(clamped);
    setPeriodTick((t) => t + 1);
    setTotalTick((t) => t + 1);
    setAddedSuccess(false);
  };

  const applyPreset = (nextCalm: number, nextPeriod: number) => {
    if (nextCalm !== calmQty) {
      setCalmQty(nextCalm);
      setCalmTick((t) => t + 1);
    }
    if (nextPeriod !== periodQty) {
      setPeriodQty(nextPeriod);
      setPeriodTick((t) => t + 1);
    }
    if (nextCalm !== calmQty || nextPeriod !== periodQty) {
      setTotalTick((t) => t + 1);
    }
    setAddedSuccess(false);
  };

  const handleAddSelection = () => {
    if (state.isEmpty) return;
    onAddDuo(state.calmQty, state.periodQty);
    setAddedSuccess(true);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setAddedSuccess(false);
    }, 2400);
  };

  const calmImage = snapshots?.bergamot || FLAVOURS.bergamot.stillLifeImage;
  const periodImage = snapshots?.fig || FLAVOURS.fig.stillLifeImage;

  const enterStyle = (delayMs: number) =>
    reducedMotion
      ? undefined
      : {
          opacity: entered ? 1 : 0,
          transform: entered
            ? 'translate3d(0, 0, 0)'
            : 'translate3d(0, 14px, 0)',
          transition: `opacity 520ms ${EASE_OUT_EXPO} ${delayMs}ms, transform 580ms ${EASE_OUT_EXPO} ${delayMs}ms`,
        };

  return (
    <div
      id="pairing-builder"
      ref={sectionRef}
      data-testid="collection-pairing-module"
      className="pairing-builder-shell scroll-mt-[76px] relative bg-[#073D49] text-[#FFFFFF] border border-[#125563]"
    >
      {/* Dual-Colour Top Architectural Boundary Hairline (Deep Teal + Peach Pink) */}
      <div
        aria-hidden="true"
        className="h-[5px] w-full grid grid-cols-2 overflow-hidden"
      >
        <div
          className="origin-left"
          style={{
            backgroundColor: HAPPIME_NEUTRALS.calmTeal,
            transform: entered ? 'scaleX(1)' : 'scaleX(0)',
            transition: reducedMotion
              ? 'none'
              : `transform 580ms ${EASE_OUT_EXPO}`,
          }}
        />
        <div
          className="origin-right"
          style={{
            backgroundColor: HAPPIME_NEUTRALS.periodPeach,
            transform: entered ? 'scaleX(1)' : 'scaleX(0)',
            transition: reducedMotion
              ? 'none'
              : `transform 580ms ${EASE_OUT_EXPO} 60ms`,
          }}
        />
      </div>

      {/* Container-Query Responsive Master Grid (3-col >= 1140px | 2-col 760..1139px | 1-col < 760px) */}
      <div className="pairing-builder-grid">
        {/* ==============================================================
            ZONE A + ZONE B — BRAND INTRODUCTION & RECOMMENDED COMBINATIONS
           ============================================================== */}
        <div className="pairing-zone-intro min-w-0 flex flex-col justify-between gap-6">
          {/* ZONE A: Brand Introduction */}
          <div className="space-y-3" style={enterStyle(40)}>
            <p className="text-[11px] font-extrabold tracking-[0.18em] uppercase text-[#65C4CF]">
              <BrandText
                text={isHindi ? `द ${BRAND_NAME} पेयरिंग` : `THE ${BRAND_NAME} PAIRING`}
              />
            </p>
            <h3
              data-testid="pairing-headline"
              className="font-display font-extrabold text-[clamp(1.9rem,6.4vw,3.1rem)] leading-[0.99] tracking-[-0.035em] text-[#FFFFFF] [text-wrap:balance]"
            >
              {isHindi ? 'अपनी खुशी खुद चुनें।' : 'Build Your Happiness.'}
            </h3>
            <p className="font-display text-[16px] sm:text-[17.5px] font-bold leading-[1.32] text-[#E5F3F5]">
              {isHindi
                ? 'दो चॉकलेट अनुभव। आपका सही संयोजन।'
                : 'Two chocolate experiences. Your perfect combination.'}
            </p>
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.6] text-[#C8E4E8] max-w-[44ch]">
              {isHindi
                ? 'अपनी पसंदीदा HappiMe Bites चुनें, अपना कॉम्बिनेशन बनाएं और घर लाएं थोड़ी और खुशी।'
                : 'Choose your favourite HappiMe Bites, create your own combination and bring home a little more happiness.'}
            </p>
          </div>

          {/* ZONE B: Recommended Combinations */}
          <div className="space-y-3" style={enterStyle(110)}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold tracking-[0.15em] uppercase text-[#A4E5EC]">
                {isHindi ? 'सुझाए गए कॉम्बिनेशन' : 'Recommended Combinations'}
              </p>
              {state.isCustomCombination && (
                <span
                  data-testid="pairing-custom-indicator"
                  className="text-[11px] font-extrabold tracking-[0.12em] uppercase text-[#F7B5AD]"
                >
                  {isHindi ? 'कस्टम कॉम्बिनेशन' : 'Custom Combination'}
                </span>
              )}
            </div>

            <div
              role="group"
              aria-label="Recommended HappiMe combinations"
              className="pairing-presets-grid"
            >
              {presets.map((preset) => {
                const isSelected = state.activePresetId === preset.id;
                const presetLabel = locale.collection.presetLabels[preset.id];

                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    data-testid={`pairing-preset-${preset.id}`}
                    onClick={() =>
                      applyPreset(preset.bergamotQty, preset.figQty)
                    }
                    className={`min-w-0 w-full text-left p-3.5 sm:p-4 border transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.985] cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-[#FFFFFF] text-[#073D49] border-[#FFFFFF]'
                        : 'bg-[#094957] text-[#FFFFFF] border-[#166070] hover:border-[#65C4CF]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <span className="font-display font-extrabold text-[15px] sm:text-[15.5px] leading-[1.2] break-words">
                        {presetLabel.desktop}
                      </span>
                      <span
                        className={`font-display font-extrabold text-[14.5px] sm:text-[15px] tabular-nums shrink-0 ${
                          isSelected ? 'text-[#0B6477]' : 'text-[#FFFFFF]'
                        }`}
                      >
                        {preset.totalDisplay}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {/* Visual Deep Teal + Peach Pink Dot Indicators representing exact quantities */}
                      <span
                        className="inline-flex items-center gap-1.5"
                        aria-hidden="true"
                      >
                        {Array.from({ length: preset.bergamotQty }).map(
                          (_, i) => (
                            <span
                              key={`c-${i}`}
                              className="w-2.5 h-2.5 rounded-full"
                              style={{
                                backgroundColor: isSelected
                                  ? '#0B6477'
                                  : '#65C4CF',
                              }}
                            />
                          ),
                        )}
                        {Array.from({ length: preset.figQty }).map((_, i) => (
                          <span
                            key={`p-${i}`}
                            className="w-2.5 h-2.5 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? '#632E36'
                                : '#F7B5AD',
                            }}
                          />
                        ))}
                      </span>

                      <span
                        className={`text-[11.5px] font-bold leading-tight tabular-nums ${
                          isSelected ? 'text-[#475569]' : 'text-[#A4E5EC]'
                        }`}
                      >
                        {preset.bergamotQty} Calm · {preset.figQty} Period
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ==============================================================
            ZONE C — CUSTOM BUNDLE BUILDER (Two Structured Product Modules)
           ============================================================== */}
        <div
          className="pairing-zone-products min-w-0 flex flex-col justify-center gap-4"
          style={enterStyle(180)}
        >
          {/* PRODUCT 01 — HAPPY CALM BITES */}
          <article
            data-testid="pairing-row-bergamot"
            className="pairing-product-row min-w-0 bg-[#094957] border border-[#166070] p-4 sm:p-5"
          >
            <div className="pairing-row-identity min-w-0 flex items-center gap-4">
              {/* Authentic Calm Jar in Deep Teal Studio Frame */}
              <div
                className="w-[68px] h-[84px] sm:w-[76px] sm:h-[92px] shrink-0 flex items-center justify-center p-2 relative overflow-hidden"
                style={{
                  background:
                    'linear-gradient(160deg, #16899B 0%, #0B6477 65%, #074C5B 100%)',
                }}
              >
                {calmImage ? (
                  <img
                    src={calmImage}
                    alt="Happy Calm Bites jar"
                    className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(5,45,54,0.45)]"
                  />
                ) : (
                  <BottleFallbackSvg flavourId="bergamot" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[10.5px] font-extrabold tracking-[0.14em] uppercase text-[#65C4CF]">
                  01 · {isHindi ? 'काम वर्ल्ड' : 'Calm World'}
                </p>
                <h4
                  data-testid="pairing-product-name-bergamot"
                  className="font-display font-extrabold text-[18px] sm:text-[20px] leading-[1.15] text-[#FFFFFF] break-words"
                >
                  {FLAVOURS.bergamot.name}
                </h4>
                <p className="text-[13.5px] font-semibold text-[#C8E4E8] tabular-nums">
                  {formatUnitPrice('bergamot')} {locale.collection.perPackSuffix}
                </p>
              </div>
            </div>

            {/* Dedicated Non-Overlapping Controls & Subtotal Strip */}
            <div className="pairing-row-controls min-w-0 flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-[#166070]">
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold tracking-[0.12em] uppercase text-[#A4E5EC]">
                  {isHindi ? 'उप-योग' : 'Subtotal'}
                </p>
                <p
                  data-testid="pairing-subtotal-bergamot"
                  className="font-display font-extrabold text-[17px] sm:text-[18px] tabular-nums text-[#FFFFFF]"
                >
                  {state.calmQty > 0 ? state.calmSubtotalDisplay : '₹0'}
                </p>
              </div>

              <div className="inline-flex items-center bg-[#073D49] border border-[#1E7586] shrink-0">
                <button
                  type="button"
                  disabled={state.calmQty <= MIN_PAIRING_QTY}
                  onClick={() => updateCalm(state.calmQty - 1)}
                  aria-label="Decrease Happy Calm Bites quantity in bundle"
                  data-testid="duo-bergamot-minus"
                  className="w-11 h-11 inline-flex items-center justify-center text-[#FFFFFF] hover:bg-[#0B6477] active:scale-95 transition-[background-color,transform] duration-150 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <span
                  key={`calm-${calmTick}`}
                  data-testid="duo-bergamot-qty"
                  aria-live="polite"
                  className="w-11 text-center font-display text-[16px] font-extrabold tabular-nums text-[#FFFFFF] pairing-qty-tick"
                >
                  {state.calmQty}
                </span>
                <button
                  type="button"
                  disabled={state.calmQty >= MAX_PAIRING_QTY}
                  onClick={() => updateCalm(state.calmQty + 1)}
                  aria-label="Increase Happy Calm Bites quantity in bundle"
                  data-testid="duo-bergamot-plus"
                  className="w-11 h-11 inline-flex items-center justify-center text-[#FFFFFF] hover:bg-[#0B6477] active:scale-95 transition-[background-color,transform] duration-150 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>

          {/* PRODUCT 02 — HAPPY PERIOD BITES */}
          <article
            data-testid="pairing-row-fig"
            className="pairing-product-row min-w-0 bg-[#094957] border border-[#166070] p-4 sm:p-5"
          >
            <div className="pairing-row-identity min-w-0 flex items-center gap-4">
              {/* Authentic Period Jar in Peach Pink Studio Frame */}
              <div
                className="w-[68px] h-[84px] sm:w-[76px] sm:h-[92px] shrink-0 flex items-center justify-center p-2 relative overflow-hidden"
                style={{
                  background:
                    'linear-gradient(160deg, #FAD5CF 0%, #F7B5AD 65%, #EC9D94 100%)',
                }}
              >
                {periodImage ? (
                  <img
                    src={periodImage}
                    alt="Happy Period Bites jar"
                    className="w-full h-full object-contain drop-shadow-[0_8px_14px_rgba(72,33,40,0.34)]"
                  />
                ) : (
                  <BottleFallbackSvg flavourId="fig" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[10.5px] font-extrabold tracking-[0.14em] uppercase text-[#F7B5AD]">
                  02 · {isHindi ? 'पीरियड वर्ल्ड' : 'Period World'}
                </p>
                <h4
                  data-testid="pairing-product-name-fig"
                  className="font-display font-extrabold text-[18px] sm:text-[20px] leading-[1.15] text-[#FFFFFF] break-words"
                >
                  {FLAVOURS.fig.name}
                </h4>
                <p className="text-[13.5px] font-semibold text-[#C8E4E8] tabular-nums">
                  {formatUnitPrice('fig')} {locale.collection.perPackSuffix}
                </p>
              </div>
            </div>

            {/* Dedicated Non-Overlapping Controls & Subtotal Strip */}
            <div className="pairing-row-controls min-w-0 flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-[#166070]">
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold tracking-[0.12em] uppercase text-[#FAD5CF]">
                  {isHindi ? 'उप-योग' : 'Subtotal'}
                </p>
                <p
                  data-testid="pairing-subtotal-fig"
                  className="font-display font-extrabold text-[17px] sm:text-[18px] tabular-nums text-[#FFFFFF]"
                >
                  {state.periodQty > 0 ? state.periodSubtotalDisplay : '₹0'}
                </p>
              </div>

              <div className="inline-flex items-center bg-[#073D49] border border-[#1E7586] shrink-0">
                <button
                  type="button"
                  disabled={state.periodQty <= MIN_PAIRING_QTY}
                  onClick={() => updatePeriod(state.periodQty - 1)}
                  aria-label="Decrease Happy Period Bites quantity in bundle"
                  data-testid="duo-fig-minus"
                  className="w-11 h-11 inline-flex items-center justify-center text-[#FFFFFF] hover:bg-[#632E36] active:scale-95 transition-[background-color,transform] duration-150 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <span
                  key={`period-${periodTick}`}
                  data-testid="duo-fig-qty"
                  aria-live="polite"
                  className="w-11 text-center font-display text-[16px] font-extrabold tabular-nums text-[#FFFFFF] pairing-qty-tick"
                >
                  {state.periodQty}
                </span>
                <button
                  type="button"
                  disabled={state.periodQty >= MAX_PAIRING_QTY}
                  onClick={() => updatePeriod(state.periodQty + 1)}
                  aria-label="Increase Happy Period Bites quantity in bundle"
                  data-testid="duo-fig-plus"
                  className="w-11 h-11 inline-flex items-center justify-center text-[#FFFFFF] hover:bg-[#632E36] active:scale-95 transition-[background-color,transform] duration-150 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </article>
        </div>

        {/* ==============================================================
            ZONE D — LIVE PURCHASE SUMMARY (Clean White Surface Contrast)
           ============================================================== */}
        <aside
          aria-label="Your HappiMe combination summary"
          data-testid="pairing-summary-card"
          className="pairing-zone-summary min-w-0 bg-[#FFFFFF] text-[#073D49] p-5 sm:p-6 flex flex-col justify-between gap-5"
          style={enterStyle(250)}
        >
          <div className="space-y-5">
            {/* Summary Masthead */}
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3.5 border-b border-[#E2E8F0]">
              <p className="text-[11px] font-extrabold tracking-[0.15em] uppercase text-[#0B6477]">
                <BrandText
                  text={
                    isHindi
                      ? `आपका ${BRAND_NAME} कॉम्बिनेशन`
                      : `YOUR ${BRAND_NAME} COMBINATION`
                  }
                />
              </p>
              <span
                data-testid="pairing-pack-count"
                className="text-xs font-extrabold tracking-[0.06em] uppercase text-[#475569] tabular-nums"
              >
                {state.totalPacks}{' '}
                {state.totalPacks === 1
                  ? locale.collection.packSingular
                  : locale.collection.packPlural}
              </span>
            </div>

            {/* Live Animated Authentic Jar Lineup Preview */}
            <div
              data-testid="pairing-live-preview"
              className="min-h-[88px] px-3 py-3 bg-[#F7FAFA] border border-[#E2E8F0] flex items-center justify-center"
            >
              {previewSlots.length === 0 ? (
                <p className="text-xs font-semibold text-[#64748B] text-center">
                  {isHindi
                    ? 'अपना कॉम्बिनेशन बनाने के लिए कम से कम 1 पैक चुनें।'
                    : 'Select at least 1 pack to preview your combination.'}
                </p>
              ) : (
                <div className="flex flex-wrap items-end justify-center gap-2">
                  {previewSlots.map((slot) => {
                    const isCalmSlot = slot.flavourId === 'bergamot';
                    return (
                      <div
                        key={slot.id}
                        className="relative w-11 h-14 sm:w-12 sm:h-16 flex items-center justify-center p-1 pairing-jar-pop"
                        style={{
                          backgroundColor: isCalmSlot
                            ? 'rgba(11, 100, 119, 0.12)'
                            : 'rgba(247, 181, 173, 0.34)',
                        }}
                      >
                        <img
                          src={isCalmSlot ? calmImage : periodImage}
                          alt=""
                          aria-hidden="true"
                          className="w-full h-full object-contain"
                        />
                        {slot.overflowCount > 0 && (
                          <span
                            className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1 inline-flex items-center justify-center text-[10px] font-extrabold text-[#FFFFFF] tabular-nums"
                            style={{
                              backgroundColor: isCalmSlot
                                ? '#0B6477'
                                : '#632E36',
                            }}
                          >
                            +{slot.overflowCount}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Per-Product Breakdown */}
            <div className="space-y-2 text-[13.5px]">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-semibold text-[#073D49] min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#0B6477]"
                  />
                  <span className="break-words">{FLAVOURS.bergamot.name}</span>
                </span>
                <span className="font-bold tabular-nums text-[#475569] shrink-0">
                  {state.calmQty} × {formatUnitPrice('bergamot')}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 font-semibold text-[#073D49] min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#F7B5AD] border border-[#632E36]/30"
                  />
                  <span className="break-words">{FLAVOURS.fig.name}</span>
                </span>
                <span className="font-bold tabular-nums text-[#475569] shrink-0">
                  {state.periodQty} × {formatUnitPrice('fig')}
                </span>
              </div>
            </div>

            {/* Large Combined INR Total */}
            <div className="pt-4 border-t border-[#E2E8F0]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#475569]">
                  {isHindi ? 'कुल मूल्य' : 'Combined Total'}
                </span>
                {!HAPPIME_PRICING_CONFIG.pricingApproved && (
                  <span className="text-[10px] font-bold tracking-[0.1em] uppercase text-[#64748B]">
                    {locale.collection.previewPriceBadge}
                  </span>
                )}
              </div>

              <p
                key={`total-${totalTick}`}
                data-testid="duo-total-price"
                aria-live="polite"
                className="font-display font-extrabold text-[clamp(2rem,6.8vw,2.85rem)] leading-[1.05] tracking-[-0.03em] tabular-nums text-[#073D49] mt-1 pairing-qty-tick"
              >
                {state.combinedTotalDisplay}
              </p>
            </div>
          </div>

          {/* Primary Purchase Action + Confirmed Success Feedback */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={state.isEmpty}
              aria-disabled={state.isEmpty}
              onClick={handleAddSelection}
              data-testid="add-duo-btn"
              className="w-full min-h-[56px] px-5 py-3.5 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px] font-extrabold tracking-[0.08em] uppercase bg-[#0B6477] text-[#FFFFFF] hover:bg-[#073D49] transition-[background-color,transform] duration-200 active:scale-[0.985] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed text-center tabular-nums"
            >
              {addedSuccess ? (
                <>
                  <Check className="w-4 h-4 shrink-0 text-[#65C4CF]" aria-hidden="true" />
                  <span>
                    {isHindi
                      ? 'बैग में जोड़ा गया'
                      : 'Added to Bag'}
                  </span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isHindi ? 'बैग में जोड़ें' : 'Add Selection to Bag'}
                  </span>
                  {!state.isEmpty && (
                    <span className="font-display font-extrabold">
                      — {state.combinedTotalDisplay}
                    </span>
                  )}
                </>
              )}
            </button>

            {addedSuccess && (
              <p
                role="status"
                data-testid="pairing-added-confirmation"
                className="text-xs font-bold text-center text-[#0B6477]"
              >
                {isHindi
                  ? 'आपका HappiMe कॉम्बिनेशन बैग में जुड़ गया है।'
                  : 'Your HappiMe combination is in the bag.'}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

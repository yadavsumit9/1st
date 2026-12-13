import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, ShoppingBag } from 'lucide-react';
import { type FlavourId } from '../data/products';
import { BrandText } from './BrandText';
import { LittleMomentArtwork } from './LittleMomentArtwork';
import {
  DEFAULT_LITTLE_MOMENT_ID,
  LITTLE_MOMENTS_COMBINATIONS,
  LITTLE_MOMENTS_MASTHEAD,
  computeLittleMomentOrderSummary,
  getLittleMomentById,
  type LittleMomentCombination,
  type LittleMomentId,
} from '../utils/littleMoments';

interface HappiMePairingBuilderProps {
  snapshots?: Record<FlavourId, string> | null;
  reducedMotion?: boolean;
  onAddDuo?: (bergamotQty: number, figQty: number) => void;
  onSelectionChange?: (selection: { calmQty: number; periodQty: number }) => void;
  onLittleMomentChange?: (combinationId: LittleMomentId) => void;
  onInViewChange?: (inView: boolean) => void;
}

interface CardThemeTokens {
  surfaceStyle: React.CSSProperties;
  borderColor: string;
  selectedBorderColor: string;
  numberColor: string;
  labelColor: string;
  titleColor: string;
  taglineColor: string;
  supportingColor: string;
  calmCountColor: string;
  periodCountColor: string;
  totalBitesColor: string;
  dividerColor: string;
  barTrackBg: string;
  barCalmBg: string;
  barPeriodBg: string;
  priceColor: string;
  priceSubColor: string;
  selectBtnBg: string;
  selectBtnFg: string;
  selectBtnBorder: string;
  selectBtnActiveBg: string;
  selectBtnActiveFg: string;
  purchaseBtnBg: string;
  purchaseBtnFg: string;
  purchaseBtnBorder: string;
  focusRingColor: string;
}

function getCardThemeTokens(
  combo: LittleMomentCombination,
): CardThemeTokens {
  switch (combo.visualWorld) {
    case 'soft-teal':
      return {
        surfaceStyle: {
          backgroundColor: '#EDF6F7',
        },
        borderColor: 'rgba(11, 100, 119, 0.16)',
        selectedBorderColor: '#0B6477',
        numberColor: '#0B6477',
        labelColor: '#0B6477',
        titleColor: '#052D36',
        taglineColor: '#073D49',
        supportingColor: '#365862',
        calmCountColor: '#0B6477',
        periodCountColor: '#8B3E47',
        totalBitesColor: '#073D49',
        dividerColor: 'rgba(11, 100, 119, 0.14)',
        barTrackBg: 'rgba(7, 61, 73, 0.1)',
        barCalmBg: '#0B6477',
        barPeriodBg: '#E69A92',
        priceColor: '#073D49',
        priceSubColor: '#456771',
        selectBtnBg: '#FFFFFF',
        selectBtnFg: '#073D49',
        selectBtnBorder: 'rgba(11, 100, 119, 0.28)',
        selectBtnActiveBg: '#0B6477',
        selectBtnActiveFg: '#FFFFFF',
        purchaseBtnBg: 'rgba(7, 61, 73, 0.08)',
        purchaseBtnFg: '#28525D',
        purchaseBtnBorder: 'rgba(7, 61, 73, 0.16)',
        focusRingColor: '#0B6477',
      };

    case 'soft-peach':
      return {
        surfaceStyle: {
          backgroundColor: '#FFF2EE',
        },
        borderColor: 'rgba(180, 102, 100, 0.22)',
        selectedBorderColor: '#632E36',
        numberColor: '#632E36',
        labelColor: '#7C3B44',
        titleColor: '#482128',
        taglineColor: '#5B2B33',
        supportingColor: '#75464D',
        calmCountColor: '#0B6477',
        periodCountColor: '#8A3A44',
        totalBitesColor: '#482128',
        dividerColor: 'rgba(99, 46, 54, 0.14)',
        barTrackBg: 'rgba(99, 46, 54, 0.1)',
        barCalmBg: '#0B6477',
        barPeriodBg: '#DF8E86',
        priceColor: '#482128',
        priceSubColor: '#7C4B52',
        selectBtnBg: '#FFFFFF',
        selectBtnFg: '#482128',
        selectBtnBorder: 'rgba(99, 46, 54, 0.28)',
        selectBtnActiveBg: '#632E36',
        selectBtnActiveFg: '#FFFFFF',
        purchaseBtnBg: 'rgba(99, 46, 54, 0.08)',
        purchaseBtnFg: '#5B2B33',
        purchaseBtnBorder: 'rgba(99, 46, 54, 0.16)',
        focusRingColor: '#632E36',
      };

    case 'rich-teal':
      return {
        surfaceStyle: {
          background:
            'linear-gradient(155deg, #094D5C 0%, #073D49 58%, #052D36 100%)',
        },
        borderColor: 'rgba(101, 196, 207, 0.24)',
        selectedBorderColor: '#65C4CF',
        numberColor: '#65C4CF',
        labelColor: '#A8E6ED',
        titleColor: '#FFFFFF',
        taglineColor: '#EFF9FA',
        supportingColor: '#C2DFE3',
        calmCountColor: '#7FD7E0',
        periodCountColor: '#FAD0C9',
        totalBitesColor: '#FFFFFF',
        dividerColor: 'rgba(229, 243, 245, 0.16)',
        barTrackBg: 'rgba(255, 255, 255, 0.14)',
        barCalmBg: '#65C4CF',
        barPeriodBg: '#F7B5AD',
        priceColor: '#FFFFFF',
        priceSubColor: '#B8DCE1',
        selectBtnBg: 'rgba(255, 255, 255, 0.1)',
        selectBtnFg: '#FFFFFF',
        selectBtnBorder: 'rgba(168, 230, 237, 0.36)',
        selectBtnActiveBg: '#FFFFFF',
        selectBtnActiveFg: '#052D36',
        purchaseBtnBg: 'rgba(255, 255, 255, 0.08)',
        purchaseBtnFg: '#D6ECEF',
        purchaseBtnBorder: 'rgba(229, 243, 245, 0.18)',
        focusRingColor: '#65C4CF',
      };

    case 'dual-signature':
    default:
      return {
        surfaceStyle: {
          background:
            'linear-gradient(142deg, #063540 0%, #0A5465 54%, #3D4250 80%, #632E36 100%)',
        },
        borderColor: 'rgba(247, 181, 173, 0.34)',
        selectedBorderColor: '#F7B5AD',
        numberColor: '#F7B5AD',
        labelColor: '#FAD5CF',
        titleColor: '#FFFFFF',
        taglineColor: '#FAF4F2',
        supportingColor: '#D9E8EA',
        calmCountColor: '#8BE0E8',
        periodCountColor: '#FBCAC3',
        totalBitesColor: '#FFFFFF',
        dividerColor: 'rgba(255, 240, 235, 0.18)',
        barTrackBg: 'rgba(255, 255, 255, 0.16)',
        barCalmBg: '#65C4CF',
        barPeriodBg: '#F7B5AD',
        priceColor: '#FFFFFF',
        priceSubColor: '#F5D4CE',
        selectBtnBg: 'rgba(255, 255, 255, 0.12)',
        selectBtnFg: '#FFFFFF',
        selectBtnBorder: 'rgba(247, 181, 173, 0.45)',
        selectBtnActiveBg: '#F7B5AD',
        selectBtnActiveFg: '#482128',
        purchaseBtnBg: 'rgba(255, 255, 255, 0.1)',
        purchaseBtnFg: '#FCE9E5',
        purchaseBtnBorder: 'rgba(250, 213, 207, 0.24)',
        focusRingColor: '#F7B5AD',
      };
  }
}

export function HappiMePairingBuilder({
  reducedMotion = false,
  onLittleMomentChange,
  onInViewChange,
}: HappiMePairingBuilderProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<LittleMomentId>(
    DEFAULT_LITTLE_MOMENT_ID,
  );
  const [hasEnteredView, setHasEnteredView] = useState(reducedMotion);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  // One-shot IntersectionObserver for Little Moments Choreography (never restarts continuously)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          revealObserver.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    );

    revealObserver.observe(el);
    return () => revealObserver.disconnect();
  }, []);

  // Track active viewport presence for MobileAppShell "Combos" tab highlight
  useEffect(() => {
    if (!onInViewChange) return;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        onInViewChange(entry.isIntersecting && entry.intersectionRatio >= 0.12);
      },
      { threshold: [0, 0.12, 0.25] },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      onInViewChange(false);
    };
  }, [onInViewChange]);

  // Publish active selected combination upward (e.g. MobileAppShell context)
  useEffect(() => {
    onLittleMomentChange?.(selectedId);
  }, [onLittleMomentChange, selectedId]);

  const activeCombination = getLittleMomentById(selectedId);
  const activeSummary = computeLittleMomentOrderSummary(selectedId, 1);

  const handleSelectCombination = (combo: LittleMomentCombination) => {
    setSelectedId(combo.id);
    setLiveAnnouncement(
      `Selected ${combo.name} — ${combo.calmBites} Happy Calm Bites and ${combo.periodBites} Happy Period Bites, ${combo.totalBites} individual bites total. ${combo.priceDisplay}.`,
    );
  };

  const revealed = reducedMotion || hasEnteredView;

  return (
    <div
      ref={sectionRef}
      id="pairing-builder"
      data-testid="collection-pairing-module"
      data-selected-combination={selectedId}
      className={`little-moments-shell scroll-mt-[76px] relative rounded-[26px] sm:rounded-[34px] bg-[#FBFBF9] border border-[#E3EAEC] text-[#073D49] overflow-x-clip ${
        revealed ? 'lm-section-revealed' : 'lm-section-waiting'
      } ${reducedMotion ? 'lm-reduced-motion' : ''}`}
    >
      {/* Screen-reader announcement for combination selection changes */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div className="little-moments-inner">
        {/* PHASE 01 — EMOTIONAL EDITORIAL MASTHEAD */}
        <header className="pb-8 sm:pb-10 lg:pb-12 border-b border-[#DDE6E8] flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-10">
          <div className="space-y-3 sm:space-y-3.5 max-w-[660px]">
            <p className="lm-reveal-eyebrow text-[11px] sm:text-xs font-extrabold tracking-[0.18em] uppercase text-[#0B6477]">
              <BrandText text={LITTLE_MOMENTS_MASTHEAD.eyebrow} />
            </p>

            <h3 className="font-display font-extrabold text-[clamp(1.68rem,6.3vw,2.15rem)] sm:text-[clamp(2.25rem,5vw,3.15rem)] lg:text-[clamp(2.45rem,3.6vw,3.45rem)] leading-[1.06] sm:leading-[1.03] tracking-[-0.035em] text-[#052D36] [text-wrap:balance]">
              <span className="lm-mask-line block overflow-hidden">
                <span className="lm-mask-text-1 block">
                  {LITTLE_MOMENTS_MASTHEAD.headlineLine1}
                </span>
              </span>
              <span className="lm-mask-line block overflow-hidden">
                <span className="lm-mask-text-2 block text-[#0B6477]">
                  {LITTLE_MOMENTS_MASTHEAD.headlineLine2}
                </span>
              </span>
            </h3>
          </div>

          <div className="lm-reveal-copy space-y-2.5 max-w-[460px] lg:text-right">
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.6] text-[#35545E]">
              {LITTLE_MOMENTS_MASTHEAD.supportingDescription}
            </p>
            <p className="text-[13px] sm:text-[13.5px] font-bold tracking-[0.01em] text-[#632E36]">
              {LITTLE_MOMENTS_MASTHEAD.signatureLine}
            </p>
          </div>
        </header>

        {/* FOUR INDIVIDUALLY ART-DIRECTED COMBINATIONS — 2×2 EDITORIAL GRID ON DESKTOP, FULL-WIDTH STACK ON MOBILE */}
        <div
          role="region"
          aria-label="Four HappiMe Little Moments chocolate combinations"
          className="little-moments-grid pt-8 sm:pt-10 lg:pt-12"
        >
          {LITTLE_MOMENTS_COMBINATIONS.map((combo, index) => {
            const isSelected = combo.id === selectedId;
            const theme = getCardThemeTokens(combo);
            const calmPct = Number((combo.calmProportion * 100).toFixed(2));
            const periodPct = Number((combo.periodProportion * 100).toFixed(2));

            return (
              <article
                key={combo.id}
                data-testid={`little-moment-card-${combo.id}`}
                data-selected={isSelected ? 'true' : 'false'}
                className="lm-card group relative flex flex-col justify-between rounded-[24px] sm:rounded-[28px] p-5 min-[420px]:p-6 sm:p-7 transition-[border-color,box-shadow] duration-300"
                style={{
                  ...theme.surfaceStyle,
                  border: `1.5px solid ${
                    isSelected ? theme.selectedBorderColor : theme.borderColor
                  }`,
                  boxShadow: isSelected
                    ? combo.visualWorld === 'rich-teal' ||
                      combo.visualWorld === 'dual-signature'
                      ? '0 22px 44px -22px rgba(5, 45, 54, 0.52)'
                      : '0 22px 42px -22px rgba(7, 61, 73, 0.24)'
                    : '0 10px 26px -20px rgba(7, 61, 73, 0.16)',
                  ['--lm-card-delay' as string]: `${index * 90}ms`,
                }}
              >
                {/* Signature top dual-colour proportional hairline on All of Me. */}
                {combo.isSignatureCenterpiece && (
                  <div
                    aria-hidden="true"
                    className="absolute top-0 inset-x-7 h-[3px] flex overflow-hidden rounded-b-full opacity-95"
                  >
                    <span
                      style={{
                        width: `${calmPct}%`,
                        backgroundColor: '#65C4CF',
                      }}
                    />
                    <span
                      style={{
                        width: `${periodPct}%`,
                        backgroundColor: '#F7B5AD',
                      }}
                    />
                  </div>
                )}

                <div className="space-y-5 sm:space-y-6">
                  {/* Editorial Number & Collection Label (clean unboxed typographic hierarchy) */}
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <div className="flex items-baseline gap-1.5 sm:gap-2 min-w-0">
                      <span
                        className="font-display font-extrabold text-[12px] sm:text-[14px] tracking-[0.06em] tabular-nums shrink-0"
                        style={{ color: theme.numberColor }}
                      >
                        {combo.editorialNumber}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-[10.5px] opacity-45 shrink-0"
                        style={{ color: theme.labelColor }}
                      >
                        /
                      </span>
                      <span
                        className="text-[9.5px] min-[400px]:text-[10px] sm:text-[11px] font-extrabold tracking-[0.09em] sm:tracking-[0.16em] uppercase leading-[1.35]"
                        style={{ color: theme.labelColor }}
                      >
                        {combo.collectionLabel}
                      </span>
                    </div>

                    {/* Clear distinction for largest collection by bite count (never "Best Value") */}
                    {combo.isLargestCollection && (
                      <span
                        className="text-[9.5px] sm:text-[10.5px] font-bold tracking-[0.08em] sm:tracking-[0.12em] uppercase whitespace-nowrap shrink-0"
                        style={{ color: '#F7B5AD' }}
                      >
                        Largest Collection
                      </span>
                    )}

                    {/* Subtle active indicator */}
                    {isSelected && !combo.isLargestCollection && (
                      <span
                        className="inline-flex items-center gap-1 text-[9.5px] sm:text-[10.5px] font-extrabold tracking-[0.08em] sm:tracking-[0.12em] uppercase whitespace-nowrap shrink-0"
                        style={{ color: theme.numberColor }}
                      >
                        <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                        <span>Selected</span>
                      </span>
                    )}
                  </div>

                  {/* Art-Directed Authentic Product Composition */}
                  <LittleMomentArtwork
                    combination={combo}
                    isRevealed={revealed}
                    isSelected={isSelected}
                    reducedMotion={reducedMotion}
                  />

                  {/* Emotional Name, Main Tagline & Refined Supporting Copy */}
                  <div className="space-y-2.5 sm:space-y-3">
                    <h4
                      className="lm-card-title font-display font-extrabold text-[clamp(1.65rem,5vw,2.25rem)] sm:text-[clamp(1.85rem,2.5vw,2.35rem)] leading-[1.06] tracking-[-0.03em]"
                      style={{ color: theme.titleColor }}
                    >
                      {combo.name}
                    </h4>

                    <p
                      className="text-[15px] sm:text-[16px] leading-[1.5] font-semibold"
                      style={{ color: theme.taglineColor }}
                    >
                      {combo.tagline}
                    </p>

                    <p
                      className="text-[13.5px] sm:text-[14px] leading-[1.58]"
                      style={{ color: theme.supportingColor }}
                    >
                      {combo.supportingCopy}
                    </p>

                    {combo.secondarySignatureLine && (
                      <p
                        className="pt-0.5 text-[13px] sm:text-[13.5px] font-bold tracking-[0.02em]"
                        style={{ color: '#FAD5CF' }}
                      >
                        {combo.secondarySignatureLine}
                      </p>
                    )}
                  </div>
                </div>

                {/* PHASE 04 — SIGNATURE QUANTITY DESIGN + PAIRING PROPORTION BAR + CONTROLS */}
                <div
                  className="mt-6 pt-5 space-y-4"
                  style={{ borderTop: `1px solid ${theme.dividerColor}` }}
                >
                  {/* Large tabular individual bite counts + accessible colour & text labels */}
                  <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                    <div className="space-y-1">
                      <div
                        className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 tabular-nums"
                        aria-label={`${combo.calmBites} Happy Calm Bites plus ${combo.periodBites} Happy Period Bites`}
                      >
                        <span className="inline-flex items-baseline gap-1.5">
                          <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-full self-center shrink-0"
                            style={{ backgroundColor: theme.barCalmBg }}
                          />
                          <span
                            className="font-display font-extrabold text-[1.45rem] sm:text-[1.6rem] leading-none"
                            style={{ color: theme.calmCountColor }}
                          >
                            {combo.calmBites}
                          </span>
                          <span
                            className="text-[11px] sm:text-[11.5px] font-extrabold tracking-[0.11em] uppercase"
                            style={{ color: theme.calmCountColor }}
                          >
                            Calm
                          </span>
                        </span>

                        <span
                          aria-hidden="true"
                          className="text-[14px] font-bold opacity-55"
                          style={{ color: theme.titleColor }}
                        >
                          +
                        </span>

                        <span className="inline-flex items-baseline gap-1.5">
                          <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-full self-center shrink-0"
                            style={{ backgroundColor: theme.barPeriodBg }}
                          />
                          <span
                            className="font-display font-extrabold text-[1.45rem] sm:text-[1.6rem] leading-none"
                            style={{ color: theme.periodCountColor }}
                          >
                            {combo.periodBites}
                          </span>
                          <span
                            className="text-[11px] sm:text-[11.5px] font-extrabold tracking-[0.11em] uppercase"
                            style={{ color: theme.periodCountColor }}
                          >
                            Period
                          </span>
                        </span>
                      </div>

                      {combo.packSummary && (
                        <p
                          data-testid={`little-moment-pack-summary-${combo.id}`}
                          className="text-[11.5px] font-semibold tracking-[0.02em]"
                          style={{ color: theme.priceSubColor }}
                        >
                          {combo.packSummary}
                        </p>
                      )}
                    </div>

                    <div className="text-left sm:text-right tabular-nums">
                      <span
                        data-testid={`little-moment-total-${combo.id}`}
                        className="font-display font-extrabold text-[1.05rem] sm:text-[1.12rem] tracking-[-0.015em]"
                        style={{ color: theme.totalBitesColor }}
                      >
                        {combo.totalBites} Bites
                      </span>
                      <span
                        className="block text-[10px] font-bold tracking-[0.13em] uppercase"
                        style={{ color: theme.priceSubColor }}
                      >
                        Individual Bites
                      </span>
                    </div>
                  </div>

                  {/* Animated Pairing Proportion Bar (informational visual, accurate ratio) */}
                  <div
                    role="img"
                    aria-label={`Pairing balance: ${combo.calmBites} Calm Bites and ${combo.periodBites} Period Bites out of ${combo.totalBites} total bites`}
                    className="w-full h-[6px] rounded-full overflow-hidden flex gap-[2px]"
                    style={{ backgroundColor: theme.barTrackBg }}
                  >
                    <span
                      data-testid={`little-moment-bar-calm-${combo.id}`}
                      className="lm-bar-fill-calm block h-full rounded-l-full"
                      style={{
                        width: `${calmPct}%`,
                        backgroundColor: theme.barCalmBg,
                      }}
                    />
                    <span
                      data-testid={`little-moment-bar-period-${combo.id}`}
                      className="lm-bar-fill-period block h-full rounded-r-full"
                      style={{
                        width: `${periodPct}%`,
                        backgroundColor: theme.barPeriodBg,
                      }}
                    />
                  </div>

                  {/* Verified Price / Honest Pending State + Pill-Shaped Selection & Purchase Controls */}
                  <div className="pt-1 flex flex-col min-[460px]:flex-row min-[460px]:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        data-testid={`little-moment-price-${combo.id}`}
                        className="text-[14px] sm:text-[14.5px] font-extrabold tracking-[-0.01em] tabular-nums"
                        style={{ color: theme.priceColor }}
                      >
                        {combo.priceDisplay}
                      </p>
                      <p
                        className="text-[11px] font-semibold"
                        style={{ color: theme.priceSubColor }}
                      >
                        {combo.isPurchasable
                          ? 'Verified combination price'
                          : 'Launch pricing soon'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Selection CTA (Discovery) — Pill-Shaped */}
                      <button
                        type="button"
                        data-testid={`little-moment-select-${combo.id}`}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectCombination(combo)}
                        className="hm-btn-primary min-h-[44px] px-4.5 rounded-full inline-flex items-center justify-center gap-1.5 text-[12px] font-extrabold tracking-[0.02em] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                        style={
                          {
                            '--hm-btn-bg': isSelected
                              ? theme.selectBtnActiveBg
                              : theme.selectBtnBg,
                            '--hm-btn-fg': isSelected
                              ? theme.selectBtnActiveFg
                              : theme.selectBtnFg,
                            '--hm-btn-hover-bg': isSelected
                              ? theme.selectBtnActiveBg
                              : theme.selectBtnBg,
                            '--hm-btn-shadow': isSelected
                              ? '0 10px 22px -12px rgba(5, 45, 54, 0.36)'
                              : 'none',
                            border: `1.5px solid ${
                              isSelected
                                ? theme.selectBtnActiveBg
                                : theme.selectBtnBorder
                            }`,
                            outlineColor: theme.focusRingColor,
                          } as React.CSSProperties
                        }
                      >
                        {isSelected ? (
                          <>
                            <Check
                              key={`check-${combo.id}`}
                              className="hm-check-pop w-3.5 h-3.5 shrink-0"
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                            <span>Selected</span>
                          </>
                        ) : (
                          <>
                            <span>{combo.discoveryCtaLabel}</span>
                            <ArrowRight
                              className="hm-arrow-glide-right w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                          </>
                        )}
                      </button>

                      {/* Shopping Action CTA — Distinguishable & Honest (disabled until verified combination price exists) */}
                      <button
                        type="button"
                        data-testid={`little-moment-buy-${combo.id}`}
                        disabled={!combo.isPurchasable}
                        aria-disabled={!combo.isPurchasable}
                        title={
                          combo.isPurchasable
                            ? `Add ${combo.name} to Bag`
                            : 'Pricing and packaging for this combination are pending confirmation.'
                        }
                        className="hm-btn-primary min-h-[44px] px-4.5 rounded-full inline-flex items-center justify-center gap-1.5 text-[12px] sm:text-[12.5px] font-extrabold tracking-[0.02em] whitespace-nowrap disabled:opacity-75 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2"
                        style={
                          {
                            '--hm-btn-bg': theme.purchaseBtnBg,
                            '--hm-btn-fg': theme.purchaseBtnFg,
                            '--hm-btn-hover-bg': theme.purchaseBtnBg,
                            border: `1.5px solid ${theme.purchaseBtnBorder}`,
                            outlineColor: theme.focusRingColor,
                          } as React.CSSProperties
                        }
                      >
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {combo.isPurchasable
                            ? 'Add to Bag'
                            : LITTLE_MOMENTS_MASTHEAD.pricingPendingSublabel}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* COMPACT IN-FLOW CONTEXTUAL SELECTION SUMMARY (Never competes with fixed MobileAppShell) */}
        <div
          data-testid="little-moments-selection-summary"
          className="mt-8 sm:mt-10 pt-6 sm:pt-7 border-t border-[#DDE6E8] flex flex-col lg:flex-row lg:items-center justify-between gap-5"
        >
          <div className="space-y-1.5 max-w-[680px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-[10.5px] font-extrabold tracking-[0.16em] uppercase text-[#0B6477]">
                Selected Moment · {activeCombination.editorialNumber}
              </span>
              <span
                data-testid="little-moments-summary-name"
                className="font-display font-extrabold text-[1.15rem] sm:text-[1.28rem] text-[#052D36]"
              >
                {activeSummary.name}
              </span>
            </div>

            <p
              data-testid="little-moments-summary-breakdown"
              className="text-[13.5px] sm:text-[14px] font-semibold text-[#33525C] tabular-nums"
            >
              {activeSummary.totalCalmBites} Happy Calm Bites +{' '}
              {activeSummary.totalPeriodBites} Happy Period Bites ·{' '}
              <strong className="font-extrabold text-[#052D36]">
                {activeSummary.totalBites} Individual Bites
              </strong>
              {activeCombination.packSummary ? (
                <span className="text-[#4B6B75]">
                  {' '}
                  ({activeCombination.packSummary})
                </span>
              ) : null}
            </p>

            <p className="text-[12px] leading-[1.55] text-[#5B727B]">
              <BrandText text={LITTLE_MOMENTS_MASTHEAD.packagingNotice} />
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
            <div className="sm:text-right">
              <p
                data-testid="little-moments-summary-price"
                className="text-[14px] font-extrabold text-[#052D36] tabular-nums"
              >
                {activeSummary.lineTotalDisplay}
              </p>
              <p className="text-[11px] font-semibold text-[#5B727B]">
                {activeSummary.isPurchasable
                  ? '1 Combination Unit'
                  : 'Launch pricing to be confirmed'}
              </p>
            </div>

            <button
              type="button"
              data-testid="little-moments-summary-cta"
              disabled={!activeSummary.isPurchasable}
              aria-disabled={!activeSummary.isPurchasable}
              className="min-h-[48px] px-6 rounded-full inline-flex items-center justify-center gap-2 text-[13px] font-extrabold tracking-[0.02em] whitespace-nowrap transition-[opacity,transform] duration-200 disabled:opacity-75 disabled:cursor-not-allowed"
              style={{
                backgroundColor: activeSummary.isPurchasable
                  ? '#073D49'
                  : '#E6EFF1',
                color: activeSummary.isPurchasable ? '#FFFFFF' : '#2E545F',
                border: activeSummary.isPurchasable
                  ? '1px solid #073D49'
                  : '1px solid #C8D9DD',
              }}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {activeSummary.isPurchasable
                  ? 'Add Combination to Bag'
                  : 'Price Pending · Coming Soon'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

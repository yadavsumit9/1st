import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Lock,
  MapPin,
  Phone,
} from 'lucide-react';
import { type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { HAPPIME_NEUTRALS } from '../theme/happimeTheme';
import { HAPPIME_FALLBACK_RENDERS } from '../three/happimeAssetLoader';
import { HAPPIME_PRICING_CONFIG } from '../utils/pricing';
import type { ProductInfoAccordionId } from '../utils/productExperienceData';
import {
  HAPPIME_VERIFIED_BUSINESS,
  computeWordmarkFontSizePx,
  getSignatureFooterCopy,
} from '../utils/footerConfig';
import { BrandText } from './BrandText';

const EASE_OUT_EXPO = 'cubic-bezier(0.22, 1, 0.36, 1)';

type MobileAccordionKey = 'explore' | 'shop' | 'support';

interface FooterProps {
  activeFlavour: FlavourId;
  reducedMotion: boolean;
  snapshots: Record<FlavourId, string> | null;
  onSetReducedMotion: (reduced: boolean) => void;
  onDiscoverBites: () => void;
  onSelectProductInCollection: (id: FlavourId) => void;
  onOpenProductInfo: (section: ProductInfoAccordionId, flavourId?: FlavourId) => void;
  onScrollToPairing: () => void;
  onOpenOrderTracking?: () => void;
}

export function Footer({
  activeFlavour,
  reducedMotion,
  snapshots,
  onDiscoverBites,
  onSelectProductInCollection,
  onOpenProductInfo,
  onScrollToPairing,
  onOpenOrderTracking,
}: FooterProps) {
  const { language } = useHappiMeLocale();
  const copy = useMemo(() => getSignatureFooterCopy(language), [language]);

  const footerRef = useRef<HTMLElement>(null);
  const wordmarkStageRef = useRef<HTMLDivElement>(null);

  const [campaignVisible, setCampaignVisible] = useState(reducedMotion);
  const [wordmarkVisible, setWordmarkVisible] = useState(reducedMotion);
  const [wordmarkFontPx, setWordmarkFontPx] = useState(110);
  const [openAccordions, setOpenAccordions] = useState<
    Record<MobileAccordionKey, boolean>
  >({
    explore: false,
    shop: true,
    support: false,
  });

  const calmImageSrc = snapshots?.bergamot || HAPPIME_FALLBACK_RENDERS.bergamot;
  const periodImageSrc = snapshots?.fig || HAPPIME_FALLBACK_RENDERS.fig;

  // Lightweight viewport intersection triggers (zero per-frame scroll listeners!)
  useEffect(() => {
    if (reducedMotion) {
      setCampaignVisible(true);
      setWordmarkVisible(true);
      return;
    }

    const footerEl = footerRef.current;
    const wordmarkEl = wordmarkStageRef.current;

    if (!footerEl || typeof IntersectionObserver === 'undefined') {
      setCampaignVisible(true);
      setWordmarkVisible(true);
      return;
    }

    const campaignObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setCampaignVisible(true);
          campaignObserver.disconnect();
        }
      },
      { threshold: 0.02, rootMargin: '0px' },
    );
    campaignObserver.observe(footerEl);

    let wordmarkObserver: IntersectionObserver | null = null;
    if (wordmarkEl) {
      wordmarkObserver = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            setWordmarkVisible(true);
            wordmarkObserver?.disconnect();
          }
        },
        { threshold: 0.12 },
      );
      wordmarkObserver.observe(wordmarkEl);
    } else {
      setWordmarkVisible(true);
    }

    return () => {
      campaignObserver.disconnect();
      wordmarkObserver?.disconnect();
    };
  }, [reducedMotion]);

  // Measure actual inner container width so the HAPPIME wordmark fits 92–96% cleanly without overflow or bottom crop
  useEffect(() => {
    const el = wordmarkStageRef.current;
    if (!el) return;

    const updateSize = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 0) {
        setWordmarkFontPx(computeWordmarkFontSizePx(width));
      }
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => updateSize());
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const toggleAccordion = (key: MobileAccordionKey) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleShopAction = (
    action: 'open-calm' | 'open-period' | 'scroll-collection' | 'scroll-pairing',
  ) => {
    if (action === 'open-calm') {
      onSelectProductInCollection('bergamot');
    } else if (action === 'open-period') {
      onSelectProductInCollection('fig');
    } else if (action === 'scroll-collection') {
      onDiscoverBites();
    } else {
      onScrollToPairing();
    }
  };

  const handleBackToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const revealMaskStyle = (delayMs: number) =>
    reducedMotion
      ? undefined
      : {
          opacity: campaignVisible ? 1 : 0,
          transform: campaignVisible
            ? 'translate3d(0, 0, 0)'
            : 'translate3d(0, 105%, 0)',
          transition: `transform 680ms ${EASE_OUT_EXPO} ${delayMs}ms, opacity 520ms ${EASE_OUT_EXPO} ${delayMs}ms`,
        };

  const revealFadeStyle = (delayMs: number) =>
    reducedMotion
      ? undefined
      : {
          opacity: campaignVisible ? 1 : 0,
          transform: campaignVisible
            ? 'translate3d(0, 0, 0)'
            : 'translate3d(0, 14px, 0)',
          transition: `transform 600ms ${EASE_OUT_EXPO} ${delayMs}ms, opacity 520ms ${EASE_OUT_EXPO} ${delayMs}ms`,
        };

  return (
    <footer
      id="site-footer"
      ref={footerRef}
      data-testid="signature-footer"
      className="signature-footer-shell relative z-10 overflow-x-clip bg-[#052D36] text-[#FFFFFF] pb-[env(safe-area-inset-bottom,0px)]"
    >
      {/* Seamless Top Dual-Brand Accent Bridge (Deep Teal + Peach Pink) */}
      <div
        aria-hidden="true"
        className="h-[4px] w-full grid grid-cols-2 overflow-hidden"
      >
        <div
          className="origin-left"
          style={{
            backgroundColor: HAPPIME_NEUTRALS.calmTeal,
            transform: campaignVisible || reducedMotion ? 'scaleX(1)' : 'scaleX(0)',
            transition: reducedMotion
              ? 'none'
              : `transform 640ms ${EASE_OUT_EXPO}`,
          }}
        />
        <div
          className="origin-right"
          style={{
            backgroundColor: HAPPIME_NEUTRALS.periodPeach,
            transform: campaignVisible || reducedMotion ? 'scaleX(1)' : 'scaleX(0)',
            transition: reducedMotion
              ? 'none'
              : `transform 640ms ${EASE_OUT_EXPO} 80ms`,
          }}
        />
      </div>

      <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10">
        {/* ================================================================
            ZONE A — SIGNATURE BRAND CLOSING CAMPAIGN ("Happiness never ends.")
            ================================================================ */}
        <div
          data-testid="footer-zone-campaign"
          className="pt-12 pb-12 sm:pt-16 sm:pb-14 lg:pt-18 lg:pb-16 border-b border-[#65C4CF]/18"
        >
          <div className="footer-campaign-grid">
            {/* Editorial Copy + Primary CTA (on mobile, display:contents sequences Headline -> Products -> Full-width CTA) */}
            <div className="footer-campaign-copy min-w-0">
              <div className="footer-campaign-text space-y-4 sm:space-y-5 min-w-0">
                {/* Eyebrow with signature light teal + peach pink micro-squares */}
                <div
                  className="inline-flex items-center gap-2.5"
                  style={revealFadeStyle(0)}
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center gap-1 shrink-0"
                  >
                    <span className="w-2 h-2 bg-[#65C4CF]" />
                    <span className="w-2 h-2 bg-[#F7B5AD]" />
                  </span>
                  <p className="text-[11px] sm:text-xs font-bold tracking-[0.18em] uppercase text-[#C7E5EA]">
                    <BrandText text={copy.eyebrow} />
                  </p>
                </div>

                {/* Two-line masked editorial headline */}
                <h2
                  data-testid="footer-campaign-headline"
                  className="font-display font-extrabold text-[clamp(2.2rem,9.2vw,3.1rem)] sm:text-[clamp(2.9rem,6.4vw,4.35rem)] lg:text-[clamp(3.35rem,5.4vw,5.25rem)] leading-[0.95] tracking-[-0.035em]"
                >
                  <span className="block overflow-hidden pb-[0.06em]">
                    <span
                      className="block text-[#FFFFFF]"
                      style={revealMaskStyle(80)}
                    >
                      {copy.headlineLine1}
                    </span>
                  </span>
                  <span className="block overflow-hidden pb-[0.08em]">
                    <span
                      className="block text-[#F7B5AD]"
                      style={revealMaskStyle(190)}
                    >
                      {copy.headlineLine2}
                    </span>
                  </span>
                </h2>

                {/* Supporting line */}
                <p
                  className="text-[15.5px] sm:text-[17px] lg:text-[18px] leading-[1.55] text-[#D7EDF0] max-w-[38ch]"
                  style={revealFadeStyle(270)}
                >
                  {copy.supporting}
                </p>
              </div>

              {/* Primary CTA */}
              <div
                className="footer-campaign-cta-wrap"
                style={revealFadeStyle(140)}
              >
                <button
                  type="button"
                  data-testid="footer-discover-cta"
                  onClick={onDiscoverBites}
                  className="group w-full sm:w-auto min-h-[54px] px-7 sm:px-8 py-3.5 inline-flex items-center justify-center gap-3 bg-[#FFFFFF] text-[#052D36] hover:bg-[#E5F3F5] active:scale-[0.985] text-[12.5px] sm:text-[13px] font-extrabold tracking-[0.1em] uppercase transition-[background-color,transform] duration-200 cursor-pointer"
                >
                  <span>
                    <BrandText text={copy.primaryCta} />
                  </span>
                  <ArrowRight
                    className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            {/* Dual Authentic HappiMe Product Stage (Deep Teal + Peach Pink) */}
            <div
              data-testid="footer-product-stage"
              className="footer-campaign-stage min-w-0 grid grid-cols-2 gap-3 sm:gap-4 lg:gap-5"
            >
              {/* Product 01 — Happy Calm Bites */}
              <button
                type="button"
                data-testid="footer-product-calm"
                onClick={() => onSelectProductInCollection('bergamot')}
                aria-label={`${copy.calmCaption} — Shop in collection`}
                className="footer-jar-card group relative min-w-0 flex flex-col justify-between text-left border border-[#16899B]/65 overflow-hidden p-3.5 sm:p-5 lg:p-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#65C4CF]"
                style={{
                  backgroundColor: HAPPIME_NEUTRALS.calmTeal,
                  opacity: campaignVisible || reducedMotion ? 1 : 0,
                  transform:
                    campaignVisible || reducedMotion
                      ? 'translate3d(0, 0, 0)'
                      : 'translate3d(-18px, 0, 0)',
                  transition: reducedMotion
                    ? 'none'
                    : `opacity 640ms ${EASE_OUT_EXPO} 140ms, transform 700ms ${EASE_OUT_EXPO} 140ms`,
                }}
              >
                {/* Controlled radial studio highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 44%, rgba(101, 196, 207, 0.24) 0%, rgba(11, 100, 119, 0) 68%)',
                  }}
                />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#E5F3F5]">
                    01 · CALM
                  </span>
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 bg-[#65C4CF] shrink-0"
                  />
                </div>

                {/* Authentic Jar Render with Grounded Shadow */}
                <div className="relative z-10 my-3 sm:my-4 h-[142px] sm:h-[188px] lg:h-[210px] flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute bottom-1 w-[68%] h-4 rounded-full blur-md"
                    style={{ backgroundColor: 'rgba(5, 45, 54, 0.54)' }}
                  />
                  <img
                    src={calmImageSrc}
                    alt="Happy Calm Bites dark chocolate jar"
                    loading="lazy"
                    decoding="async"
                    className="footer-jar-img-calm relative z-10 h-full w-auto max-w-full object-contain -rotate-[3deg] transition-transform duration-200"
                  />
                </div>

                <div className="relative z-10 pt-2.5 border-t border-[#FFFFFF]/22 flex items-center justify-between gap-2">
                  <span className="font-display font-extrabold text-[12.5px] sm:text-[14px] leading-snug text-[#FFFFFF]">
                    {copy.calmCaption}
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#A4E5EC] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </button>

              {/* Product 02 — Happy Period Bites */}
              <button
                type="button"
                data-testid="footer-product-period"
                onClick={() => onSelectProductInCollection('fig')}
                aria-label={`${copy.periodCaption} — Shop in collection`}
                className="footer-jar-card group relative min-w-0 flex flex-col justify-between text-left border border-[#FAD5CF]/65 overflow-hidden p-3.5 sm:p-5 lg:p-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFFFFF]"
                style={{
                  backgroundColor: HAPPIME_NEUTRALS.periodPeach,
                  opacity: campaignVisible || reducedMotion ? 1 : 0,
                  transform:
                    campaignVisible || reducedMotion
                      ? 'translate3d(0, 0, 0)'
                      : 'translate3d(18px, 0, 0)',
                  transition: reducedMotion
                    ? 'none'
                    : `opacity 640ms ${EASE_OUT_EXPO} 220ms, transform 700ms ${EASE_OUT_EXPO} 220ms`,
                }}
              >
                {/* Controlled radial studio highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 44%, rgba(255, 240, 235, 0.42) 0%, rgba(247, 181, 173, 0) 68%)',
                  }}
                />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#482128]">
                    02 · PERIOD
                  </span>
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 bg-[#632E36] shrink-0"
                  />
                </div>

                {/* Authentic Jar Render with Grounded Shadow */}
                <div className="relative z-10 my-3 sm:my-4 h-[142px] sm:h-[188px] lg:h-[210px] flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute bottom-1 w-[68%] h-4 rounded-full blur-md"
                    style={{ backgroundColor: 'rgba(72, 33, 40, 0.34)' }}
                  />
                  <img
                    src={periodImageSrc}
                    alt="Happy Period Bites dark chocolate jar"
                    loading="lazy"
                    decoding="async"
                    className="footer-jar-img-period relative z-10 h-full w-auto max-w-full object-contain rotate-[3deg] transition-transform duration-200"
                  />
                </div>

                <div className="relative z-10 pt-2.5 border-t border-[#632E36]/22 flex items-center justify-between gap-2">
                  <span className="font-display font-extrabold text-[12.5px] sm:text-[14px] leading-snug text-[#482128]">
                    {copy.periodCaption}
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#632E36] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================
            ZONE B — PROFESSIONAL FOUR-GROUP NAVIGATION (Desktop Grid + Mobile Accordions)
            ================================================================ */}
        <div
          data-testid="footer-zone-navigation"
          className="py-10 sm:py-12 lg:py-14 border-b border-[#65C4CF]/18"
        >
          {/* Desktop & Tablet Structured Columns (>= 680px container) */}
          <div className="footer-nav-desktop-grid">
            {/* Group 01 — HappiMe Brand Intro */}
            <div className="min-w-0 space-y-3.5">
              <div className="space-y-1">
                <p className="font-display font-extrabold text-2xl tracking-[-0.025em] text-[#FFFFFF]">
                  {copy.brandIntroHeading}
                </p>
                <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#65C4CF]">
                  {copy.brandSignature}
                </p>
              </div>
              <p className="text-[14px] leading-[1.65] text-[#C7E5EA] max-w-[34ch]">
                {copy.brandIntroBody}
              </p>
            </div>

            {/* Group 02 — Explore */}
            <nav aria-label={copy.groups.explore} className="min-w-0 space-y-4">
              <h3 className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#8AD1DA]">
                {copy.groups.explore}
              </h3>
              <ul className="space-y-2.5">
                {copy.exploreLinks.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.href}
                      className="footer-link-item text-[14px] font-medium text-[#E5F3F5] hover:text-[#65C4CF]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Group 03 — Shop */}
            <nav aria-label={copy.groups.shop} className="min-w-0 space-y-4">
              <h3 className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#8AD1DA]">
                {copy.groups.shop}
              </h3>
              <ul className="space-y-2.5">
                {copy.shopLinks.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      data-testid={`footer-shop-${item.id}`}
                      onClick={() => handleShopAction(item.action)}
                      className="footer-link-item text-left text-[14px] font-medium text-[#E5F3F5] hover:text-[#FFFFFF] cursor-pointer"
                    >
                      {item.accent !== 'neutral' && (
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 shrink-0"
                          style={{
                            backgroundColor:
                              item.accent === 'calm' ? '#65C4CF' : '#F7B5AD',
                          }}
                        />
                      )}
                      <span>{item.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Group 04 — Verified Customer Support */}
            <div className="min-w-0 space-y-4">
              <h3 className="text-[11px] font-extrabold tracking-[0.16em] uppercase text-[#8AD1DA]">
                {copy.groups.support}
              </h3>
              <ul className="space-y-3">
                <li>
                  <a
                    href={HAPPIME_VERIFIED_BUSINESS.phoneHref}
                    data-testid="footer-support-phone"
                    className="footer-link-item text-[14px] font-semibold text-[#FFFFFF] hover:text-[#65C4CF] tabular-nums"
                  >
                    <Phone
                      className="w-3.5 h-3.5 text-[#65C4CF] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{HAPPIME_VERIFIED_BUSINESS.phoneDisplay}</span>
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    data-testid="footer-support-product-info"
                    onClick={() => onOpenProductInfo('pack-storage', activeFlavour)}
                    className="footer-link-item text-left text-[14px] font-medium text-[#E5F3F5] hover:text-[#65C4CF] cursor-pointer"
                  >
                    {copy.support.productInfoLink}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    data-testid="footer-support-faqs"
                    onClick={() => onOpenProductInfo('faqs', activeFlavour)}
                    className="footer-link-item text-left text-[14px] font-medium text-[#E5F3F5] hover:text-[#F7B5AD] cursor-pointer"
                  >
                    {copy.support.faqsLink}
                  </button>
                </li>
                {onOpenOrderTracking && (
                  <li>
                    <button
                      type="button"
                      data-testid="footer-track-order"
                      onClick={onOpenOrderTracking}
                      className="footer-link-item text-left text-[14px] font-medium text-[#E5F3F5] hover:text-[#65C4CF] cursor-pointer"
                    >
                      {language === 'hi' ? 'ऑर्डर ट्रैक करें / खाता' : 'Track Order & Account'}
                    </button>
                  </li>
                )}
                <li className="pt-1 flex items-start gap-2 text-[12.5px] leading-[1.55] text-[#B9DDE2]">
                  <MapPin
                    className="w-3.5 h-3.5 mt-0.5 text-[#F7B5AD] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{HAPPIME_VERIFIED_BUSINESS.addressLine}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Mobile-First Brand Intro + Accessible Navigation Accordions (< 680px container) */}
          <div className="footer-nav-mobile-stack gap-6">
            {/* Always-visible Brand Intro */}
            <div className="space-y-2">
              <p className="font-display font-extrabold text-[22px] tracking-[-0.025em] text-[#FFFFFF]">
                {copy.brandIntroHeading}
              </p>
              <p className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#65C4CF]">
                {copy.brandSignature}
              </p>
              <p className="text-[14px] leading-[1.6] text-[#C7E5EA]">
                {copy.brandIntroBody}
              </p>
            </div>

            {/* Accordion Group Stack: EXPLORE, SHOP, CUSTOMER SUPPORT */}
            <div className="divide-y divide-[#65C4CF]/18 border-y border-[#65C4CF]/18">
              {/* Mobile Accordion 1 — Explore */}
              <div>
                <button
                  type="button"
                  data-testid="footer-accordion-explore"
                  aria-expanded={openAccordions.explore}
                  aria-controls="footer-panel-explore"
                  onClick={() => toggleAccordion('explore')}
                  className="w-full min-h-[52px] py-3 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-[12px] font-extrabold tracking-[0.16em] uppercase text-[#FFFFFF]">
                    {copy.groups.explore}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8AD1DA] transition-transform duration-200 ${
                      openAccordions.explore ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id="footer-panel-explore"
                  className="grid transition-[grid-template-rows,opacity] duration-250"
                  style={{
                    gridTemplateRows: openAccordions.explore ? '1fr' : '0fr',
                    opacity: openAccordions.explore ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden">
                    <ul className="pb-4 space-y-1">
                      {copy.exploreLinks.map((link) => (
                        <li key={link.id}>
                          <a
                            href={link.href}
                            tabIndex={openAccordions.explore ? 0 : -1}
                            className="min-h-[44px] flex items-center text-[14.5px] font-medium text-[#E5F3F5] active:text-[#65C4CF]"
                          >
                            {link.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Mobile Accordion 2 — Shop (expanded by default for immediate shopping access) */}
              <div>
                <button
                  type="button"
                  data-testid="footer-accordion-shop"
                  aria-expanded={openAccordions.shop}
                  aria-controls="footer-panel-shop"
                  onClick={() => toggleAccordion('shop')}
                  className="w-full min-h-[52px] py-3 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-[12px] font-extrabold tracking-[0.16em] uppercase text-[#FFFFFF]">
                    {copy.groups.shop}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8AD1DA] transition-transform duration-200 ${
                      openAccordions.shop ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id="footer-panel-shop"
                  className="grid transition-[grid-template-rows,opacity] duration-250"
                  style={{
                    gridTemplateRows: openAccordions.shop ? '1fr' : '0fr',
                    opacity: openAccordions.shop ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden">
                    <ul className="pb-4 space-y-1">
                      {copy.shopLinks.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            tabIndex={openAccordions.shop ? 0 : -1}
                            onClick={() => handleShopAction(item.action)}
                            className="w-full min-h-[44px] flex items-center gap-2.5 text-left text-[14.5px] font-medium text-[#E5F3F5] cursor-pointer"
                          >
                            {item.accent !== 'neutral' && (
                              <span
                                aria-hidden="true"
                                className="w-2 h-2 shrink-0"
                                style={{
                                  backgroundColor:
                                    item.accent === 'calm'
                                      ? '#65C4CF'
                                      : '#F7B5AD',
                                }}
                              />
                            )}
                            <span>{item.label}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Mobile Accordion 3 — Customer Support */}
              <div>
                <button
                  type="button"
                  data-testid="footer-accordion-support"
                  aria-expanded={openAccordions.support}
                  aria-controls="footer-panel-support"
                  onClick={() => toggleAccordion('support')}
                  className="w-full min-h-[52px] py-3 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-[12px] font-extrabold tracking-[0.16em] uppercase text-[#FFFFFF]">
                    {copy.groups.support}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8AD1DA] transition-transform duration-200 ${
                      openAccordions.support ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  id="footer-panel-support"
                  className="grid transition-[grid-template-rows,opacity] duration-250"
                  style={{
                    gridTemplateRows: openAccordions.support ? '1fr' : '0fr',
                    opacity: openAccordions.support ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden">
                    <ul className="pb-4 space-y-1">
                      <li>
                        <a
                          href={HAPPIME_VERIFIED_BUSINESS.phoneHref}
                          tabIndex={openAccordions.support ? 0 : -1}
                          className="min-h-[44px] flex items-center gap-2.5 text-[14.5px] font-semibold text-[#FFFFFF] tabular-nums"
                        >
                          <Phone
                            className="w-4 h-4 text-[#65C4CF] shrink-0"
                            aria-hidden="true"
                          />
                          <span>{HAPPIME_VERIFIED_BUSINESS.phoneDisplay}</span>
                        </a>
                      </li>
                      <li>
                        <button
                          type="button"
                          tabIndex={openAccordions.support ? 0 : -1}
                          onClick={() =>
                            onOpenProductInfo('pack-storage', activeFlavour)
                          }
                          className="w-full min-h-[44px] flex items-center text-left text-[14.5px] font-medium text-[#E5F3F5] cursor-pointer"
                        >
                          {copy.support.productInfoLink}
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          tabIndex={openAccordions.support ? 0 : -1}
                          onClick={() => onOpenProductInfo('faqs', activeFlavour)}
                          className="w-full min-h-[44px] flex items-center text-left text-[14.5px] font-medium text-[#E5F3F5] cursor-pointer"
                        >
                          {copy.support.faqsLink}
                        </button>
                      </li>
                      {onOpenOrderTracking && (
                        <li>
                          <button
                            type="button"
                            tabIndex={openAccordions.support ? 0 : -1}
                            onClick={onOpenOrderTracking}
                            className="w-full min-h-[44px] flex items-center text-left text-[14.5px] font-medium text-[#E5F3F5] cursor-pointer"
                          >
                            {language === 'hi' ? 'ऑर्डर ट्रैक करें / खाता' : 'Track Order & Account'}
                          </button>
                        </li>
                      )}
                      <li className="pt-2 flex items-start gap-2 text-[13px] leading-[1.55] text-[#B9DDE2]">
                        <MapPin
                          className="w-4 h-4 mt-0.5 text-[#F7B5AD] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{HAPPIME_VERIFIED_BUSINESS.addressLine}</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================
            ZONE C — OVERSIZED SCROLL-REVEALED HAPPIME WORDMARK (100% Uncropped)
            ================================================================ */}
        <div
          ref={wordmarkStageRef}
          data-testid="footer-wordmark-stage"
          className="pt-8 pb-7 sm:pt-10 sm:pb-9 lg:pt-12 lg:pb-10"
        >
          {/* Local reveal mask — generous vertical breathing room ensures zero final clipping including descenders */}
          <div className="overflow-hidden py-2 sm:py-3">
            <p
              aria-hidden="true"
              data-testid="footer-wordmark-text"
              className="font-display font-extrabold normal-case text-center leading-[1.06] tracking-[0.02em] text-[#FFFFFF] whitespace-nowrap select-none"
              style={{
                fontSize: `${wordmarkFontPx}px`,
                textTransform: 'none',
                opacity: wordmarkVisible || reducedMotion ? 1 : 0,
                transform:
                  wordmarkVisible || reducedMotion
                    ? 'translate3d(0, 0, 0)'
                    : 'translate3d(0, 92%, 0)',
                transition: reducedMotion
                  ? 'none'
                  : `transform 760ms ${EASE_OUT_EXPO}, opacity 580ms ${EASE_OUT_EXPO}`,
              }}
            >
              {HAPPIME_VERIFIED_BUSINESS.brandName}
            </p>
          </div>

          {/* Subtle Dual-Colour Brand Signature Underline beneath the Wordmark */}
          <div className="mt-3 sm:mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div
              aria-hidden="true"
              className="h-[3px] w-full sm:max-w-[260px] grid grid-cols-2 overflow-hidden"
            >
              <div
                className="origin-left"
                style={{
                  backgroundColor: '#65C4CF',
                  transform:
                    wordmarkVisible || reducedMotion ? 'scaleX(1)' : 'scaleX(0)',
                  transition: reducedMotion
                    ? 'none'
                    : `transform 640ms ${EASE_OUT_EXPO} 200ms`,
                }}
              />
              <div
                className="origin-left"
                style={{
                  backgroundColor: '#F7B5AD',
                  transform:
                    wordmarkVisible || reducedMotion ? 'scaleX(1)' : 'scaleX(0)',
                  transition: reducedMotion
                    ? 'none'
                    : `transform 640ms ${EASE_OUT_EXPO} 300ms`,
                }}
              />
            </div>

            <p className="text-[11px] sm:text-xs font-bold tracking-[0.16em] uppercase text-[#C7E5EA]">
              {copy.brandSignature}
            </p>
          </div>
        </div>

        {/* ================================================================
            ZONE D — FINAL INFORMATION STRIP + BACK TO TOP
            ================================================================ */}
        <div
          data-testid="footer-zone-strip"
          className="pt-6 pb-[calc(var(--mobile-shell-bottom-height,128px)+24px)] sm:pt-7 lg:py-7 border-t border-[#65C4CF]/18 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-xs font-semibold text-[#E5F3F5]">
                © {HAPPIME_VERIFIED_BUSINESS.copyrightYear}{' '}
                {HAPPIME_VERIFIED_BUSINESS.brandName} · {copy.strip.countryCurrency}
              </p>
              <span aria-hidden="true" className="text-[#65C4CF]/35 text-xs select-none">
                ·
              </span>
              <a
                href="/admin/login"
                data-testid="footer-admin-login"
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#9AC5CC] hover:text-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#65C4CF] transition-colors duration-200 rounded-sm"
              >
                <Lock className="w-3 h-3 opacity-80" aria-hidden="true" />
                <span>Admin Login</span>
              </a>
            </div>
            {!HAPPIME_PRICING_CONFIG.pricingApproved && (
              <p className="text-[11.5px] leading-[1.5] text-[#8AD1DA]">
                {copy.strip.previewDisclosure}
              </p>
            )}
          </div>

          <button
            type="button"
            data-testid="footer-back-to-top"
            aria-label={copy.strip.backToTopAria}
            onClick={handleBackToTop}
            className="group self-start sm:self-auto min-h-[44px] px-4 py-2 inline-flex items-center gap-2 border border-[#195E6D] bg-[#073D49] hover:bg-[#FFFFFF] hover:text-[#052D36] hover:border-[#FFFFFF] text-[11.5px] font-bold tracking-[0.1em] uppercase text-[#E5F3F5] transition-colors duration-200 cursor-pointer shrink-0"
          >
            <span>{copy.strip.backToTop}</span>
            <ArrowUp
              className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </footer>
  );
}

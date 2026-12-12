import { useEffect, useRef } from 'react';
import { ArrowUpRight, MapPin, Phone, X } from 'lucide-react';
import {
  BRAND_INFO,
  FLAVOURS,
  FLAVOUR_LIST,
  type FlavourId,
} from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import type { StageSceneId } from '../utils/stageChoreography';
import { HAPPIME_VERIFIED_BUSINESS } from '../utils/footerConfig';

interface MobileNavigationProps {
  open: boolean;
  activeFlavour: FlavourId;
  activeScene?: StageSceneId;
  onSelectFlavour: (id: FlavourId) => void;
  onOpenProductDetails?: (id: FlavourId) => void;
  onClose: () => void;
}

export function MobileNavigation({
  open,
  activeFlavour,
  activeScene = 'hero',
  onSelectFlavour,
  onOpenProductDetails,
  onClose,
}: MobileNavigationProps) {
  const { language, setLanguage, locale } = useHappiMeLocale();
  const theme = FLAVOURS[activeFlavour].theme;
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const links: {
    index: string;
    label: string;
    href: string;
    scenes: StageSceneId[];
  }[] = [
    { index: '01', label: locale.nav.overview, href: '#hero', scenes: ['hero'] },
    { index: '02', label: locale.nav.story, href: '#story', scenes: ['story'] },
    {
      index: '03',
      label: locale.nav.discover,
      href: '#ingredients',
      scenes: ['ingredients'],
    },
    { index: '04', label: locale.nav.ritual, href: '#explorer', scenes: ['explorer'] },
    {
      index: '05',
      label: locale.nav.collection,
      href: '#collection',
      scenes: ['collection', 'finale'],
    },
    {
      index: '06',
      label: language === 'hi' ? 'अपना कॉम्बो बनाएं' : 'Build Your Happiness',
      href: '#pairing-builder',
      scenes: [],
    },
    {
      index: '07',
      label: locale.nav.ourStory,
      href: '#craftsmanship',
      scenes: ['craft'],
    },
  ];

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end lg:hidden"
      style={{ backgroundColor: 'rgba(5, 45, 54, 0.56)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
      data-testid="mobile-nav-drawer"
      onClick={onClose}
    >
      <div
        className="mobile-drawer-enter w-full max-w-[360px] h-full flex flex-col justify-between px-4 min-[375px]:px-5 sm:px-6 pt-[max(1.1rem,env(safe-area-inset-top))] pb-[max(1.4rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain chromatic-transition"
        style={{
          backgroundColor: theme.heroBg,
          color: theme.heroInk,
          borderLeft: `1px solid ${theme.heroRingBorder}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div
            className="flex items-center justify-between pb-3.5"
            style={{ borderBottom: `1px solid ${theme.heroRingBorder}` }}
          >
            <span
              className="font-display normal-case text-2xl font-extrabold tracking-[0.06em]"
              style={{ textTransform: 'none' }}
            >
              {BRAND_INFO.name}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label={locale.nav.closeMenuAria}
              className="w-11 h-11 inline-flex items-center justify-center cursor-pointer transition-opacity hover:opacity-75"
              style={{ border: `1.5px solid ${theme.heroRingBorder}` }}
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile links" className="mt-4 flex flex-col">
            {links.map((link) => {
              const isCurrent = link.scenes.includes(activeScene);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={onClose}
                  aria-current={isCurrent ? 'location' : undefined}
                  className="min-h-[46px] flex items-baseline justify-between gap-3 py-2 transition-opacity hover:opacity-75"
                  style={{
                    borderBottom: `1px solid ${theme.heroRingBorder}`,
                  }}
                >
                  <span className="font-display text-[1.45rem] min-[375px]:text-[1.6rem] font-bold leading-[1.15] tracking-[-0.02em]">
                    {link.label}
                  </span>
                  <span
                    className="text-[11px] font-bold tracking-[0.14em] uppercase tabular-nums shrink-0"
                    style={{
                      color: isCurrent ? theme.heroInk : theme.heroMuted,
                      opacity: isCurrent ? 1 : 0.72,
                    }}
                  >
                    {isCurrent ? locale.nav.viewing : link.index}
                  </span>
                </a>
              );
            })}
          </nav>

          {/* Direct Shop & Product Details Shortcuts */}
          <div className="mt-5 space-y-2">
            <p
              className="text-[11px] font-bold tracking-[0.14em] uppercase"
              style={{ color: theme.heroMuted }}
            >
              {locale.nav.activeProduct}
            </p>
            <div className="grid grid-cols-1 gap-2">
              {FLAVOUR_LIST.map((flavour) => {
                const selected = flavour.id === activeFlavour;
                const copy = locale.products[flavour.id];
                return (
                  <div
                    key={flavour.id}
                    className="flex items-stretch"
                    style={{
                      backgroundColor: selected
                        ? theme.heroCtaBg
                        : 'transparent',
                      color: selected ? theme.heroCtaFg : theme.heroInk,
                      border: `1.5px solid ${
                        selected ? theme.heroCtaBg : theme.heroRingBorder
                      }`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFlavour(flavour.id);
                        onClose();
                      }}
                      aria-pressed={selected}
                      data-testid={`mobile-nav-select-${flavour.id}`}
                      className="flex-1 min-h-[48px] px-3.5 flex items-center justify-between gap-2 text-left text-xs font-extrabold tracking-[0.05em] uppercase cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 shrink-0"
                          style={{
                            backgroundColor: flavour.theme.swatchHex,
                            border: `1px solid ${
                              selected ? theme.heroCtaFg : theme.heroInk
                            }`,
                          }}
                        />
                        <span className="leading-snug">{copy.name}</span>
                      </span>
                    </button>

                    {onOpenProductDetails && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectFlavour(flavour.id);
                          onOpenProductDetails(flavour.id);
                        }}
                        data-testid={`mobile-nav-details-${flavour.id}`}
                        aria-label={`View details for ${copy.name}`}
                        className="min-h-[48px] px-3 inline-flex items-center gap-1 text-[10.5px] font-extrabold tracking-[0.08em] uppercase cursor-pointer shrink-0 transition-opacity hover:opacity-75"
                        style={{
                          borderLeft: `1px solid ${
                            selected ? 'rgba(7, 61, 73, 0.18)' : theme.heroRingBorder
                          }`,
                        }}
                      >
                        <span>{locale.collection.specsButton}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div
          className="pt-4 mt-5 space-y-4"
          style={{ borderTop: `1px solid ${theme.heroRingBorder}` }}
        >
          {/* Language Switcher */}
          <div className="space-y-2">
            <p
              className="text-[11px] font-bold tracking-[0.14em] uppercase"
              style={{ color: theme.heroMuted }}
            >
              {locale.nav.languageLabel}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(['en', 'hi'] as const).map((code) => {
                const selected = language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    aria-pressed={selected}
                    className="min-h-[44px] px-3 text-xs font-bold tracking-[0.06em] cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.heroCtaBg : 'transparent',
                      color: selected ? theme.heroCtaFg : theme.heroInk,
                      border: `1.5px solid ${
                        selected ? theme.heroCtaBg : theme.heroRingBorder
                      }`,
                    }}
                  >
                    {code === 'en' ? 'English (EN)' : 'हिंदी (HI)'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Verified Customer Support */}
          <div
            className="pt-3 space-y-1.5"
            style={{ borderTop: `1px solid ${theme.heroRingBorder}` }}
          >
            <a
              href={HAPPIME_VERIFIED_BUSINESS.phoneHref}
              className="min-h-[44px] inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.06em] tabular-nums hover:opacity-80"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{HAPPIME_VERIFIED_BUSINESS.phoneDisplay}</span>
            </a>
            <p
              className="flex items-start gap-2 text-[11.5px] leading-[1.45]"
              style={{ color: theme.heroMuted, opacity: 0.9 }}
            >
              <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{HAPPIME_VERIFIED_BUSINESS.addressLine}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

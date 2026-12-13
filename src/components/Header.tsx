import { Menu, ShoppingBag } from 'lucide-react';
import { BRAND_INFO, type FlavourId } from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { getHeaderColorState, getThemeWorldId } from '../theme/happimeTheme';
import type { StageSceneId } from '../utils/stageChoreography';
import { BrandText } from './BrandText';

interface HeaderProps {
  activeFlavour: FlavourId;
  activeScene: StageSceneId;
  cartCount: number;
  scrolled: boolean;
  onOpenCart: () => void;
  onOpenMobileMenu: () => void;
}

export function Header({
  activeFlavour,
  activeScene,
  cartCount,
  scrolled,
  onOpenCart,
  onOpenMobileMenu,
}: HeaderProps) {
  const { locale } = useHappiMeLocale();
  const themeId = getThemeWorldId(activeFlavour);
  const colors = getHeaderColorState(activeScene, themeId, scrolled);

  const navItems: { label: string; href: string; scenes: StageSceneId[] }[] = [
    { label: locale.nav.story, href: '#story', scenes: ['story'] },
    { label: locale.nav.discover, href: '#ingredients', scenes: ['ingredients'] },
    { label: locale.nav.ritual, href: '#explorer', scenes: ['explorer'] },
    { label: locale.nav.collection, href: '#collection', scenes: ['collection'] },
    { label: locale.nav.ourStory, href: '#craftsmanship', scenes: ['craft'] },
  ];

  return (
    <header
      className="fixed top-0 inset-x-0 z-40 chromatic-transition safe-pt"
      style={{
        backgroundColor: colors.background,
        borderBottom: `1px solid ${colors.borderColor}`,
        color: colors.ink,
      }}
    >
      <div className="happime-container px-4 min-[375px]:px-5 sm:px-8 lg:px-10 h-[56px] sm:h-[62px] lg:h-[62px] flex items-center justify-between gap-2.5 sm:gap-4 lg:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#hero"
          className="font-display normal-case text-[1.32rem] min-[375px]:text-[1.42rem] sm:text-[1.58rem] lg:text-[1.38rem] font-extrabold tracking-[0.06em] whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
          style={{ textTransform: 'none' }}
          aria-label={`${BRAND_INFO.name} — Return to top`}
        >
          {BRAND_INFO.name}
        </a>

        {/* Zone 2: Minimal Single-Row Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 xl:gap-8"
        >
          {navItems.map((item) => {
            const active = item.scenes.includes(activeScene);
            return (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1.5 text-[12px] font-semibold tracking-[0.08em] uppercase whitespace-nowrap transition-opacity hover:opacity-100"
                style={{
                  color: active ? colors.ink : colors.mutedInk,
                }}
              >
                <BrandText text={item.label} />
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-[2px] transition-all duration-300"
                  style={{
                    backgroundColor: colors.activeUnderline,
                    opacity: active ? 1 : 0,
                  }}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Bag Action & Mobile Drawer Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            data-testid="header-cart-button"
            className="hm-btn-primary inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] lg:min-h-[40px] px-3.5 min-[390px]:px-4 sm:px-4.5 lg:px-4 rounded-full text-[12px] sm:text-[12.5px] lg:text-[11.5px] font-extrabold tracking-[0.07em] uppercase whitespace-nowrap chromatic-transition cursor-pointer"
            style={
              {
                '--hm-btn-bg': colors.ctaBg,
                '--hm-btn-fg': colors.ctaFg,
                '--hm-btn-hover-bg': colors.ctaBg,
                '--hm-btn-shadow': '0 10px 22px -14px rgba(5, 45, 54, 0.36)',
              } as React.CSSProperties
            }
            aria-label={`${locale.cart.title}, ${cartCount}`}
          >
            <ShoppingBag className="w-4 h-4 lg:w-3.5 lg:h-3.5 shrink-0" aria-hidden="true" />
            <span>{locale.nav.bag}</span>
            <span
              data-testid="header-cart-count"
              className="tabular-nums opacity-90"
            >
              ({cartCount})
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMobileMenu}
            data-testid="mobile-menu-button"
            className="hm-btn-icon lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-full cursor-pointer"
            style={
              {
                '--hm-icon-bg': 'transparent',
                '--hm-icon-fg': colors.ink,
                '--hm-icon-border': colors.menuBorderColor,
                '--hm-icon-hover-bg': 'rgba(255, 255, 255, 0.12)',
                '--hm-icon-hover-fg': colors.ink,
                '--hm-icon-hover-border': colors.ink,
              } as React.CSSProperties
            }
            aria-label={locale.nav.openMenuAria}
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}

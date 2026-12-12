import {
  FLAVOURS,
  FLAVOUR_LIST,
  type FlavourId,
} from '../data/products';

import { useHappiMeLocale } from '../data/languageContext';

interface FlavourSwitcherProps {
  activeFlavour: FlavourId;
  onSelect: (id: FlavourId) => void;
}

export function FlavourSwitcher({
  activeFlavour,
  onSelect,
}: FlavourSwitcherProps) {
  const { locale } = useHappiMeLocale();
  const activeProduct = FLAVOURS[activeFlavour];
  const theme = activeProduct.theme;
  const isCalm = theme.id === 'calm';

  const activeFillBg = isCalm ? '#FFFFFF' : '#632E36';
  const activeFillFg = isCalm ? '#073D49' : '#FFFFFF';
  const outlineBorder = isCalm
    ? 'rgba(255, 255, 255, 0.44)'
    : 'rgba(99, 46, 54, 0.36)';

  return (
    <div
      className="w-full lg:w-[292px] xl:w-[312px] space-y-2 sm:space-y-2.5 lg:space-y-2.5"
      role="region"
      aria-label={locale.hero.selectorRegionAria}
    >
      {/* Product Index Counter (01 / 02) */}
      <div className="flex items-center justify-between lg:justify-end">
        <span
          data-testid="flavour-counter"
          className="font-display text-xl min-[375px]:text-2xl sm:text-[1.65rem] lg:text-[1.35rem] xl:text-[1.45rem] font-extrabold tabular-nums leading-none tracking-[-0.02em]"
          style={{ color: theme.heroInk }}
        >
          {activeProduct.indexLabel}
          <span className="opacity-55 font-semibold"> / 02</span>
        </span>
      </div>

      {/* Two Clean Product Selection Tiles: 01 — Calm Bites | 02 — Period Bites */}
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:gap-2">
        {FLAVOUR_LIST.map((flavour) => {
          const isSelected = flavour.id === activeFlavour;
          return (
            <button
              key={flavour.id}
              type="button"
              onClick={() => onSelect(flavour.id)}
              aria-pressed={isSelected}
              data-testid={`flavour-switch-${flavour.id}`}
              className="min-h-[46px] sm:min-h-[48px] lg:min-h-[42px] xl:min-h-[44px] px-2 min-[360px]:px-3 sm:px-3.5 lg:px-3 py-2 lg:py-2 text-left transition-[background-color,color,border-color,opacity,transform] duration-200 hover:opacity-90 active:scale-[0.985] cursor-pointer flex items-center justify-center sm:justify-start whitespace-nowrap"
              style={{
                backgroundColor: isSelected ? activeFillBg : 'transparent',
                color: isSelected ? activeFillFg : theme.heroInk,
                border: `1.5px solid ${
                  isSelected ? activeFillBg : outlineBorder
                }`,
              }}
            >
              <span className="font-display text-[11.5px] min-[360px]:text-[12.5px] sm:text-[14px] lg:text-[12.5px] xl:text-[13px] font-bold tracking-[-0.01em] tabular-nums truncate">
                {flavour.indexLabel} — {flavour.shortName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

import {
  FLAVOURS,
  FLAVOUR_LIST,
  type FlavourId,
} from '../data/products';
import { useHappiMeLocale } from '../data/languageContext';
import { SoftMotionSegmentedControl } from './SoftMotionButton';

interface FlavourSwitcherProps {
  activeFlavour: FlavourId;
  reducedMotion?: boolean;
  onSelect: (id: FlavourId) => void;
}

export function FlavourSwitcher({
  activeFlavour,
  reducedMotion = false,
  onSelect,
}: FlavourSwitcherProps) {
  const { locale } = useHappiMeLocale();
  const activeProduct = FLAVOURS[activeFlavour];
  const theme = activeProduct.theme;
  const isCalm = theme.id === 'calm';

  const options = FLAVOUR_LIST.map((flavour) => ({
    id: flavour.id,
    testId: `flavour-switch-${flavour.id}`,
    label: (
      <span className="font-display text-[11.5px] min-[360px]:text-[12px] sm:text-[13px] lg:text-[12px] xl:text-[12.5px] font-bold tracking-[-0.01em] tabular-nums truncate">
        {flavour.indexLabel} — {flavour.shortName}
      </span>
    ),
  }));

  return (
    <div
      className="w-full lg:w-[308px] xl:w-[330px] space-y-2 sm:space-y-2.5"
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

      {/* Unified Rounded Segmented Control with Smooth Sliding Active Pill */}
      <SoftMotionSegmentedControl
        options={options}
        value={activeFlavour}
        onChange={onSelect}
        surface={isCalm ? 'calm-surface' : 'period-surface'}
        ariaLabel={locale.hero.selectorRegionAria}
        reducedMotion={reducedMotion}
        size="md"
        fullWidth
      />
    </div>
  );
}

import { forwardRef, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, Check, Minus, Plus } from 'lucide-react';
import {
  SOFT_MOTION_EASE,
  clampStepperQuantity,
  computeSegmentedPillGeometry,
  getSoftMotionPalette,
  type ButtonSurfaceContext,
} from '../utils/softMotionButtons';

export interface SoftMotionPrimaryButtonProps {
  children: ReactNode;
  surface: ButtonSurfaceContext;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  added?: boolean;
  withArrowChip?: boolean;
  showArrow?: boolean;
  fullWidth?: boolean;
  size?: 'md' | 'lg';
  className?: string;
  testId?: string;
  ariaLabel?: string;
  title?: string;
  leadingIcon?: ReactNode;
  chipBgOverride?: string;
  chipFgOverride?: string;
  bgOverride?: string;
  fgOverride?: string;
  hoverBgOverride?: string;
}

/**
 * Signature capsule-rounded primary & purchase button with optional
 * integrated circular arrow chip, restrained hover elevation, directional
 * arrow glide, and tactile press compression.
 */
export const SoftMotionPrimaryButton = forwardRef<
  HTMLButtonElement,
  SoftMotionPrimaryButtonProps
>(function SoftMotionPrimaryButton(
  {
    children,
    surface,
    onClick,
    href,
    disabled = false,
    added = false,
    withArrowChip = true,
    showArrow = true,
    fullWidth = false,
    size = 'lg',
    className = '',
    testId,
    ariaLabel,
    title,
    leadingIcon,
    chipBgOverride,
    chipFgOverride,
    bgOverride,
    fgOverride,
    hoverBgOverride,
  },
  ref,
) {
  const palette = getSoftMotionPalette(surface);
  const bg = bgOverride ?? palette.primaryBg;
  const fg = fgOverride ?? palette.primaryFg;
  const hoverBg = hoverBgOverride ?? palette.primaryHoverBg;
  const chipBg = chipBgOverride ?? palette.primaryArrowChipBg;
  const chipFg = chipFgOverride ?? palette.primaryArrowChipFg;

  const sizeClasses =
    size === 'md'
      ? withArrowChip && showArrow
        ? 'min-h-[46px] pl-5 pr-2 py-1.5 text-[12px] gap-3'
        : 'min-h-[46px] px-6 py-2.5 text-[12px] gap-2'
      : withArrowChip && showArrow
        ? 'min-h-[52px] pl-6 pr-2 py-2 text-[12px] sm:text-[13px] gap-3.5'
        : 'min-h-[52px] px-7 py-3 text-[12px] sm:text-[13px] gap-2.5';

  const chipSizeClass = size === 'md' ? 'w-8 h-8' : 'w-9 h-9 sm:w-10 sm:h-10';

  const sharedClasses = `hm-btn-primary group ${
    fullWidth ? 'w-full justify-between' : 'justify-center'
  } inline-flex items-center rounded-full font-extrabold tracking-[0.08em] uppercase whitespace-nowrap select-none tabular-nums cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-3 ${sizeClasses} ${className}`;

  const sharedStyle = {
    '--hm-btn-bg': bg,
    '--hm-btn-fg': fg,
    '--hm-btn-hover-bg': hoverBg,
    '--hm-btn-shadow': palette.primaryShadow,
    outlineColor: palette.focusRing,
  } as CSSProperties;

  const content = (
    <>
      <span className="inline-flex items-center gap-2 min-w-0">
        {added ? (
          <Check
            className="hm-check-pop w-4 h-4 shrink-0"
            strokeWidth={2.5}
            aria-hidden="true"
          />
        ) : leadingIcon ? (
          <span className="inline-flex items-center shrink-0" aria-hidden="true">
            {leadingIcon}
          </span>
        ) : null}
        <span className="leading-tight truncate">{children}</span>
      </span>

      {showArrow &&
        (withArrowChip ? (
          <span
            aria-hidden="true"
            className={`hm-arrow-chip ${chipSizeClass} rounded-full inline-flex items-center justify-center shrink-0`}
            style={{ backgroundColor: chipBg, color: chipFg }}
          >
            {added ? (
              <Check
                className="hm-check-pop w-4 h-4"
                strokeWidth={2.5}
              />
            ) : (
              <ArrowRight className="hm-arrow-glide-right w-4 h-4" />
            )}
          </span>
        ) : (
          <ArrowRight
            className="hm-arrow-glide-right w-4 h-4 shrink-0"
            aria-hidden="true"
          />
        ))}
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        data-testid={testId}
        aria-label={ariaLabel}
        title={title}
        className={sharedClasses}
        style={sharedStyle}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      data-testid={testId}
      aria-label={ariaLabel}
      title={title}
      className={sharedClasses}
      style={sharedStyle}
    >
      {content}
    </button>
  );
});

export interface SoftMotionSecondaryButtonProps {
  children: ReactNode;
  surface: ButtonSurfaceContext;
  onClick?: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
  showArrow?: boolean;
  leadingIcon?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  testId?: string;
  ariaLabel?: string;
  bgOverride?: string;
  fgOverride?: string;
  borderOverride?: string;
  fillBgOverride?: string;
  fillFgOverride?: string;
}

/**
 * Refined capsule-rounded secondary button featuring a directional
 * left-to-right background fill sweep on hover while keeping button
 * dimensions and contrast rock-solid.
 */
export function SoftMotionSecondaryButton({
  children,
  surface,
  onClick,
  disabled = false,
  fullWidth = false,
  showArrow = false,
  leadingIcon,
  size = 'md',
  className = '',
  testId,
  ariaLabel,
  bgOverride,
  fgOverride,
  borderOverride,
  fillBgOverride,
  fillFgOverride,
}: SoftMotionSecondaryButtonProps) {
  const palette = getSoftMotionPalette(surface);

  const sizeClasses =
    size === 'sm'
      ? 'min-h-[42px] px-4 py-2 text-[11.5px] gap-1.5'
      : size === 'lg'
        ? 'min-h-[50px] px-6 py-3 text-[12px] sm:text-[12.5px] gap-2'
        : 'min-h-[46px] px-5 py-2.5 text-[11.5px] sm:text-[12px] gap-2';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-disabled={disabled || undefined}
      data-testid={testId}
      aria-label={ariaLabel}
      className={`hm-btn-secondary-fill group relative overflow-hidden ${
        fullWidth ? 'w-full' : ''
      } inline-flex items-center justify-center rounded-full font-extrabold tracking-[0.08em] uppercase whitespace-nowrap select-none cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 ${sizeClasses} ${className}`}
      style={
        {
          '--hm-sec-bg': bgOverride ?? palette.secondaryBg,
          '--hm-sec-fg': fgOverride ?? palette.secondaryFg,
          '--hm-sec-border': borderOverride ?? palette.secondaryBorder,
          '--hm-sec-fill-bg': fillBgOverride ?? palette.secondaryFillBg,
          '--hm-sec-fill-fg': fillFgOverride ?? palette.secondaryFillFg,
          outlineColor: palette.focusRing,
        } as CSSProperties
      }
    >
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {leadingIcon && (
          <span className="inline-flex items-center shrink-0" aria-hidden="true">
            {leadingIcon}
          </span>
        )}
        <span>{children}</span>
        {showArrow && (
          <ArrowRight
            className="hm-arrow-glide-right w-3.5 h-3.5 shrink-0"
            aria-hidden="true"
          />
        )}
      </span>
    </button>
  );
}

export interface SoftMotionIconButtonProps {
  children: ReactNode;
  surface: ButtonSurfaceContext;
  onClick?: () => void;
  ariaLabel: string;
  direction?: 'left' | 'right' | 'up' | 'down' | 'none';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  testId?: string;
  disabled?: boolean;
  bgOverride?: string;
  fgOverride?: string;
  borderOverride?: string;
  hoverBgOverride?: string;
  hoverFgOverride?: string;
  hoverBorderOverride?: string;
}

/**
 * Circular rounded icon button (Close, Back, Menu, Remove, Navigation)
 * with directional inner-icon glide and tactile press compression.
 */
export const SoftMotionIconButton = forwardRef<
  HTMLButtonElement,
  SoftMotionIconButtonProps
>(function SoftMotionIconButton(
  {
    children,
    surface,
    onClick,
    ariaLabel,
    direction = 'none',
    size = 'md',
    className = '',
    testId,
    disabled = false,
    bgOverride,
    fgOverride,
    borderOverride,
    hoverBgOverride,
    hoverFgOverride,
    hoverBorderOverride,
  },
  ref,
) {
  const palette = getSoftMotionPalette(surface);
  const sizeClass =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-12 h-12' : 'w-11 h-11';
  const glideClass =
    direction === 'left'
      ? 'hm-arrow-glide-left'
      : direction === 'right'
        ? 'hm-arrow-glide-right'
        : direction === 'up'
          ? 'hm-arrow-glide-up'
          : direction === 'down'
            ? 'hm-arrow-glide-down'
            : '';

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      data-testid={testId}
      className={`hm-btn-icon group inline-flex items-center justify-center rounded-full shrink-0 cursor-pointer select-none disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 ${sizeClass} ${className}`}
      style={
        {
          '--hm-icon-bg': bgOverride ?? palette.iconBg,
          '--hm-icon-fg': fgOverride ?? palette.iconFg,
          '--hm-icon-border': borderOverride ?? palette.iconBorder,
          '--hm-icon-hover-bg': hoverBgOverride ?? palette.iconHoverBg,
          '--hm-icon-hover-fg': hoverFgOverride ?? palette.iconHoverFg,
          '--hm-icon-hover-border': hoverBorderOverride ?? palette.iconHoverBorder,
          outlineColor: palette.focusRing,
        } as CSSProperties
      }
    >
      <span className={`inline-flex items-center justify-center ${glideClass}`}>
        {children}
      </span>
    </button>
  );
});

export interface SegmentedOption<T extends string> {
  readonly id: T;
  readonly label: ReactNode;
  readonly ariaLabel?: string;
  readonly testId?: string;
  readonly activePillBg?: string;
  readonly activePillFg?: string;
}

export interface SoftMotionSegmentedControlProps<T extends string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  surface: ButtonSurfaceContext;
  ariaLabel: string;
  role?: 'group' | 'tablist' | 'radiogroup';
  reducedMotion?: boolean;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
  testId?: string;
}

/**
 * Unified capsule-rounded segmented selector with GPU-composited sliding
 * active-selection pill (transform: translate3d, 0px layout shift).
 */
export function SoftMotionSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  surface,
  ariaLabel,
  role = 'group',
  reducedMotion = false,
  size = 'md',
  fullWidth = true,
  className = '',
  testId,
}: SoftMotionSegmentedControlProps<T>) {
  const palette = getSoftMotionPalette(surface);
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  );
  const activeOption = options[activeIndex];
  const pill = computeSegmentedPillGeometry(activeIndex, options.length, 4);

  const pillBg = activeOption?.activePillBg ?? palette.segmentedPillBg;
  const pillFg = activeOption?.activePillFg ?? palette.segmentedPillFg;

  const itemHeightClass =
    size === 'sm'
      ? 'min-h-[38px] px-3.5 py-1.5 text-[11.5px]'
      : 'min-h-[44px] px-3.5 sm:px-4 py-2 text-[12px] sm:text-[12.5px]';

  return (
    <div
      role={role}
      aria-label={ariaLabel}
      data-testid={testId}
      className={`relative grid p-1 rounded-full select-none ${
        fullWidth ? 'w-full' : 'inline-grid'
      } ${className}`}
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        backgroundColor: palette.segmentedTrackBg,
        border: `1px solid ${palette.segmentedTrackBorder}`,
      }}
    >
      {/* Smooth GPU-composited sliding active pill */}
      <div
        aria-hidden="true"
        className="hm-segmented-pill pointer-events-none absolute top-1 bottom-1 left-1 rounded-full"
        style={{
          width: pill.widthCalc,
          backgroundColor: pillBg,
          boxShadow: palette.segmentedPillShadow,
          transform: pill.transform,
          transition: reducedMotion
            ? 'none'
            : `transform 300ms ${SOFT_MOTION_EASE}, background-color 280ms ${SOFT_MOTION_EASE}`,
        }}
      />

      {options.map((option) => {
        const selected = option.id === value;
        const itemRole =
          role === 'tablist'
            ? 'tab'
            : role === 'radiogroup'
              ? 'radio'
              : undefined;

        return (
          <button
            key={option.id}
            type="button"
            role={itemRole}
            aria-pressed={itemRole ? undefined : selected}
            aria-selected={role === 'tablist' ? selected : undefined}
            aria-checked={role === 'radiogroup' ? selected : undefined}
            aria-label={option.ariaLabel}
            data-testid={option.testId}
            onClick={() => onChange(option.id)}
            className={`relative z-10 rounded-full inline-flex items-center justify-center font-bold tracking-[0.02em] whitespace-nowrap cursor-pointer transition-colors duration-200 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 ${itemHeightClass}`}
            style={{
              color: selected ? pillFg : palette.segmentedInactiveFg,
              outlineColor: palette.focusRing,
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export interface SoftMotionQuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  surface: ButtonSurfaceContext;
  size?: 'sm' | 'md';
  onChange: (nextValue: number) => void;
  decreaseAriaLabel: string;
  increaseAriaLabel: string;
  minusTestId?: string;
  valueTestId?: string;
  plusTestId?: string;
  className?: string;
  allowZeroDecrease?: boolean;
}

/**
 * Unified capsule-rounded quantity control (`Minus | Quantity | Plus`)
 * with circular tactile hit areas, tabular vertical tick animation on change,
 * and immediate calculation feedback.
 */
export function SoftMotionQuantityStepper({
  value,
  min = 1,
  max = 12,
  disabled = false,
  surface,
  size = 'md',
  onChange,
  decreaseAriaLabel,
  increaseAriaLabel,
  minusTestId,
  valueTestId,
  plusTestId,
  className = '',
  allowZeroDecrease = false,
}: SoftMotionQuantityStepperProps) {
  const palette = getSoftMotionPalette(surface);
  const clamped = clampStepperQuantity(value, allowZeroDecrease ? 0 : min, max);
  const canMinus = !disabled && (allowZeroDecrease ? value > 0 : clamped.canDecrease);
  const canPlus = !disabled && clamped.canIncrease;

  const btnSizeClass = size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';
  const countWidthClass = size === 'sm' ? 'min-w-[28px] text-[13px]' : 'min-w-[34px] text-[15px]';

  return (
    <div
      className={`inline-flex items-center rounded-full p-1 shrink-0 select-none ${className}`}
      style={{
        backgroundColor: palette.stepperTrackBg,
        border: `1px solid ${palette.stepperTrackBorder}`,
        opacity: disabled ? 0.52 : 1,
      }}
    >
      <button
        type="button"
        data-testid={minusTestId}
        disabled={!canMinus}
        onClick={() => onChange(Math.max(allowZeroDecrease ? 0 : min, value - 1))}
        aria-label={decreaseAriaLabel}
        className={`hm-stepper-btn ${btnSizeClass} rounded-full inline-flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-1`}
        style={
          {
            color: palette.stepperFg,
            '--hm-stepper-hover': palette.stepperBtnHoverBg,
            outlineColor: palette.focusRing,
          } as CSSProperties
        }
      >
        <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
      </button>

      <span
        key={value}
        data-testid={valueTestId}
        aria-live="polite"
        className={`${countWidthClass} text-center font-display font-extrabold tabular-nums hm-qty-tick`}
        style={{ color: palette.stepperFg }}
      >
        {value}
      </span>

      <button
        type="button"
        data-testid={plusTestId}
        disabled={!canPlus}
        onClick={() => onChange(Math.min(max, value + 1))}
        aria-label={increaseAriaLabel}
        className={`hm-stepper-btn ${btnSizeClass} rounded-full inline-flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-1`}
        style={
          {
            color: palette.stepperFg,
            '--hm-stepper-hover': palette.stepperBtnHoverBg,
            outlineColor: palette.focusRing,
          } as CSSProperties
        }
      >
        <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
      </button>
    </div>
  );
}

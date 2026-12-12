import {
  getActivePairingPresetId,
  HAPPIME_PAIRING_PRESETS,
  type PairingPreset,
} from './collectionChoreography';

type PairingPresetId = PairingPreset['id'];
import {
  calculateBundleTotalPaise,
  calculateLineTotalPaise,
  formatPricePaise,
  PRICE_COMING_SOON_LABEL,
} from './pricing';

export const MIN_PAIRING_QTY = 0;
export const MAX_PAIRING_QTY = 12;
export const MAX_PREVIEW_JARS_PER_PRODUCT = 3;

export interface PairingSelectionState {
  calmQty: number;
  periodQty: number;
  totalPacks: number;
  activePresetId: PairingPresetId | null;
  isCustomCombination: boolean;
  isEmpty: boolean;
  calmSubtotalPaise: number | null;
  periodSubtotalPaise: number | null;
  combinedTotalPaise: number | null;
  calmSubtotalDisplay: string;
  periodSubtotalDisplay: string;
  combinedTotalDisplay: string;
}

export interface PreviewJarSlot {
  id: string;
  flavourId: 'bergamot' | 'fig';
  overflowCount: number;
}

export function clampPairingQuantity(value: number): number {
  if (!Number.isFinite(value)) return MIN_PAIRING_QTY;
  return Math.max(MIN_PAIRING_QTY, Math.min(MAX_PAIRING_QTY, Math.floor(value)));
}

/**
 * Computes authoritative live state for THE HAPPIME PAIRING bundle builder
 * using centralized integer-paise INR pricing with zero floating-point drift.
 */
export function computePairingSelectionState(
  rawCalmQty: number,
  rawPeriodQty: number,
): PairingSelectionState {
  const calmQty = clampPairingQuantity(rawCalmQty);
  const periodQty = clampPairingQuantity(rawPeriodQty);
  const totalPacks = calmQty + periodQty;
  const activePresetId = getActivePairingPresetId(calmQty, periodQty);
  const isEmpty = totalPacks === 0;
  const isCustomCombination = !isEmpty && activePresetId === null;

  const calmSubtotalPaise = calculateLineTotalPaise('bergamot', calmQty);
  const periodSubtotalPaise = calculateLineTotalPaise('fig', periodQty);
  const combinedTotalPaise = calculateBundleTotalPaise(calmQty, periodQty);

  return {
    calmQty,
    periodQty,
    totalPacks,
    activePresetId,
    isCustomCombination,
    isEmpty,
    calmSubtotalPaise,
    periodSubtotalPaise,
    combinedTotalPaise,
    calmSubtotalDisplay:
      calmSubtotalPaise === null
        ? PRICE_COMING_SOON_LABEL
        : formatPricePaise(calmSubtotalPaise),
    periodSubtotalDisplay:
      periodSubtotalPaise === null
        ? PRICE_COMING_SOON_LABEL
        : formatPricePaise(periodSubtotalPaise),
    combinedTotalDisplay:
      combinedTotalPaise === null
        ? PRICE_COMING_SOON_LABEL
        : formatPricePaise(combinedTotalPaise),
  };
}

/**
 * Computes exact live INR price for each recommended preset from central pricing config.
 */
export function getEnrichedPairingPresets() {
  return HAPPIME_PAIRING_PRESETS.map((preset) => {
    const totalPaise = calculateBundleTotalPaise(
      preset.bergamotQty,
      preset.figQty,
    );
    return {
      ...preset,
      totalPacks: preset.bergamotQty + preset.figQty,
      totalPaise,
      totalDisplay:
        totalPaise === null
          ? PRICE_COMING_SOON_LABEL
          : formatPricePaise(totalPaise),
    };
  });
}

/**
 * Builds a lightweight, visually balanced miniature jar lineup for the live preview.
 * Displays up to MAX_PREVIEW_JARS_PER_PRODUCT jars per flavour, attaching an exact
 * overflow count (+N) on the last jar of that flavour when quantities exceed 3.
 */
export function buildPairingPreviewSlots(
  rawCalmQty: number,
  rawPeriodQty: number,
): PreviewJarSlot[] {
  const calmQty = clampPairingQuantity(rawCalmQty);
  const periodQty = clampPairingQuantity(rawPeriodQty);
  const slots: PreviewJarSlot[] = [];

  const visibleCalm = Math.min(MAX_PREVIEW_JARS_PER_PRODUCT, calmQty);
  const extraCalm = Math.max(0, calmQty - visibleCalm);
  for (let i = 0; i < visibleCalm; i += 1) {
    slots.push({
      id: `bergamot-${i}`,
      flavourId: 'bergamot',
      overflowCount: i === visibleCalm - 1 ? extraCalm : 0,
    });
  }

  const visiblePeriod = Math.min(MAX_PREVIEW_JARS_PER_PRODUCT, periodQty);
  const extraPeriod = Math.max(0, periodQty - visiblePeriod);
  for (let i = 0; i < visiblePeriod; i += 1) {
    slots.push({
      id: `fig-${i}`,
      flavourId: 'fig',
      overflowCount: i === visiblePeriod - 1 ? extraPeriod : 0,
    });
  }

  return slots;
}

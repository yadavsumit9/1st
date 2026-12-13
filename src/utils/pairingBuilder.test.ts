import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PAIRING_QTY,
  MIN_PAIRING_QTY,
  buildPairingPreviewSlots,
  clampPairingQuantity,
  computePairingSelectionState,
  getEnrichedPairingPresets,
} from './pairingBuilder';

test('presets compute exact INR totals matching central pricing config', () => {
  const presets = getEnrichedPairingPresets();
  assert.equal(presets.length, 3);

  const duo = presets.find((p) => p.id === 'duo');
  const trio = presets.find((p) => p.id === 'calm-focus');
  const fourPack = presets.find((p) => p.id === 'share');

  assert.equal(duo?.totalDisplay, '₹2,698');
  assert.equal(trio?.totalDisplay, '₹3,897');
  assert.equal(fourPack?.totalDisplay, '₹5,396');
});

test('selection state detects preset matches, custom combinations, and empty state accurately', () => {
  const duo = computePairingSelectionState(1, 1);
  assert.equal(duo.activePresetId, 'duo');
  assert.equal(duo.isCustomCombination, false);
  assert.equal(duo.isEmpty, false);
  assert.equal(duo.totalPacks, 2);
  assert.equal(duo.calmSubtotalDisplay, '₹1,199');
  assert.equal(duo.periodSubtotalDisplay, '₹1,499');
  assert.equal(duo.combinedTotalDisplay, '₹2,698');

  const custom = computePairingSelectionState(3, 1);
  assert.equal(custom.activePresetId, null);
  assert.equal(custom.isCustomCombination, true);
  assert.equal(custom.totalPacks, 4);
  assert.equal(custom.calmSubtotalDisplay, '₹3,597');
  assert.equal(custom.periodSubtotalDisplay, '₹1,499');
  assert.equal(custom.combinedTotalDisplay, '₹5,096');

  const empty = computePairingSelectionState(0, 0);
  assert.equal(empty.isEmpty, true);
  assert.equal(empty.isCustomCombination, false);
  assert.equal(empty.activePresetId, null);
  assert.equal(empty.combinedTotalDisplay, '₹0');
});

test('quantity clamping enforces min/max boundaries safely', () => {
  assert.equal(clampPairingQuantity(-5), MIN_PAIRING_QTY);
  assert.equal(clampPairingQuantity(99), MAX_PAIRING_QTY);
  assert.equal(clampPairingQuantity(2.9), 2);
  assert.equal(clampPairingQuantity(Number.NaN), 0);
});

test('preview jar slots stay lightweight for large quantities with exact overflow counters', () => {
  const small = buildPairingPreviewSlots(2, 1);
  assert.equal(small.length, 3);
  assert.ok(small.every((s) => s.overflowCount === 0));

  const large = buildPairingPreviewSlots(7, 5);
  assert.equal(large.length, 6);
  const calmSlots = large.filter((s) => s.flavourId === 'bergamot');
  const periodSlots = large.filter((s) => s.flavourId === 'fig');
  assert.equal(calmSlots.length, 3);
  assert.equal(calmSlots[2].overflowCount, 4);
  assert.equal(periodSlots.length, 3);
  assert.equal(periodSlots[2].overflowCount, 2);
});

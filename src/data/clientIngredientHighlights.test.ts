import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_INGREDIENT_CONTENT_MODE,
  CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS,
  VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS,
  getAuthoritativeIngredientHighlights,
} from './clientIngredientHighlights';
import { getProductHighlights } from './happimeContent';
import { FLAVOURS } from './products';
import { getProductExperienceContent } from '../utils/productExperienceData';

describe('clientIngredientHighlights — exact verbatim client handwritten content & cross-site sync', () => {
  it('stores Happy Calm Bites (bergamot) exact 4 handwritten highlights verbatim in order', () => {
    const calm = CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.bergamot;
    assert.equal(calm.length, 4);

    assert.deepEqual(
      calm.map(({ number, slot, marker, title, description }) => ({
        number,
        slot,
        marker,
        title,
        description,
      })),
      [
        {
          number: '01',
          slot: 'upper-left',
          marker: 'cocoa',
          title: 'Dark-chocolate - cocoa',
          description:
            'rich in polyphenols and minerals which support brain function.',
        },
        {
          number: '02',
          slot: 'lower-left',
          marker: 'magnesium',
          title: 'Blended Magnesium',
          description:
            'Mg helps to calm overactive nerve signaling & protects brain cells from overstimulation',
        },
        {
          number: '03',
          slot: 'upper-right',
          marker: 'calcium',
          title: 'Blended Calcium',
          description: 'helps to control nerve excitability.',
        },
        {
          number: '04',
          slot: 'lower-right',
          marker: 'electrolytes',
          title: 'Blended Sodium & Potassium',
          description: 'Generates & relets nerve signals in brain.',
        },
      ],
    );

    // Transcription note must flag ambiguous handwritten word "relets"
    assert.ok(
      calm[3].transcriptionFlag?.includes('relets') &&
        calm[3].transcriptionFlag?.includes('relays'),
    );
  });

  it('stores Happy Period Bites (fig) exact 4 handwritten highlights verbatim in order', () => {
    const period = CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.fig;
    assert.equal(period.length, 4);

    assert.deepEqual(
      period.map(({ number, slot, marker, title, description }) => ({
        number,
        slot,
        marker,
        title,
        description,
      })),
      [
        {
          number: '01',
          slot: 'upper-left',
          marker: 'cocoa',
          title: 'Dark chocolate',
          description:
            'helps in muscle relaxation, reduce inflammation & circulation',
        },
        {
          number: '02',
          slot: 'lower-left',
          marker: 'magnesium',
          title: 'Blended Magnesium',
          description:
            'helps to relax uterine muscles, easing premenstrual symptoms.',
        },
        {
          number: '03',
          slot: 'upper-right',
          marker: 'electrolytes',
          title: 'Blended Sodium & Potassium',
          description:
            'Helps to regulate uterine contractions and relaxations & hormone signaling.',
        },
        {
          number: '04',
          slot: 'lower-right',
          marker: 'iron',
          title: 'Blended Iron',
          description:
            'Helps to maintain cycle regularity and hormone balance.',
        },
      ],
    );
  });

  it('keeps Calcium strictly isolated to Calm Bites and Iron strictly isolated to Period Bites', () => {
    const calmText = JSON.stringify(
      CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.bergamot,
    ).toLowerCase();
    const periodText = JSON.stringify(
      CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS.fig,
    ).toLowerCase();

    assert.ok(calmText.includes('calcium'));
    assert.equal(/\biron\b/.test(calmText), false);

    assert.ok(periodText.includes('iron'));
    assert.equal(/\bcalcium\b/.test(periodText), false);
  });

  it('retains verified public highlights alongside active client-review content', () => {
    assert.equal(ACTIVE_INGREDIENT_CONTENT_MODE, 'client-review');
    assert.equal(VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS.bergamot.length, 4);
    assert.equal(VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS.fig.length, 4);
    assert.notEqual(
      getAuthoritativeIngredientHighlights('bergamot', 'client-review')[0]
        .description,
      getAuthoritativeIngredientHighlights('bergamot', 'verified-public')[0]
        .description,
    );
  });

  it('synchronizes the exact same authoritative highlights across homepage discovery, FLAVOURS, and both PDPs', () => {
    for (const id of ['bergamot', 'fig'] as const) {
      const source = getAuthoritativeIngredientHighlights(id);
      const discovery = getProductHighlights(id, 'en');
      const pdp = getProductExperienceContent(id).ingredients;
      const productModel = FLAVOURS[id].ingredients;

      assert.deepEqual(
        discovery.map((h) => [h.number, h.slot, h.title, h.description]),
        source.map((h) => [h.number, h.slot, h.title, h.description]),
      );

      assert.deepEqual(
        pdp.map((h) => [h.index, h.title, h.description]),
        source.map((h) => [h.number, h.title, h.description]),
      );

      assert.deepEqual(
        productModel.map((h) => [h.name, h.description]),
        source.map((h) => [h.title, h.description]),
      );
    }
  });
});

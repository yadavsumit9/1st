import type { FlavourId } from './products';

export type IngredientHighlightSlot =
  | 'upper-left'
  | 'lower-left'
  | 'upper-right'
  | 'lower-right';

export type IngredientHighlightMarker =
  | 'cocoa'
  | 'magnesium'
  | 'calcium'
  | 'electrolytes'
  | 'iron';

export type IngredientContentMode = 'client-review' | 'verified-public';

export interface AuthoritativeIngredientHighlight {
  readonly id: string;
  readonly number: '01' | '02' | '03' | '04';
  readonly slot: IngredientHighlightSlot;
  readonly marker: IngredientHighlightMarker;
  readonly title: string;
  readonly description: string;
  /** Internal review metadata only — never displayed as customer-facing copy */
  readonly transcriptionFlag?: string;
}

export type ProductIngredientHighlightTuple = readonly [
  AuthoritativeIngredientHighlight,
  AuthoritativeIngredientHighlight,
  AuthoritativeIngredientHighlight,
  AuthoritativeIngredientHighlight,
];

/**
 * Active ingredient highlight mode for the website.
 * - 'client-review': displays the exact client-supplied handwritten ingredient wording
 *   for internal client review & approval across all synchronized display locations.
 * - 'verified-public': retains the prior neutral verified-public highlights until
 *   formulation substantiation, food-advertising, and regulatory review are completed.
 */
export const ACTIVE_INGREDIENT_CONTENT_MODE: IngredientContentMode =
  'client-review';

/**
 * AUTHORITATIVE CLIENT-SUPPLIED HANDWRITTEN INGREDIENT CONTENT (CLIENT-REVIEW VERSION)
 *
 * Word-for-word transcription of the client's handwritten notes.
 * Do not rewrite, summarize, shorten, paraphrase, reorder, or alter grammar
 * without explicit client approval.
 *
 * Publication note: contains proposed physiological / health-related statements
 * that require formulation verification, scientific substantiation, and applicable
 * food-advertising / FSSAI regulatory review prior to public commercial launch.
 */
export const CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS: Record<
  FlavourId,
  ProductIngredientHighlightTuple
> = {
  bergamot: [
    {
      id: 'calm-dark-chocolate',
      number: '01',
      slot: 'upper-left',
      marker: 'cocoa',
      title: 'Dark-chocolate - cocoa',
      description:
        'rich in polyphenols and minerals which support brain function.',
    },
    {
      id: 'calm-blended-magnesium',
      number: '02',
      slot: 'lower-left',
      marker: 'magnesium',
      title: 'Blended Magnesium',
      description:
        'Mg helps to calm overactive nerve signaling & protects brain cells from overstimulation',
    },
    {
      id: 'calm-blended-calcium',
      number: '03',
      slot: 'upper-right',
      marker: 'calcium',
      title: 'Blended Calcium',
      description: 'helps to control nerve excitability.',
    },
    {
      id: 'calm-sodium-potassium',
      number: '04',
      slot: 'lower-right',
      marker: 'electrolytes',
      title: 'Blended Sodium & Potassium',
      description: 'Generates & relets nerve signals in brain.',
      transcriptionFlag:
        'Handwritten word "relets" is unclear and may have been intended as "relays". Preserved verbatim pending client confirmation.',
    },
  ],
  fig: [
    {
      id: 'period-dark-chocolate',
      number: '01',
      slot: 'upper-left',
      marker: 'cocoa',
      title: 'Dark chocolate',
      description:
        'helps in muscle relaxation, reduce inflammation & circulation',
    },
    {
      id: 'period-blended-magnesium',
      number: '02',
      slot: 'lower-left',
      marker: 'magnesium',
      title: 'Blended Magnesium',
      description:
        'helps to relax uterine muscles, easing premenstrual symptoms.',
    },
    {
      id: 'period-sodium-potassium',
      number: '03',
      slot: 'upper-right',
      marker: 'electrolytes',
      title: 'Blended Sodium & Potassium',
      description:
        'Helps to regulate uterine contractions and relaxations & hormone signaling.',
    },
    {
      id: 'period-blended-iron',
      number: '04',
      slot: 'lower-right',
      marker: 'iron',
      title: 'Blended Iron',
      description:
        'Helps to maintain cycle regularity and hormone balance.',
    },
  ],
};

/**
 * RETAINED VERIFIED PUBLIC INGREDIENT HIGHLIGHTS
 * Preserved alongside the client-review wording so public-release neutral copy
 * remains immediately available until regulatory & substantiation clearance.
 */
export const VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS: Record<
  FlavourId,
  ProductIngredientHighlightTuple
> = {
  bergamot: [
    {
      id: 'calm-dark-chocolate',
      number: '01',
      slot: 'upper-left',
      marker: 'cocoa',
      title: 'Dark Chocolate',
      description:
        'The rich taste of cocoa forms the heart of every HappiMe Calm Bite.',
    },
    {
      id: 'calm-blended-magnesium',
      number: '02',
      slot: 'lower-left',
      marker: 'magnesium',
      title: 'Blended Magnesium',
      description:
        'Magnesium is one of the selected minerals in the Calm Bites formulation.',
    },
    {
      id: 'calm-blended-calcium',
      number: '03',
      slot: 'upper-right',
      marker: 'calcium',
      title: 'Blended Calcium',
      description: "Calcium forms part of the product's mineral blend.",
    },
    {
      id: 'calm-sodium-potassium',
      number: '04',
      slot: 'lower-right',
      marker: 'electrolytes',
      title: 'Sodium & Potassium',
      description:
        'Two minerals included together in the Calm Bites formulation.',
    },
  ],
  fig: [
    {
      id: 'period-dark-chocolate',
      number: '01',
      slot: 'upper-left',
      marker: 'cocoa',
      title: 'Dark Chocolate',
      description: 'A rich and delicious cocoa-based chocolate experience.',
    },
    {
      id: 'period-blended-magnesium',
      number: '02',
      slot: 'lower-left',
      marker: 'magnesium',
      title: 'Blended Magnesium',
      description:
        'Magnesium forms part of the selected mineral blend in Period Bites.',
    },
    {
      id: 'period-sodium-potassium',
      number: '03',
      slot: 'upper-right',
      marker: 'electrolytes',
      title: 'Sodium & Potassium',
      description:
        'Two minerals included together in the Period Bites formulation.',
    },
    {
      id: 'period-blended-iron',
      number: '04',
      slot: 'lower-right',
      marker: 'iron',
      title: 'Blended Iron',
      description:
        'Iron is one of the selected minerals in the Period Bites formulation.',
    },
  ],
};

export function getAuthoritativeIngredientHighlights(
  flavourId: FlavourId,
  mode: IngredientContentMode = ACTIVE_INGREDIENT_CONTENT_MODE,
): ProductIngredientHighlightTuple {
  return mode === 'client-review'
    ? CLIENT_REVIEW_INGREDIENT_HIGHLIGHTS[flavourId]
    : VERIFIED_PUBLIC_INGREDIENT_HIGHLIGHTS[flavourId];
}

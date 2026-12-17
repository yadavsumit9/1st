import type { FlavourId } from '../data/products';
import type {
  IngredientMarkerKind,
  ProductIngredientHighlight,
} from '../data/happimeContent';

export type IngredientVisualKind =
  | 'cocoa-photo'
  | 'mineral-mg'
  | 'mineral-ca'
  | 'mineral-na-k'
  | 'mineral-fe';

export type IngredientVisualAssetType =
  | 'verified-photography'
  | 'mineral-emblem';

export interface IngredientVisualPalette {
  readonly surfaceTint: string;
  readonly surfaceHighlight: string;
  readonly strokePrimary: string;
  readonly strokeSecondary: string;
  readonly strokeSubtle: string;
  readonly symbolFill: string;
  readonly symbolShadow: string;
  readonly accentNode: string;
  readonly sheenColor: string;
  readonly photoDropShadow: string;
}

export interface CocoaPhotoLayers {
  readonly podSrc: string;
  readonly beansAndChocolateSrc: string;
  readonly podAlt: string;
  readonly beansAlt: string;
}

export interface IngredientAnimationProfile {
  readonly revealMs: number;
  readonly lineDrawMs: number;
  readonly headingMs: number;
  readonly staggerMs: number;
  readonly hoverMs: number;
}

export interface IngredientVisualSpec {
  readonly kind: IngredientVisualKind;
  readonly flavourId: FlavourId;
  readonly marker: IngredientMarkerKind;
  readonly chemicalSymbol: 'Mg' | 'Ca' | 'Na + K' | 'Fe' | null;
  readonly assetType: IngredientVisualAssetType;
  readonly ariaLabel: string;
  readonly palette: IngredientVisualPalette;
  readonly photoLayers: CocoaPhotoLayers | null;
  readonly animation: IngredientAnimationProfile;
  readonly requiresClientFormulationPhoto: boolean;
}

export interface ClientPendingPhotoItem {
  readonly ingredientName: string;
  readonly chemicalSymbol: 'Mg' | 'Ca' | 'Na + K' | 'Fe';
  readonly products: readonly ('Happy Calm Bites' | 'Happy Period Bites')[];
  readonly currentTreatment: string;
}

/**
 * Transparent studio WebP cutouts for authentic cocoa pod + roasted cacao beans
 * and snapped dark chocolate pieces (no white boxes, safe on Teal & Peach Pink).
 */
export const COCOA_INGREDIENT_PHOTO_ASSETS: CocoaPhotoLayers = {
  podSrc: '/assets/ingredients/cocoa-pod.webp',
  beansAndChocolateSrc: '/assets/ingredients/cocoa-beans-darkchoc.webp',
  podAlt: 'Real ripe cacao pod showing natural cocoa beans',
  beansAlt: 'Roasted cocoa beans paired with snapped dark chocolate pieces',
};

/**
 * Honest inventory of mineral formulation photographs still pending from the client.
 * Until client-supplied formulation photography is provided, each mineral uses an
 * original architectural monogram visual identity rather than fabricated photos.
 */
export const CLIENT_PENDING_INGREDIENT_PHOTOS: readonly ClientPendingPhotoItem[] =
  [
    {
      ingredientName: 'Blended Magnesium',
      chemicalSymbol: 'Mg',
      products: ['Happy Calm Bites', 'Happy Period Bites'],
      currentTreatment:
        'Original dimensional Mg monogram with orbital circular line identity',
    },
    {
      ingredientName: 'Blended Calcium',
      chemicalSymbol: 'Ca',
      products: ['Happy Calm Bites'],
      currentTreatment:
        'Original dimensional Ca emblem with faceted geometric line structure',
    },
    {
      ingredientName: 'Blended Sodium & Potassium',
      chemicalSymbol: 'Na + K',
      products: ['Happy Calm Bites', 'Happy Period Bites'],
      currentTreatment:
        'Coordinated dual Na and K emblems joined by a drawn connecting line',
    },
    {
      ingredientName: 'Blended Iron',
      chemicalSymbol: 'Fe',
      products: ['Happy Period Bites'],
      currentTreatment:
        'Original dimensional Fe metallic-inspired faceted crest emblem',
    },
  ];

const CALM_VISUAL_PALETTE: IngredientVisualPalette = {
  surfaceTint: 'rgba(7, 61, 73, 0.34)',
  surfaceHighlight: 'rgba(164, 229, 236, 0.14)',
  strokePrimary: '#A4E5EC',
  strokeSecondary: 'rgba(101, 196, 207, 0.72)',
  strokeSubtle: 'rgba(164, 229, 236, 0.24)',
  symbolFill: '#FFFFFF',
  symbolShadow: 'rgba(4, 34, 42, 0.44)',
  accentNode: '#65C4CF',
  sheenColor: '#E3FAFC',
  photoDropShadow: 'drop-shadow(0 10px 16px rgba(4, 33, 40, 0.42))',
};

const PERIOD_VISUAL_PALETTE: IngredientVisualPalette = {
  surfaceTint: 'rgba(99, 46, 54, 0.09)',
  surfaceHighlight: 'rgba(255, 241, 238, 0.36)',
  strokePrimary: '#632E36',
  strokeSecondary: 'rgba(99, 46, 54, 0.62)',
  strokeSubtle: 'rgba(99, 46, 54, 0.22)',
  symbolFill: '#482128',
  symbolShadow: 'rgba(72, 33, 40, 0.16)',
  accentNode: '#632E36',
  sheenColor: '#FFF3F0',
  photoDropShadow: 'drop-shadow(0 9px 14px rgba(72, 33, 40, 0.28))',
};

export function getIngredientVisualPalette(
  flavourId: FlavourId,
): IngredientVisualPalette {
  return flavourId === 'fig' ? PERIOD_VISUAL_PALETTE : CALM_VISUAL_PALETTE;
}

const DEFAULT_ANIMATION_PROFILE: IngredientAnimationProfile = {
  revealMs: 540,
  lineDrawMs: 520,
  headingMs: 320,
  staggerMs: 95,
  hoverMs: 210,
};

export function getIngredientVisualSpec(
  flavourId: FlavourId,
  marker: IngredientMarkerKind,
): IngredientVisualSpec {
  const palette = getIngredientVisualPalette(flavourId);

  switch (marker) {
    case 'cocoa':
      return {
        kind: 'cocoa-photo',
        flavourId,
        marker,
        chemicalSymbol: null,
        assetType: 'verified-photography',
        ariaLabel: 'Dark chocolate cocoa pod, roasted cocoa beans and dark chocolate pieces',
        palette,
        photoLayers: COCOA_INGREDIENT_PHOTO_ASSETS,
        animation: {
          ...DEFAULT_ANIMATION_PROFILE,
          revealMs: 560,
          lineDrawMs: 540,
        },
        requiresClientFormulationPhoto: false,
      };
    case 'magnesium':
      return {
        kind: 'mineral-mg',
        flavourId,
        marker,
        chemicalSymbol: 'Mg',
        assetType: 'mineral-emblem',
        ariaLabel: 'Blended Magnesium — Mg mineral identity',
        palette,
        photoLayers: null,
        animation: {
          ...DEFAULT_ANIMATION_PROFILE,
          revealMs: 520,
          lineDrawMs: 540,
        },
        requiresClientFormulationPhoto: true,
      };
    case 'calcium':
      return {
        kind: 'mineral-ca',
        flavourId,
        marker,
        chemicalSymbol: 'Ca',
        assetType: 'mineral-emblem',
        ariaLabel: 'Blended Calcium — Ca mineral identity',
        palette,
        photoLayers: null,
        animation: {
          ...DEFAULT_ANIMATION_PROFILE,
          revealMs: 520,
          lineDrawMs: 520,
        },
        requiresClientFormulationPhoto: true,
      };
    case 'electrolytes':
      return {
        kind: 'mineral-na-k',
        flavourId,
        marker,
        chemicalSymbol: 'Na + K',
        assetType: 'mineral-emblem',
        ariaLabel: 'Blended Sodium and Potassium — Na and K mineral identity',
        palette,
        photoLayers: null,
        animation: {
          ...DEFAULT_ANIMATION_PROFILE,
          revealMs: 540,
          lineDrawMs: 480,
        },
        requiresClientFormulationPhoto: true,
      };
    case 'iron':
      return {
        kind: 'mineral-fe',
        flavourId,
        marker,
        chemicalSymbol: 'Fe',
        assetType: 'mineral-emblem',
        ariaLabel: 'Blended Iron — Fe mineral identity',
        palette,
        photoLayers: null,
        animation: {
          ...DEFAULT_ANIMATION_PROFILE,
          revealMs: 540,
          lineDrawMs: 540,
        },
        requiresClientFormulationPhoto: true,
      };
  }
}

/**
 * Validates that each product renders the exact 4 required visual identities
 * in their designated positions with strict Calm vs Period separation.
 */
export function validateProductVisualIdentityMapping(
  flavourId: FlavourId,
  highlights: readonly ProductIngredientHighlight[],
): { readonly ok: boolean; readonly reason?: string } {
  const expectedKinds: readonly IngredientVisualKind[] =
    flavourId === 'bergamot'
      ? ['cocoa-photo', 'mineral-mg', 'mineral-ca', 'mineral-na-k']
      : ['cocoa-photo', 'mineral-mg', 'mineral-na-k', 'mineral-fe'];

  if (highlights.length !== expectedKinds.length) {
    return {
      ok: false,
      reason: `Expected ${expectedKinds.length} highlights for ${flavourId}, received ${highlights.length}`,
    };
  }

  for (let i = 0; i < expectedKinds.length; i += 1) {
    const spec = getIngredientVisualSpec(flavourId, highlights[i].marker);
    if (spec.kind !== expectedKinds[i]) {
      return {
        ok: false,
        reason: `Visual mismatch at slot ${highlights[i].number} for ${flavourId}: expected ${expectedKinds[i]}, got ${spec.kind}`,
      };
    }
  }

  return { ok: true };
}

import type { FlavourId } from '../data/products';
import type { LanguageCode } from '../data/happimeContent';
import {
  formatPricePaise,
  HAPPIME_PRICING_CONFIG,
  type HappiMePricingConfig,
} from './pricing';
import { PRODUCT_FAMILY_ASSETS } from './productFamilyShowcase';
import { PRODUCT_SLUG_BY_FLAVOUR } from './productExperienceData';

export type PackSize = 10 | 15 | 28;

export const PACK_SIZES: readonly PackSize[] = [10, 15, 28] as const;

export const DEFAULT_PACK_SIZE: PackSize = 28;

export type PackTierName = 'Trial Pack' | 'Little Ritual Pack' | 'Everyday Pack';

export type ProductVariantId =
  | 'calm-10'
  | 'calm-15'
  | 'calm-28'
  | 'period-10'
  | 'period-15'
  | 'period-28';

export type VariantPackagingFormat = 'pouch' | 'jar';

export type VariantPriceStatus = 'verified' | 'preview' | 'pending';

export interface ProductVariantAssetComposition {
  readonly primaryAsset: string;
  readonly biteFront: string;
  readonly biteAlt: string;
  readonly chocolateLeft: string;
  readonly chocolateRight: string;
  readonly chocolateForeground: string;
}

export interface ProductVariantRecord {
  readonly variantId: ProductVariantId;
  readonly flavourId: FlavourId;
  readonly productSlug: 'calm-bites' | 'period-bites';
  readonly productRoute: string;
  /**
   * Development configuration identifier only — NOT an active fulfilment SKU
   * until business-verified SKUs and inventory mappings are supplied.
   */
  readonly configCode: string;
  readonly skuVerified: boolean;
  readonly packSize: PackSize;
  readonly packName: PackTierName;
  readonly packNameHi: string;
  readonly packagingFormat: VariantPackagingFormat;
  readonly packagingVerified: boolean;
  readonly packagingLabel: string;
  readonly packagingLabelHi: string;
  readonly packagingNote: string | null;
  readonly packagingNoteHi: string | null;
  readonly emotionalTagline: string;
  readonly emotionalTaglineHi: string;
  readonly supportingCopy: string;
  readonly supportingCopyHi: string;
  /** Confirmed business-approved selling price in integer paise (null until approved). */
  readonly approvedPricePaise: number | null;
  /** Preview price in integer paise ONLY where an unapproved preview price is active. */
  readonly previewPricePaise: number | null;
  readonly priceStatus: VariantPriceStatus;
  readonly availability: 'preview-available' | 'available' | 'pending-configuration';
  readonly purchaseEligible: boolean;
  readonly inventoryMapped: boolean;
  readonly assets: ProductVariantAssetComposition;
}

export interface BoutiqueWorldCopy {
  readonly flavourId: FlavourId;
  readonly worldNumber: '01' | '02';
  readonly decorativeWord: 'CALM' | 'PERIOD';
  readonly campaignLabel: string;
  readonly productName: string;
  readonly hookLines: readonly [string, string];
  readonly supportingTagline: string;
  readonly productRoute: string;
}

export interface BoutiqueSectionCopy {
  readonly eyebrow: string;
  readonly headlineLines: readonly [string, string];
  readonly supportingDescription: string;
  readonly closingSignature: string;
  readonly choosePackLabel: string;
  readonly bitesUnitLabel: string;
  readonly individualBitesLabel: string;
  readonly packsLabel: { readonly singular: string; readonly plural: string };
  readonly quantityLabel: string;
  readonly addToBagLabel: string;
  readonly addedToBagLabel: string;
  readonly buyNowLabel: string;
  readonly exploreDetailsLabel: string;
  readonly viewDetailsCue: string;
  readonly previewPriceLabel: string;
  readonly pricePendingLabel: string;
  readonly comingSoonLabel: string;
  readonly purchasingPendingNotice: string;
  readonly worlds: Record<FlavourId, BoutiqueWorldCopy>;
}

function resolveVariantPricingState(
  variantId: ProductVariantId,
  pricingConfig: HappiMePricingConfig,
): {
  approvedPricePaise: number | null;
  previewPricePaise: number | null;
  priceStatus: VariantPriceStatus;
  availability: 'preview-available' | 'available' | 'pending-configuration';
  purchaseEligible: boolean;
} {
  const configuredVariantPrice = pricingConfig.variants?.[variantId];
  if (
    typeof configuredVariantPrice === 'number' &&
    Number.isFinite(configuredVariantPrice) &&
    configuredVariantPrice > 0
  ) {
    const rounded = Math.round(configuredVariantPrice);
    if (pricingConfig.pricingApproved) {
      return {
        approvedPricePaise: rounded,
        previewPricePaise: null,
        priceStatus: 'verified',
        availability: 'available',
        purchaseEligible: true,
      };
    }
    return {
      approvedPricePaise: null,
      previewPricePaise: rounded,
      priceStatus: 'preview',
      availability: 'preview-available',
      purchaseEligible: true,
    };
  }

  // Fallback for 28-bite Everyday Pack when a custom pricing config only sets `products`
  if (variantId === 'calm-28' || variantId === 'period-28') {
    const entry =
      variantId === 'calm-28'
        ? pricingConfig.products.bergamot
        : pricingConfig.products.fig;
    const approved = entry?.approvedPricePaise ?? null;
    const preview = entry?.previewPricePaise ?? null;
    if (approved !== null && approved > 0) {
      return {
        approvedPricePaise: Math.round(approved),
        previewPricePaise: null,
        priceStatus: 'verified',
        availability: 'available',
        purchaseEligible: true,
      };
    }
    if (preview !== null && preview > 0) {
      return {
        approvedPricePaise: null,
        previewPricePaise: Math.round(preview),
        priceStatus: 'preview',
        availability: 'preview-available',
        purchaseEligible: true,
      };
    }
  }

  return {
    approvedPricePaise: null,
    previewPricePaise: null,
    priceStatus: 'pending',
    availability: 'pending-configuration',
    purchaseEligible: false,
  };
}

/**
 * Authoritative six-variant product catalogue for THE HappiMe PRODUCT BOUTIQUE.
 *
 * Confirmed pack tiers & INR pricing (from `HAPPIME_PRICING_CONFIG`):
 * - Happy Calm Bites:
 *     10 Bites — Trial Pack         — ₹450
 *     15 Bites — Little Ritual Pack — ₹649
 *     28 Bites — Everyday Pack      — ₹1,199
 * - Happy Period Bites:
 *     10 Bites — Trial Pack         — ₹499
 *     15 Bites — Little Ritual Pack — ₹749
 *     28 Bites — Everyday Pack      — ₹1,499
 *
 * Honesty rules preserved:
 * - Commercial fulfilment SKUs (`skuVerified: false`) and warehouse inventory
 *   mappings (`inventoryMapped: false`) are never fabricated.
 * - Little Moments combination packs are configured separately and untouched.
 */
export function buildProductVariantCatalog(
  pricingConfig: HappiMePricingConfig = HAPPIME_PRICING_CONFIG,
): Record<ProductVariantId, ProductVariantRecord> {
  const calm10Pricing = resolveVariantPricingState('calm-10', pricingConfig);
  const calm15Pricing = resolveVariantPricingState('calm-15', pricingConfig);
  const calm28Pricing = resolveVariantPricingState('calm-28', pricingConfig);
  const period10Pricing = resolveVariantPricingState('period-10', pricingConfig);
  const period15Pricing = resolveVariantPricingState('period-15', pricingConfig);
  const period28Pricing = resolveVariantPricingState('period-28', pricingConfig);

  const calmAssets = PRODUCT_FAMILY_ASSETS.bergamot;
  const periodAssets = PRODUCT_FAMILY_ASSETS.fig;

  return {
    'calm-10': {
      variantId: 'calm-10',
      flavourId: 'bergamot',
      productSlug: PRODUCT_SLUG_BY_FLAVOUR.bergamot,
      productRoute: '/?product=calm-bites&pack=10',
      configCode: 'DEV-CALM-10',
      skuVerified: false,
      packSize: 10,
      packName: 'Trial Pack',
      packNameHi: 'ट्रायल पैक',
      packagingFormat: 'pouch',
      packagingVerified: true,
      packagingLabel: 'Resealable Pouch · 10 Individual Bites',
      packagingLabelHi: 'रीसीलेबल पाउच · 10 इंडिविजुअल बाइट्स',
      packagingNote: null,
      packagingNoteHi: null,
      emotionalTagline: 'A little pause is a beautiful place to begin.',
      emotionalTaglineHi: 'एक छोटा सा विराम शुरुआत करने की सबसे खूबसूरत जगह है।',
      supportingCopy:
        'Make a little room for a new chocolate moment of your own.',
      supportingCopyHi: 'अपने लिए एक नए चॉकलेट पल की थोड़ी सी जगह बनाएँ।',
      ...calm10Pricing,
      inventoryMapped: false,
      assets: {
        primaryAsset: calmAssets.pouch,
        biteFront: calmAssets.biteFront,
        biteAlt: calmAssets.biteAlt,
        chocolateLeft: calmAssets.chocolateHeroLeft,
        chocolateRight: calmAssets.chocolateRearUpper,
        chocolateForeground: calmAssets.chocolateFrontRight,
      },
    },
    'calm-15': {
      variantId: 'calm-15',
      flavourId: 'bergamot',
      productSlug: PRODUCT_SLUG_BY_FLAVOUR.bergamot,
      productRoute: '/?product=calm-bites&pack=15',
      configCode: 'DEV-CALM-15',
      skuVerified: false,
      packSize: 15,
      packName: 'Little Ritual Pack',
      packNameHi: 'लिटिल रिचुअल पैक',
      packagingFormat: 'jar',
      packagingVerified: true,
      packagingLabel: 'Little Ritual Jar · 15 Individual Bites',
      packagingLabelHi: 'लिटिल रिचुअल जार · 15 इंडिविजुअल बाइट्स',
      packagingNote: null,
      packagingNoteHi: null,
      emotionalTagline: 'Between everything you do, keep a moment for you.',
      emotionalTaglineHi: 'अपने हर काम के बीच, एक पल सिर्फ अपने लिए रखें।',
      supportingCopy:
        "A little chocolate ritual for life's beautifully ordinary moments.",
      supportingCopyHi: 'ज़िंदगी के खूबसूरत सामान्य पलों के लिए एक छोटा सा चॉकलेट रिचुअल।',
      ...calm15Pricing,
      inventoryMapped: false,
      assets: {
        primaryAsset: calmAssets.jarFallback,
        biteFront: calmAssets.biteFront,
        biteAlt: calmAssets.biteAlt,
        chocolateLeft: calmAssets.chocolateHeroLeft,
        chocolateRight: calmAssets.chocolateRearUpper,
        chocolateForeground: calmAssets.chocolateFrontRight,
      },
    },
    'calm-28': {
      variantId: 'calm-28',
      flavourId: 'bergamot',
      productSlug: PRODUCT_SLUG_BY_FLAVOUR.bergamot,
      productRoute: '/?product=calm-bites&pack=28',
      configCode: 'DEV-CALM-28',
      skuVerified: false,
      packSize: 28,
      packName: 'Everyday Pack',
      packNameHi: 'एवरीडे पैक',
      packagingFormat: 'jar',
      packagingVerified: true,
      packagingLabel: 'Everyday Jar · 28 Individual Bites',
      packagingLabelHi: 'एवरीडे जार · 28 इंडिविजुअल बाइट्स',
      packagingNote: null,
      packagingNoteHi: null,
      emotionalTagline: 'Make yourself part of your everyday story.',
      emotionalTaglineHi: 'अपनी रोज़मर्रा की कहानी का हिस्सा खुद को भी बनाएँ।',
      supportingCopy:
        'Because the little moments you make for yourself deserve a place in your life.',
      supportingCopyHi:
        'क्योंकि जो छोटे पल आप अपने लिए बनाती हैं, वे आपकी ज़िंदगी में खास जगह के हक़दार हैं।',
      ...calm28Pricing,
      inventoryMapped: false,
      assets: {
        primaryAsset: calmAssets.jarFallback,
        biteFront: calmAssets.biteFront,
        biteAlt: calmAssets.biteAlt,
        chocolateLeft: calmAssets.chocolateHeroLeft,
        chocolateRight: calmAssets.chocolateRearUpper,
        chocolateForeground: calmAssets.chocolateFrontRight,
      },
    },
    'period-10': {
      variantId: 'period-10',
      flavourId: 'fig',
      productSlug: PRODUCT_SLUG_BY_FLAVOUR.fig,
      productRoute: '/?product=period-bites&pack=10',
      configCode: 'DEV-PERIOD-10',
      skuVerified: false,
      packSize: 10,
      packName: 'Trial Pack',
      packNameHi: 'ट्रायल पैक',
      packagingFormat: 'pouch',
      packagingVerified: true,
      packagingLabel: 'Resealable Pouch · 10 Individual Bites',
      packagingLabelHi: 'रीसीलेबल पाउच · 10 इंडिविजुअल बाइट्स',
      packagingNote: null,
      packagingNoteHi: null,
      emotionalTagline: 'A little extra love for the days that ask for it.',
      emotionalTaglineHi: 'उन दिनों के लिए थोड़ा ज़्यादा प्यार, जो आपसे इसकी माँग करते हैं।',
      supportingCopy:
        'Discover a thoughtful chocolate moment made with your period-day rituals in mind.',
      supportingCopyHi:
        'आपके पीरियड दिनों की देखभाल को ध्यान में रखकर बनाया गया एक मीठा चॉकलेट पल।',
      ...period10Pricing,
      inventoryMapped: false,
      assets: {
        primaryAsset: periodAssets.pouch,
        biteFront: periodAssets.biteFront,
        biteAlt: periodAssets.biteAlt,
        chocolateLeft: periodAssets.chocolateHeroLeft,
        chocolateRight: periodAssets.chocolateRearUpper,
        chocolateForeground: periodAssets.chocolateFrontRight,
      },
    },
    'period-15': {
      variantId: 'period-15',
      flavourId: 'fig',
      productSlug: PRODUCT_SLUG_BY_FLAVOUR.fig,
      productRoute: '/?product=period-bites&pack=15',
      configCode: 'DEV-PERIOD-15',
      skuVerified: false,
      packSize: 15,
      packName: 'Little Ritual Pack',
      packNameHi: 'लिटिल रिचुअल पैक',
      packagingFormat: 'jar',
      packagingVerified: true,
      packagingLabel: 'Little Ritual Jar · 15 Individual Bites',
      packagingLabelHi: 'लिटिल रिचुअल जार · 15 इंडिविजुअल बाइट्स',
      packagingNote: null,
      packagingNoteHi: null,
      emotionalTagline: 'However today feels, be a little kinder to yourself.',
      emotionalTaglineHi: 'आज जैसा भी महसूस हो, अपने प्रति थोड़ी और दयालु रहें।',
      supportingCopy:
        'For familiar routines, different days and the little moments in between.',
      supportingCopyHi: 'जानी-पहचानी दिनचर्या, अलग दिनों और उनके बीच के छोटे पलों के लिए।',
      ...period15Pricing,
      inventoryMapped: false,
      assets: {
        primaryAsset: periodAssets.jarFallback,
        biteFront: periodAssets.biteFront,
        biteAlt: periodAssets.biteAlt,
        chocolateLeft: periodAssets.chocolateHeroLeft,
        chocolateRight: periodAssets.chocolateRearUpper,
        chocolateForeground: periodAssets.chocolateFrontRight,
      },
    },
    'period-28': {
      variantId: 'period-28',
      flavourId: 'fig',
      productSlug: PRODUCT_SLUG_BY_FLAVOUR.fig,
      productRoute: '/?product=period-bites&pack=28',
      configCode: 'DEV-PERIOD-28',
      skuVerified: false,
      packSize: 28,
      packName: 'Everyday Pack',
      packNameHi: 'एवरीडे पैक',
      packagingFormat: 'jar',
      packagingVerified: false,
      packagingLabel: 'Everyday Pack · 28 Individual Bites',
      packagingLabelHi: 'एवरीडे पैक · 28 इंडिविजुअल बाइट्स',
      packagingNote:
        'Illustrative jar preview · Final 28-bite Period Bites packaging configuration awaits confirmation.',
      packagingNoteHi:
        'जार प्रीव्यू प्रस्तुति · 28-बाइट Period Bites की अंतिम पैकेजिंग पुष्टि प्रक्रिया में है।',
      emotionalTagline: 'Different days. Different feelings. Always worthy of love.',
      emotionalTaglineHi: 'अलग दिन। अलग एहसास। हमेशा प्यार के योग्य।',
      supportingCopy:
        'A generous chocolate collection celebrating every little version of you.',
      supportingCopyHi: 'आप के हर छोटे रूप का जश्न मनाता एक समृद्ध चॉकलेट कलेक्शन।',
      ...period28Pricing,
      inventoryMapped: false,
      assets: {
        primaryAsset: periodAssets.jarFallback,
        biteFront: periodAssets.biteFront,
        biteAlt: periodAssets.biteAlt,
        chocolateLeft: periodAssets.chocolateHeroLeft,
        chocolateRight: periodAssets.chocolateRearUpper,
        chocolateForeground: periodAssets.chocolateFrontRight,
      },
    },
  };
}

export const PRODUCT_VARIANTS: Record<ProductVariantId, ProductVariantRecord> =
  buildProductVariantCatalog();

export function getVariantId(
  flavourId: FlavourId,
  packSize: PackSize = DEFAULT_PACK_SIZE,
): ProductVariantId {
  const prefix = flavourId === 'bergamot' ? 'calm' : 'period';
  return `${prefix}-${packSize}` as ProductVariantId;
}

export function getDefaultVariantIdForFlavour(
  flavourId: FlavourId,
): ProductVariantId {
  return getVariantId(flavourId, DEFAULT_PACK_SIZE);
}

export function isProductVariantId(value: unknown): value is ProductVariantId {
  return (
    typeof value === 'string' &&
    (value === 'calm-10' ||
      value === 'calm-15' ||
      value === 'calm-28' ||
      value === 'period-10' ||
      value === 'period-15' ||
      value === 'period-28')
  );
}

export function parsePackSizeParam(
  raw: string | null | undefined,
): PackSize | null {
  if (!raw) return null;
  const n = Number(raw.trim());
  if (n === 10 || n === 15 || n === 28) return n;
  return null;
}

export function getProductVariant(
  variantId: ProductVariantId,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): ProductVariantRecord {
  return catalog[variantId];
}

export function getVariantForFlavourAndPack(
  flavourId: FlavourId,
  packSize: PackSize = DEFAULT_PACK_SIZE,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): ProductVariantRecord {
  return catalog[getVariantId(flavourId, packSize)];
}

export function getVariantsForFlavour(
  flavourId: FlavourId,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): readonly ProductVariantRecord[] {
  return PACK_SIZES.map((packSize) =>
    catalog[getVariantId(flavourId, packSize)],
  );
}

export function getVariantUnitPricePaise(
  variantId: ProductVariantId,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): number | null {
  const variant = catalog[variantId];
  if (!variant || !variant.purchaseEligible) return null;
  if (variant.approvedPricePaise !== null) {
    return Math.max(0, Math.round(variant.approvedPricePaise));
  }
  if (variant.previewPricePaise !== null) {
    return Math.max(0, Math.round(variant.previewPricePaise));
  }
  return null;
}

export function calculateVariantLineTotalPaise(
  variantId: ProductVariantId,
  packQuantity: number,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): number | null {
  const unitPaise = getVariantUnitPricePaise(variantId, catalog);
  if (unitPaise === null) return null;
  const safePacks = Math.max(0, Math.floor(packQuantity));
  return unitPaise * safePacks;
}

export function calculateVariantTotalBites(
  variantId: ProductVariantId,
  packQuantity: number,
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): number {
  const variant = catalog[variantId];
  if (!variant) return 0;
  const safePacks = Math.max(0, Math.floor(packQuantity));
  return variant.packSize * safePacks;
}

export function formatVariantUnitPrice(
  variantId: ProductVariantId,
  lang: LanguageCode = 'en',
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): string {
  const paise = getVariantUnitPricePaise(variantId, catalog);
  if (paise === null) {
    return lang === 'hi' ? 'कीमत जल्द आ रही है' : 'Price Pending';
  }
  return formatPricePaise(paise);
}

export function formatVariantLineTotal(
  variantId: ProductVariantId,
  packQuantity: number,
  lang: LanguageCode = 'en',
  catalog: Record<ProductVariantId, ProductVariantRecord> = PRODUCT_VARIANTS,
): string {
  const paise = calculateVariantLineTotalPaise(variantId, packQuantity, catalog);
  if (paise === null) {
    return lang === 'hi' ? 'कीमत जल्द आ रही है' : 'Price Pending';
  }
  return formatPricePaise(paise);
}

export function getVariantThumbnailSrc(
  variant: ProductVariantRecord,
  snapshots: Record<FlavourId, string> | null,
): string {
  if (variant.packagingFormat === 'jar' && snapshots?.[variant.flavourId]) {
    return snapshots[variant.flavourId];
  }
  return variant.assets.primaryAsset;
}

export function getBoutiqueSectionCopy(lang: LanguageCode): BoutiqueSectionCopy {
  if (lang === 'hi') {
    return {
      eyebrow: 'THE HappiMe COLLECTION',
      headlineLines: ['आपके दिन अलग होते हैं।', 'आपके छोटे पल सिर्फ आपके हों।'],
      supportingDescription:
        'सोच-समझकर बनाए गए दो डार्क चॉकलेट अनुभव। इन्हें अपना बनाने के तीन अंदाज़।',
      closingSignature: 'अलग दिन। अलग एहसास। फिर भी खूबसूरत आप।',
      choosePackLabel: 'अपना पैक चुनें',
      bitesUnitLabel: 'बाइट्स',
      individualBitesLabel: 'इंडिविजुअल बाइट्स',
      packsLabel: { singular: 'पैक', plural: 'पैक' },
      quantityLabel: 'पैक संख्या',
      addToBagLabel: 'बैग में जोड़ें',
      addedToBagLabel: 'बैग में जोड़ा गया',
      buyNowLabel: 'अभी खरीदें',
      exploreDetailsLabel: 'प्रोडक्ट विवरण देखें',
      viewDetailsCue: 'विवरण देखें',
      previewPriceLabel: 'प्रीव्यू कीमत · अंतिम खुदरा मूल्य स्वीकृति के अधीन',
      pricePendingLabel: 'कीमत जल्द आ रही है',
      comingSoonLabel: 'जल्द उपलब्ध',
      purchasingPendingNotice:
        'इस पैक की सत्यापित कीमत और खरीद कॉन्फ़िगरेशन अभी लंबित है — विज़ुअल प्रीव्यू उपलब्ध है।',
      worlds: {
        bergamot: {
          flavourId: 'bergamot',
          worldNumber: '01',
          decorativeWord: 'CALM',
          campaignLabel: 'एक छोटा पल आपके लिए',
          productName: 'Happy Calm Bites',
          hookLines: ['जब ज़िंदगी का शोर बढ़ जाए,', 'अपने लिए थोड़ी जगह बनाएँ।'],
          supportingTagline:
            'कभी न रुकने वाली दुनिया में, एक छोटा सा पल जो सिर्फ आपका है।',
          productRoute: '/?product=calm-bites',
        },
        fig: {
          flavourId: 'fig',
          worldNumber: '02',
          decorativeWord: 'PERIOD',
          campaignLabel: 'अपने प्रति थोड़ा ज़्यादा प्यार',
          productName: 'Happy Period Bites',
          hookLines: ['आज जैसा भी महसूस हो,', 'अपने प्रति थोड़ी और दयालु रहें।'],
          supportingTagline:
            'उन दिनों के लिए जो अलग महसूस होते हैं, थोड़ी सी कोमलता बहुत मायने रखती है।',
          productRoute: '/?product=period-bites',
        },
      },
    };
  }

  return {
    eyebrow: 'THE HappiMe COLLECTION',
    headlineLines: [
      'Your days are different.',
      'Your little moments should be yours.',
    ],
    supportingDescription:
      'Two thoughtfully created chocolate experiences. Three ways to make them yours.',
    closingSignature: 'Different days. Different feelings. Still beautifully you.',
    choosePackLabel: 'Choose Your Pack',
    bitesUnitLabel: 'BITES',
    individualBitesLabel: 'individual bites',
    packsLabel: { singular: 'Pack', plural: 'Packs' },
    quantityLabel: 'Packs',
    addToBagLabel: 'Add to Bag',
    addedToBagLabel: 'Added to Bag',
    buyNowLabel: 'Buy Now',
    exploreDetailsLabel: 'Explore Product Details',
    viewDetailsCue: 'Explore Details',
    previewPriceLabel: 'Preview Price · Final retail pricing awaits approval',
    pricePendingLabel: 'Price Pending',
    comingSoonLabel: 'Coming Soon',
    purchasingPendingNotice:
      'Selectable for visual preview · Verified pricing and purchasing for this pack are not yet live.',
    worlds: {
      bergamot: {
        flavourId: 'bergamot',
        worldNumber: '01',
        decorativeWord: 'CALM',
        campaignLabel: 'A Little Moment For You',
        productName: 'Happy Calm Bites',
        hookLines: ['When life gets loud,', 'make a little room for you.'],
        supportingTagline:
          'For a world that never stops, a little moment that belongs to you.',
        productRoute: '/?product=calm-bites',
      },
      fig: {
        flavourId: 'fig',
        worldNumber: '02',
        decorativeWord: 'PERIOD',
        campaignLabel: 'A Little Extra Kindness',
        productName: 'Happy Period Bites',
        hookLines: ['However today feels,', 'be a little kinder to yourself.'],
        supportingTagline:
          'For the days that feel different, a little kindness goes a long way.',
        productRoute: '/?product=period-bites',
      },
    },
  };
}

import type { FlavourId } from '../data/products';
import type { LanguageCode } from '../data/happimeContent';
import { getAuthoritativeIngredientHighlights } from '../data/clientIngredientHighlights';
import type { PackSize } from './productVariants';

export type ProductInfoAccordionId =
  | 'ingredients-allergens'
  | 'nutrition'
  | 'pack-storage'
  | 'faqs';

export interface ProductIngredientPoint {
  readonly index: string;
  readonly title: string;
  readonly description: string;
}

export interface ProductNutritionRow {
  readonly id: string;
  readonly nutrient: string;
  readonly per100g: string;
  readonly perServing: string;
  readonly highlight?: boolean;
}

export interface ProductPackSpecRow {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly verified: boolean;
}

export interface ProductFaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export interface ProductExperienceContent {
  readonly flavourId: FlavourId;
  readonly slug: 'calm-bites' | 'period-bites';
  readonly productName: string;
  readonly ingredients: readonly ProductIngredientPoint[];
  readonly completeIngredientsDeclaration: string;
  readonly allergenNotice: string;
  readonly nutritionSummaryNote: string;
  readonly nutritionRows: readonly ProductNutritionRow[];
  readonly packSummaryPoints: readonly string[];
  readonly packSpecs: readonly ProductPackSpecRow[];
  readonly faqs: readonly ProductFaqItem[];
}

export const PRODUCT_SLUG_BY_FLAVOUR: Record<
  FlavourId,
  'calm-bites' | 'period-bites'
> = {
  bergamot: 'calm-bites',
  fig: 'period-bites',
};

export function getFlavourIdFromProductSlug(
  slug: string | null | undefined,
): FlavourId | null {
  if (!slug) return null;
  const normalized = slug.trim().toLowerCase();
  if (
    normalized === 'calm-bites' ||
    normalized === 'happy-calm-bites' ||
    normalized === 'calm' ||
    normalized === 'bergamot'
  ) {
    return 'bergamot';
  }
  if (
    normalized === 'period-bites' ||
    normalized === 'happy-period-bites' ||
    normalized === 'period' ||
    normalized === 'fig'
  ) {
    return 'fig';
  }
  return null;
}

export interface LegacyProductRedirectTarget {
  readonly flavourId: FlavourId;
  readonly packSize: PackSize | null;
}

/**
 * Cleanly redirects previously accessible Product Details URLs
 * (`?product=calm-bites`, `?product=period-bites&pack=15`, `/products/calm-bites`,
 * `/products/period-bites`, etc.) directly to the matching product inside the
 * primary `#collection` experience with zero 404s.
 */
export function parseLegacyProductRedirect(
  search: string,
  pathname = '/',
): LegacyProductRedirectTarget | null {
  const params = new URLSearchParams(search);
  const querySlug = params.get('product');
  const queryFlavour = getFlavourIdFromProductSlug(querySlug);
  const rawPack = params.get('pack')?.trim();
  const packSize: PackSize | null =
    rawPack === '10' ? 10 : rawPack === '15' ? 15 : rawPack === '28' ? 28 : null;

  if (queryFlavour) {
    return { flavourId: queryFlavour, packSize };
  }

  const cleanPath = pathname.replace(/\/+$/, '');
  const segments = cleanPath.split('/').filter(Boolean);
  if (segments.length > 0) {
    const lastSegment = segments[segments.length - 1];
    const pathFlavour = getFlavourIdFromProductSlug(lastSegment);
    if (pathFlavour) {
      return { flavourId: pathFlavour, packSize };
    }
  }

  return null;
}

export interface ProductInformationUiCopy {
  readonly eyebrow: string;
  readonly heading: string;
  readonly supporting: string;
  readonly productSwitchAria: string;
  readonly accordionTitles: Record<ProductInfoAccordionId, string>;
  readonly keyHighlightsLabel: string;
  readonly completeDeclarationLabel: string;
  readonly allergensLabel: string;
  readonly nutritionCols: {
    readonly nutrient: string;
    readonly per100g: string;
    readonly perServing: string;
  };
}

export function getProductInformationUiCopy(
  language: LanguageCode,
): ProductInformationUiCopy {
  if (language === 'hi') {
    return {
      eyebrow: 'उत्पाद जानकारी और पारदर्शिता',
      heading: 'The Little Details.',
      supporting:
        'सामग्री, एलर्जेन, पोषण तालिका, पैक और स्टोरेज विवरण और सामान्य प्रश्न — सीधे यहीं।',
      productSwitchAria: 'उत्पाद जानकारी चुनें',
      accordionTitles: {
        'ingredients-allergens': 'सामग्री और एलर्जेन',
        nutrition: 'पोषण जानकारी',
        'pack-storage': 'पैक, स्टोरेज और सेवन',
        faqs: 'अक्सर पूछे जाने वाले प्रश्न',
      },
      keyHighlightsLabel: 'प्रमुख सामग्री विवरण',
      completeDeclarationLabel: 'पूर्ण सामग्री घोषणा',
      allergensLabel: 'एलर्जेन जानकारी',
      nutritionCols: {
        nutrient: 'पोषक तत्व',
        per100g: 'प्रति 100 ग्राम',
        perServing: 'प्रति सर्विंग',
      },
    };
  }

  return {
    eyebrow: 'Product Information & Transparency',
    heading: 'The Little Details.',
    supporting:
      'Complete ingredients, allergen disclosures, nutritional information, storage & pack details, and FAQs — right here.',
    productSwitchAria: 'Choose product information',
    accordionTitles: {
      'ingredients-allergens': 'Ingredients & Allergens',
      nutrition: 'Nutritional Information',
      'pack-storage': 'Pack, Storage & Consumption',
      faqs: 'Frequently Asked Questions',
    },
    keyHighlightsLabel: 'Key Ingredient Highlights',
    completeDeclarationLabel: 'Complete Ingredients Declaration',
    allergensLabel: 'Allergen Information',
    nutritionCols: {
      nutrient: 'Nutrient',
      per100g: 'Per 100 g',
      perServing: 'Per Serving',
    },
  };
}

const CALM_EXPERIENCE: ProductExperienceContent = {
  flavourId: 'bergamot',
  slug: 'calm-bites',
  productName: 'Happy Calm Bites',
  ingredients: getAuthoritativeIngredientHighlights('bergamot').map((item) => ({
    index: item.number,
    title: item.title,
    description: item.description,
  })),
  completeIngredientsDeclaration:
    'Dark chocolate with blended magnesium, calcium, sodium and potassium. Complete statutory ingredient wording in descending order awaits final verified packaging approval prior to public sale.',
  allergenNotice:
    'Verified allergen declaration (including any soy, milk, or nut trace wording) awaits final approved packaging documentation.',
  nutritionSummaryNote:
    'Verified per-100 g and per-serving laboratory values are pending final packaging approval and are not estimated here.',
  nutritionRows: [
    {
      id: 'serving',
      nutrient: 'Serving Size',
      per100g: '100 g basis',
      perServing: 'Pending final pack approval',
    },
    {
      id: 'energy-macros',
      nutrient: 'Energy, Carbs, Sugars, Protein & Fat',
      per100g: 'Pending lab verification',
      perServing: 'Pending lab verification',
    },
    {
      id: 'magnesium',
      nutrient: 'Blended Magnesium',
      per100g: 'Included · value pending',
      perServing: 'Included · value pending',
      highlight: true,
    },
    {
      id: 'calcium',
      nutrient: 'Blended Calcium',
      per100g: 'Included · value pending',
      perServing: 'Included · value pending',
      highlight: true,
    },
    {
      id: 'sodium-potassium',
      nutrient: 'Sodium & Potassium',
      per100g: 'Included · value pending',
      perServing: 'Included · value pending',
      highlight: true,
    },
  ],
  packSummaryPoints: [
    'Dark Chocolate Bites',
    '10-Bite Pouch · 15-Bite & 28-Bite Plastic Jars',
    'Magnesium · Calcium · Sodium & Potassium',
  ],
  packSpecs: [
    {
      id: 'format',
      label: 'Packaging Formats',
      value:
        '10 Bites Trial Pack (Resealable Pouch), 15 Bites Little Ritual Pack (Plastic Jar), and 28 Bites Everyday Pack (Plastic Jar) — each bite individually silver-foil and Calm Bite paper wrapped.',
      verified: true,
    },
    {
      id: 'consumption',
      label: 'Consumption Guidance',
      value:
        'Enjoy as a mindful dark chocolate bite whenever you want a calm pause. Official daily serving guidance will match final approved packaging.',
      verified: true,
    },
    {
      id: 'storage',
      label: 'Storage',
      value:
        'Store in a cool, dry place away from direct heat and sunlight. Keep pouch zipped or jar tightly closed.',
      verified: true,
    },
    {
      id: 'shelf-life',
      label: 'Shelf Life & FSSAI License',
      value: 'Pending final Calm Bites back-label verification',
      verified: false,
    },
    {
      id: 'contact',
      label: 'Customer Support',
      value:
        '2/a Saikrupa Plaza, Datta Colony, Shahu Nagar, Jalgaon - 425 001 · +91 80554 11114',
      verified: true,
    },
  ],
  faqs: [
    {
      id: 'diff',
      question: 'What is the difference between Calm Bites and Period Bites?',
      answer:
        'Both feature rich dark chocolate, each with its own mineral blend: Calm Bites include magnesium, calcium, sodium and potassium, while Period Bites include magnesium, sodium, potassium and iron.',
    },
    {
      id: 'ingredients',
      question: 'What ingredients are included in Happy Calm Bites?',
      answer:
        'Happy Calm Bites combine dark chocolate with blended magnesium, calcium, sodium and potassium. The full statutory ingredient and allergen list will publish with final approved packaging.',
    },
    {
      id: 'packaging',
      question: 'How are the chocolate bites packaged?',
      answer:
        'Every bite is sealed in embossed silver foil and banded with a white Calm Bite paper sleeve — available in a 10-bite resealable pouch or 15-bite and 28-bite clear screw-cap jars.',
    },
    {
      id: 'storage',
      question: 'How should the chocolates be stored?',
      answer:
        'Keep the pouch or jar tightly closed in a cool, dry place away from direct sunlight so every dark chocolate bite stays fresh and snappy.',
    },
  ],
};

const PERIOD_EXPERIENCE: ProductExperienceContent = {
  flavourId: 'fig',
  slug: 'period-bites',
  productName: 'Happy Period Bites',
  ingredients: getAuthoritativeIngredientHighlights('fig').map((item) => ({
    index: item.number,
    title: item.title,
    description: item.description,
  })),
  completeIngredientsDeclaration:
    'Dark chocolate with blended magnesium, sodium, potassium and iron. Complete statutory ingredient wording in descending order awaits final verified packaging approval prior to public sale.',
  allergenNotice:
    'Verified allergen declaration (including any soy, milk, or nut trace wording) awaits final approved packaging documentation.',
  nutritionSummaryNote:
    'Verified per-100 g and per-serving laboratory values are pending final packaging approval and are not estimated here.',
  nutritionRows: [
    {
      id: 'serving',
      nutrient: 'Serving Size',
      per100g: '100 g basis',
      perServing: 'Pending final pack approval',
    },
    {
      id: 'energy-macros',
      nutrient: 'Energy, Carbs, Sugars, Protein & Fat',
      per100g: 'Pending lab verification',
      perServing: 'Pending lab verification',
    },
    {
      id: 'magnesium',
      nutrient: 'Blended Magnesium',
      per100g: 'Included · value pending',
      perServing: 'Included · value pending',
      highlight: true,
    },
    {
      id: 'sodium-potassium',
      nutrient: 'Sodium & Potassium',
      per100g: 'Included · value pending',
      perServing: 'Included · value pending',
      highlight: true,
    },
    {
      id: 'iron',
      nutrient: 'Blended Iron',
      per100g: 'Included · value pending',
      perServing: 'Included · value pending',
      highlight: true,
    },
  ],
  packSummaryPoints: [
    'Dark Chocolate Bites',
    'Best Before 6 Months From Mfg.',
    'FSSAI Lic No. 21526031003344',
  ],
  packSpecs: [
    {
      id: 'format',
      label: 'Packaging Formats',
      value:
        '10 Bites Trial Pack (Resealable Pouch), 15 Bites Little Ritual Pack (Plastic Jar), and 28 Bites Everyday Pack (Plastic Jar) — each bite individually silver-foil and LOVE YOUR PERIOD DAYS paper wrapped.',
      verified: true,
    },
    {
      id: 'shelf-life',
      label: 'Shelf Life',
      value: 'Best Before 6 Months From Mfg.',
      verified: true,
    },
    {
      id: 'fssai',
      label: 'FSSAI License No.',
      value: '21526031003344',
      verified: true,
    },
    {
      id: 'consumption',
      label: 'Consumption Guidance',
      value:
        'Enjoy as a gentle dark chocolate ritual on days that ask for extra kindness. Official daily serving guidance will match final approved packaging.',
      verified: true,
    },
    {
      id: 'storage',
      label: 'Storage',
      value:
        'Store in a cool, dry place away from direct heat and sunlight. Keep pouch zipped or jar tightly closed.',
      verified: true,
    },
    {
      id: 'contact',
      label: 'Manufacturer & Contact',
      value:
        '2/a Saikrupa Plaza, Datta Colony, Shahu Nagar, Jalgaon - 425 001 · +91 80554 11114',
      verified: true,
    },
  ],
  faqs: [
    {
      id: 'diff',
      question: 'What is the difference between Period Bites and Calm Bites?',
      answer:
        'Both are dark chocolate bites with distinct mineral blends: Period Bites include magnesium, sodium, potassium and iron, whereas Calm Bites include magnesium, calcium, sodium and potassium.',
    },
    {
      id: 'ingredients',
      question: 'What ingredients are included in Happy Period Bites?',
      answer:
        'Happy Period Bites combine dark chocolate with blended magnesium, sodium, potassium and iron. The full statutory ingredient and allergen list will publish with final approved packaging.',
    },
    {
      id: 'packaging',
      question: 'How are the chocolate bites packaged?',
      answer:
        'Each bite is individually wrapped in embossed silver foil and finished with a white LOVE YOUR PERIOD DAYS paper band — available in a 10-bite resealable pouch or 15-bite and 28-bite clear screw-cap jars.',
    },
    {
      id: 'storage',
      question: 'How should the chocolates be stored?',
      answer:
        'Store tightly closed in a cool, dry place away from direct heat or sunlight. Period Bites carry a printed shelf life of Best Before 6 Months From Mfg.',
    },
  ],
};

export const PRODUCT_EXPERIENCE_CONTENT: Record<
  FlavourId,
  ProductExperienceContent
> = {
  bergamot: CALM_EXPERIENCE,
  fig: PERIOD_EXPERIENCE,
};

export function getProductExperienceContent(
  flavourId: FlavourId,
): ProductExperienceContent {
  return PRODUCT_EXPERIENCE_CONTENT[flavourId];
}

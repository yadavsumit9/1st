import type { FlavourId } from '../data/products';
import type { LanguageCode } from '../data/happimeContent';
import { getAuthoritativeIngredientHighlights } from '../data/clientIngredientHighlights';

export type ProductDetailSectionId =
  | 'overview'
  | 'ingredients'
  | 'details'
  | 'pack-storage'
  | 'faqs';

export type LittleDetailsAccordionId =
  | 'ingredients-allergens'
  | 'nutrition'
  | 'pack-storage'
  | 'faqs';

export interface ProductDetailNavItem {
  readonly id: 'overview' | 'ingredients' | 'details';
  readonly label: string;
}

export type GalleryFrameKind = 'hero-duo' | 'wrapper' | 'chocolate' | 'label';

export interface ProductGalleryFrame {
  readonly id: string;
  readonly kind: GalleryFrameKind;
  readonly label: string;
  readonly imageSrc: string;
  readonly alt: string;
  readonly objectFit: 'contain' | 'cover';
}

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
  readonly displayWord: 'CALM' | 'PERIOD';
  readonly categoryEyebrow: string;
  readonly heroHeadlineLines: readonly [string, string];
  readonly heroTagline: string;
  readonly heroDescription: string;
  readonly storyEyebrow: string;
  readonly storyHeadlineLines: readonly [string, string];
  readonly storyBody: string;
  readonly infoHeadlineLines: readonly [string, string];
  readonly closingHeadlineLines: readonly string[];
  readonly closingSupporting: string;
  readonly wrapperPaperLabelSrc: string;
  readonly wrapperArtworkName: string;
  readonly gallery: readonly ProductGalleryFrame[];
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
    normalized === 'calm' ||
    normalized === 'bergamot'
  ) {
    return 'bergamot';
  }
  if (
    normalized === 'period-bites' ||
    normalized === 'period' ||
    normalized === 'fig'
  ) {
    return 'fig';
  }
  return null;
}

/**
 * Resolves any incoming section jump (including Footer deep links like 'pack-storage'
 * or 'faqs') into the clean 4-section architecture + target accordion group.
 */
export function resolveInitialDetailTarget(
  section: ProductDetailSectionId | null | undefined,
): {
  sectionId: 'overview' | 'ingredients' | 'details';
  accordionId: LittleDetailsAccordionId | null;
} {
  if (section === 'ingredients') {
    return { sectionId: 'ingredients', accordionId: null };
  }
  if (section === 'pack-storage') {
    return { sectionId: 'details', accordionId: 'pack-storage' };
  }
  if (section === 'faqs') {
    return { sectionId: 'details', accordionId: 'faqs' };
  }
  if (section === 'details') {
    return { sectionId: 'details', accordionId: 'ingredients-allergens' };
  }
  return { sectionId: 'overview', accordionId: null };
}

export function getProductDetailNavItems(
  language: LanguageCode,
): readonly ProductDetailNavItem[] {
  if (language === 'hi') {
    return [
      { id: 'overview', label: 'परिचय' },
      { id: 'ingredients', label: 'सामग्री' },
      { id: 'details', label: 'विवरण' },
    ];
  }
  return [
    { id: 'overview', label: 'Overview' },
    { id: 'ingredients', label: 'Ingredients' },
    { id: 'details', label: 'Details' },
  ];
}

export interface ProductDetailsUiCopy {
  readonly backToCollection: string;
  readonly backShort: string;
  readonly closeAria: string;
  readonly bagLabel: string;
  readonly quantityLabel: string;
  readonly addToBagPrefix: string;
  readonly addedToBagLabel: string;
  readonly previewPriceNote: string;
  readonly quickLinks: {
    readonly ingredients: string;
    readonly nutritionPack: string;
    readonly faqs: string;
  };
  readonly enlargeAria: string;
  readonly closeLightboxAria: string;
  readonly prevFrameAria: string;
  readonly nextFrameAria: string;
  readonly insideEyebrow: string;
  readonly insideHeadline: string;
  readonly insideSupporting: string;
  readonly unwrapActionSealed: string;
  readonly unwrapActionOpen: string;
  readonly unwrapCaptionPrefix: string;
  readonly detailsHeadline: string;
  readonly detailsAccordionTitles: Record<LittleDetailsAccordionId, string>;
  readonly nutritionCols: {
    readonly nutrient: string;
    readonly per100g: string;
    readonly perServing: string;
  };
  readonly allergensLabel: string;
  readonly discoverOtherEyebrow: string;
  readonly exploreOtherPrefix: string;
  readonly stickyBarAdd: string;
}

export function getProductDetailsUiCopy(
  language: LanguageCode,
): ProductDetailsUiCopy {
  if (language === 'hi') {
    return {
      backToCollection: 'कलेक्शन पर वापस जाएं',
      backShort: 'वापस',
      closeAria: 'प्रोडक्ट विवरण बंद करें',
      bagLabel: 'बैग',
      quantityLabel: 'मात्रा',
      addToBagPrefix: 'बैग में जोड़ें',
      addedToBagLabel: 'बैग में जोड़ा गया',
      previewPriceNote: 'प्रीव्यू मूल्य · अंतिम खुदरा मूल्य स्वीकृति के अधीन',
      quickLinks: {
        ingredients: 'सामग्री',
        nutritionPack: 'पोषण और पैक',
        faqs: 'सवाल-जवाब',
      },
      enlargeAria: 'तस्वीर बड़ी देखें',
      closeLightboxAria: 'बड़ी तस्वीर बंद करें',
      prevFrameAria: 'पिछली तस्वीर',
      nextFrameAria: 'अगली तस्वीर',
      insideEyebrow: 'हर बाइट की खूबी',
      insideHeadline: 'Inside Every Bite.',
      insideSupporting: 'समृद्ध डार्क चॉकलेट। चुनिंदा मिनरल्स।',
      unwrapActionSealed: 'पैक देखें',
      unwrapActionOpen: 'खोलें',
      unwrapCaptionPrefix: 'कलात्मक अनरैप अनुक्रम',
      detailsHeadline: 'The Little Details.',
      detailsAccordionTitles: {
        'ingredients-allergens': 'पूर्ण सामग्री और एलर्जेन',
        nutrition: 'पोषण जानकारी',
        'pack-storage': 'पैक और स्टोरेज',
        faqs: 'अक्सर पूछे जाने वाले प्रश्न',
      },
      nutritionCols: {
        nutrient: 'पोषक तत्व',
        per100g: 'प्रति 100 ग्राम',
        perServing: 'प्रति सर्विंग',
      },
      allergensLabel: 'एलर्जेन जानकारी',
      discoverOtherEyebrow: 'हैप्पीमी का दूसरा अनुभव देखें',
      exploreOtherPrefix: 'देखें',
      stickyBarAdd: 'बैग में जोड़ें',
    };
  }

  return {
    backToCollection: 'Back to Collection',
    backShort: 'Back',
    closeAria: 'Close product details',
    bagLabel: 'Bag',
    quantityLabel: 'Quantity',
    addToBagPrefix: 'Add to Bag',
    addedToBagLabel: 'Added to Bag',
    previewPriceNote: 'Preview INR price · Final retail pricing awaits approval',
    quickLinks: {
      ingredients: 'Ingredients',
      nutritionPack: 'Nutrition & Pack',
      faqs: 'FAQs',
    },
    enlargeAria: 'Enlarge product image',
    closeLightboxAria: 'Close enlarged view',
    prevFrameAria: 'Previous image',
    nextFrameAria: 'Next image',
    insideEyebrow: 'The Goodness Inside',
    insideHeadline: 'Inside Every Bite.',
    insideSupporting: 'Rich dark chocolate. Thoughtfully selected minerals.',
    unwrapActionSealed: 'Sealed',
    unwrapActionOpen: 'Unwrap',
    unwrapCaptionPrefix: 'Artistic unwrap sequence',
    detailsHeadline: 'The Little Details.',
    detailsAccordionTitles: {
      'ingredients-allergens': 'Complete Ingredients & Allergens',
      nutrition: 'Nutritional Information',
      'pack-storage': 'Pack & Storage',
      faqs: 'Frequently Asked Questions',
    },
    nutritionCols: {
      nutrient: 'Nutrient',
      per100g: 'Per 100 g',
      perServing: 'Per Serving',
    },
    allergensLabel: 'Allergens',
    discoverOtherEyebrow: 'Discover the Other Side of HappiMe',
    exploreOtherPrefix: 'Explore',
    stickyBarAdd: 'Add to Bag',
  };
}

const CALM_EXPERIENCE: ProductExperienceContent = {
  flavourId: 'bergamot',
  slug: 'calm-bites',
  displayWord: 'CALM',
  categoryEyebrow: '01 / A Little Moment For You',
  heroHeadlineLines: ['When life gets loud,', 'take a little pause.'],
  heroTagline: 'A little bite. A moment of calm.',
  heroDescription:
    "Between the endless thoughts, busy days and everything on your mind, find a little moment that's entirely yours.",
  storyEyebrow: 'Everyday Calm Ritual',
  storyHeadlineLines: ['Between everything,', 'make a moment yours.'],
  storyBody:
    'Life rarely slows down on its own. Happy Calm Bites pair the rich taste of dark chocolate with thoughtfully selected minerals for the quiet pauses you choose to keep between plans, work and everything on your mind.',
  infoHeadlineLines: ['The thought', 'behind every bite.'],
  closingHeadlineLines: ['The world can wait', 'for a little while.'],
  closingSupporting: "Enjoy a little chocolate moment that's entirely yours.",
  wrapperPaperLabelSrc: '/assets/chocolate/calm-bite-paper-label.webp',
  wrapperArtworkName: 'Calm Bite',
  gallery: [
    {
      id: 'calm-hero-duo',
      kind: 'hero-duo',
      label: 'Jar',
      imageSrc: '/assets/product-family/calm-bottle-official.webp',
      alt: 'Happy Calm Bites transparent bottle with Deep Teal label, Dark Teal sealing strip, and authentic Calm Bite foil-wrapped chocolate beside it',
      objectFit: 'contain',
    },
    {
      id: 'calm-wrapper',
      kind: 'wrapper',
      label: 'Wrapper',
      imageSrc: '/assets/chocolate/calm-bite-paper-label.webp',
      alt: 'Authentic Happy Calm Bites individual square silver foil chocolate wrapped in white paper band printed with Calm Bite',
      objectFit: 'contain',
    },
    {
      id: 'calm-chocolate',
      kind: 'chocolate',
      label: 'Chocolate',
      imageSrc: '/assets/product-family/calm-chocolate-backdrop.webp',
      alt: 'Rich dark chocolate bites photographed on Calm Bites Deep Teal backdrop',
      objectFit: 'cover',
    },
    {
      id: 'calm-label',
      kind: 'label',
      label: 'Family',
      imageSrc: '/assets/product-family/calm-family-packshot.webp',
      alt: 'Official Happy Calm Bites Deep Teal product family featuring transparent bottle, resealable pouch, silver foil bites, and dark chocolate',
      objectFit: 'contain',
    },
  ],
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
    'Individually Foil & Paper Wrapped',
    'Magnesium · Calcium · Sodium & Potassium',
  ],
  packSpecs: [
    {
      id: 'format',
      label: 'Packaging Format',
      value: 'Clear screw-cap jar with individually silver-foil and Calm Bite paper-wrapped bites',
      verified: true,
    },
    {
      id: 'storage',
      label: 'Storage',
      value: 'Store in a cool, dry place away from direct heat and sunlight. Keep jar tightly closed.',
      verified: true,
    },
    {
      id: 'net-weight',
      label: 'Net Weight & Bite Count',
      value: 'Pending final verified packaging confirmation',
      verified: false,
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
      value: '2/a Saikrupa Plaza, Datta Colony, Shahu Nagar, Jalgaon - 425 001 · +91 80554 11114',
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
        'Every bite is sealed in embossed silver foil and banded with a white Calm Bite paper sleeve inside a clear reusable screw-cap jar.',
    },
    {
      id: 'storage',
      question: 'How should the chocolates be stored?',
      answer:
        'Keep the jar tightly closed in a cool, dry place away from direct sunlight so every dark chocolate bite stays fresh and snappy.',
    },
  ],
};

const PERIOD_EXPERIENCE: ProductExperienceContent = {
  flavourId: 'fig',
  slug: 'period-bites',
  displayWord: 'PERIOD',
  categoryEyebrow: '02 / A Little Extra Kindness',
  heroHeadlineLines: ['Some days ask for', 'a little more kindness.'],
  heroTagline: 'Little bites. A little extra love.',
  heroDescription:
    'For the days that feel a little different, make room for comfort, chocolate and a little extra love for yourself.',
  storyEyebrow: 'Your Days. Your Pace.',
  storyHeadlineLines: ['Not every day', 'has to feel the same.'],
  storyBody:
    'Some days move at a gentler rhythm, and you do not have to treat them all the same. Happy Period Bites bring together rich dark chocolate and thoughtfully selected minerals for your period-day rituals and personal moments.',
  infoHeadlineLines: ['Thoughtfully made.', 'Beautifully explained.'],
  closingHeadlineLines: ['Your period.', 'Your pace.', 'Your little moment.'],
  closingSupporting:
    'Whatever today feels like, make a little room for yourself.',
  wrapperPaperLabelSrc: '/assets/chocolate/period-bite-paper-label.webp',
  wrapperArtworkName: 'LOVE YOUR PERIOD DAYS',
  gallery: [
    {
      id: 'period-hero-duo',
      kind: 'hero-duo',
      label: 'Jar',
      imageSrc: '/assets/product-family/period-bottle-official.webp',
      alt: 'Happy Period Bites transparent bottle with signature pink label, pink sealing strip, and authentic LOVE YOUR PERIOD DAYS foil-wrapped chocolate beside it',
      objectFit: 'contain',
    },
    {
      id: 'period-wrapper',
      kind: 'wrapper',
      label: 'Wrapper',
      imageSrc: '/assets/chocolate/period-bite-paper-label.webp',
      alt: 'Authentic Happy Period Bites individual square silver foil chocolate wrapped in white paper band printed with LOVE YOUR PERIOD DAYS',
      objectFit: 'contain',
    },
    {
      id: 'period-chocolate',
      kind: 'chocolate',
      label: 'Chocolate',
      imageSrc: '/src/assets/images/chocolate_period_campaign_1796511005464.jpg',
      alt: 'Rich dark chocolate bites photographed on Period Bites signature pink backdrop',
      objectFit: 'cover',
    },
    {
      id: 'period-label',
      kind: 'label',
      label: 'Label',
      imageSrc: '/assets/aistudio/period_label_0bdbe198.png',
      alt: 'Original Happy Period Bites wrap-around jar packaging artwork showing FSSAI Lic No. 21526031003344',
      objectFit: 'contain',
    },
  ],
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
      label: 'Packaging Format',
      value: 'Clear screw-cap jar with pink safety seal and LOVE YOUR PERIOD DAYS foil-wrapped bites',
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
      id: 'storage',
      label: 'Storage',
      value: 'Store in a cool, dry place away from direct heat and sunlight. Keep jar tightly closed.',
      verified: true,
    },
    {
      id: 'net-weight',
      label: 'Net Weight & Bite Count',
      value: 'Pending final verified packaging confirmation',
      verified: false,
    },
    {
      id: 'contact',
      label: 'Manufacturer & Contact',
      value: '2/a Saikrupa Plaza, Datta Colony, Shahu Nagar, Jalgaon - 425 001 · +91 80554 11114',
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
        'Each bite is individually wrapped in embossed silver foil and finished with a white LOVE YOUR PERIOD DAYS paper band inside a clear screw-cap jar.',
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

import type { FlavourId } from './products';

export type LanguageCode = 'en' | 'hi';

export type DiscoverySlot =
  | 'upper-left'
  | 'lower-left'
  | 'upper-right'
  | 'lower-right';

export type IngredientMarkerKind =
  | 'cocoa'
  | 'magnesium'
  | 'calcium'
  | 'electrolytes'
  | 'iron';

export interface ProductIngredientHighlight {
  readonly id: string;
  readonly number: '01' | '02' | '03' | '04';
  readonly slot: DiscoverySlot;
  readonly marker: IngredientMarkerKind;
  readonly title: string;
  readonly description: string;
}

export interface ProductLocalizedCopy {
  readonly id: FlavourId;
  readonly indexLabel: '01' | '02';
  readonly editionLabel: string;
  readonly name: string;
  readonly shortName: string;
  readonly subtitle: string;
  readonly heroEyebrow: string;
  readonly heroTagline: string;
  readonly heroDescription: string;
  readonly storyEyebrow: string;
  readonly storyHeadlineLines: readonly [string, string, string];
  readonly storyDescription: string;
  readonly storyCtaLabel: string;
  readonly storyInfoStrip: readonly [
    { readonly line1: string; readonly line2: string },
    { readonly line1: string; readonly line2: string },
    { readonly line1: string; readonly line2: string },
  ];
  readonly storyPanelIdLine1: string;
  readonly storyPanelIdLine2: string;
  readonly discoveryControlsSubtitle: string;
  readonly discoveryHighlights: readonly [
    ProductIngredientHighlight,
    ProductIngredientHighlight,
    ProductIngredientHighlight,
    ProductIngredientHighlight,
  ];
  readonly collectionTagline: string;
  readonly collectionDescription: string;
  readonly collectionAttributes: readonly string[];
  readonly pairingWorldLabel: string;
  readonly modalIngredientSummary: string;
  readonly modalLegalDeclarationNote: string;
  readonly modalCategoryLabel: string;
  readonly modalNutritionNote: string;
  readonly modalPackStorageNote: string;
  readonly plateCaption: string;
}

export interface RitualLocalizedChapter {
  readonly id: 'anticipation' | 'unwrap' | 'enjoy';
  readonly number: '01' | '02' | '03';
  readonly label: string;
  readonly heading: string;
  readonly body: string;
  readonly targetProgress: number;
}

export interface CraftPillarCopy {
  readonly number: '01' | '02' | '03' | '04';
  readonly title: string;
  readonly detail: string;
}

export interface HappiMeLocaleBundle {
  readonly lang: LanguageCode;
  readonly htmlLang: string;
  readonly brand: {
    readonly name: string;
    readonly location: string;
    readonly tagline: string;
    readonly description: string;
    readonly marqueeItems: readonly string[];
  };
  readonly nav: {
    readonly overview: string;
    readonly story: string;
    readonly discover: string;
    readonly ritual: string;
    readonly collection: string;
    readonly ourStory: string;
    readonly bag: string;
    readonly viewing: string;
    readonly activeProduct: string;
    readonly languageLabel: string;
    readonly openMenuAria: string;
    readonly closeMenuAria: string;
  };
  readonly hero: {
    readonly buyNowPrefix: string;
    readonly discoverCta: string;
    readonly prevProductAria: string;
    readonly nextProductAria: string;
    readonly selectorRegionAria: string;
  };
  readonly discovery: {
    readonly eyebrowPrefix: string;
    readonly headline: string;
    readonly subtitle: string;
    readonly selectorGroupAria: string;
  };
  readonly ritual: {
    readonly eyebrowPrefix: string;
    readonly headlineLines: readonly [string, string, string];
    readonly supportingLine1: string;
    readonly supportingLine2: string;
    readonly discoverCta: string;
    readonly productDetailsCta: string;
    readonly stageDisclosureSuffix: string;
    readonly chapters: readonly [
      RitualLocalizedChapter,
      RitualLocalizedChapter,
      RitualLocalizedChapter,
    ];
    readonly specLabels: {
      readonly ingredients: string;
      readonly category: string;
      readonly nutrition: string;
      readonly pack: string;
    };
    readonly specHeadings: {
      readonly highlightsPrefix: string;
      readonly categoryValue: string;
      readonly nutritionPending: string;
      readonly packPending: string;
    };
  };
  readonly collection: {
    readonly eyebrow: string;
    readonly headline: string;
    readonly description: string;
    readonly activeFocus: string;
    readonly setFocus: string;
    readonly specsButton: string;
    readonly addToBagPrefix: string;
    readonly previewPriceBadge: string;
    readonly pairingEyebrow: string;
    readonly pairingHeadline: string;
    readonly pairingDescription: string;
    readonly pairingPreviewPriceNote: string;
    readonly quickPairingsLabel: string;
    readonly presetLabels: {
      readonly duo: { readonly desktop: string; readonly mobile: string; readonly sublabel: string };
      readonly 'calm-focus': { readonly desktop: string; readonly mobile: string; readonly sublabel: string };
      readonly 'share': { readonly desktop: string; readonly mobile: string; readonly sublabel: string };
    };
    readonly perPackSuffix: string;
    readonly lineTotalLabel: string;
    readonly packSingular: string;
    readonly packPlural: string;
    readonly selectedSuffix: string;
    readonly calmShort: string;
    readonly periodShort: string;
    readonly addSelectionPrefix: string;
    readonly modal: {
      readonly closeAria: string;
      readonly highlightsLabel: string;
      readonly ingredientHighlightsHeading: string;
      readonly legalDeclarationHeading: string;
      readonly categoryNutritionHeading: string;
      readonly packStorageHeading: string;
      readonly previewInrBadge: string;
      readonly addToBagPrefix: string;
    };
  };
  readonly finale: {
    readonly eyebrow: string;
    readonly sectionTag: string;
    readonly headline: string;
    readonly description: string;
    readonly calmWorldLabel: string;
    readonly calmTitle: string;
    readonly calmTagline: string;
    readonly calmExplore: string;
    readonly periodWorldLabel: string;
    readonly periodTitle: string;
    readonly periodTagline: string;
    readonly periodExplore: string;
    readonly signature: string;
    readonly cta: string;
  };
  readonly brandStory: {
    readonly eyebrowPrefix: string;
    readonly sectionName: string;
    readonly headlineLines: readonly [string, string];
    readonly supportingHeadline: string;
    readonly brandMessage: string;
    readonly captionOne: string;
    readonly captionOneSub: string;
    readonly captionTwo: string;
    readonly captionTwoSub: string;
    readonly captionThree: string;
    readonly captionThreeSub: string;
    readonly everydayHeading: string;
    readonly everydayBody: string;
    readonly calmCompositionLabel: string;
    readonly calmCompositionList: string;
    readonly periodCompositionLabel: string;
    readonly periodCompositionList: string;
    readonly viewProductInfoCta: string;
    readonly closingLineOne: string;
    readonly closingLineTwo: string;
    readonly closingCta: string;
    readonly pillars: readonly [
      CraftPillarCopy,
      CraftPillarCopy,
      CraftPillarCopy,
      CraftPillarCopy,
    ];
  };
  readonly cart: {
    readonly title: string;
    readonly closeAria: string;
    readonly emptyHeadline: string;
    readonly emptyDescription: string;
    readonly addPrefix: string;
    readonly removeLabel: string;
    readonly subtotalLabel: string;
    readonly previewNotice: string;
    readonly approvedNotice: string;
    readonly checkoutDisabledPreview: string;
    readonly checkoutDisabledNoGateway: string;
  };
  readonly footer: {
    readonly motionReduced: string;
    readonly motionFull: string;
    readonly storefrontNote: string;
  };
  readonly mobileSticky: {
    readonly categoryLabel: string;
    readonly buyNow: string;
  };
  readonly products: Record<FlavourId, ProductLocalizedCopy>;
}

/**
 * Centralized HappiMe Bilingual Content Repository (English default + natural Hindi).
 *
 * Strict compliance rules enforced across both locales:
 * - Happy Calm Bites (bergamot): Dark Chocolate, Blended Magnesium, Blended Calcium, Sodium & Potassium (NO Iron).
 * - Happy Period Bites (fig): Dark Chocolate, Blended Magnesium, Sodium & Potassium, Blended Iron (NO Calcium).
 * - Zero unverified physiological, medical, PMS/pain-relief, hormonal, or neuroprotective claims.
 * - Zero invented cocoa %, mineral quantities (mg/mcg), calories, weights, serving sizes, allergens, or shelf life.
 * - Client's original unverified proposed benefit statements remain archived strictly in /docs/client-content-review.md.
 */
export const HAPPIME_CONTENT: Record<LanguageCode, HappiMeLocaleBundle> = {
  en: {
    lang: 'en',
    htmlLang: 'en-IN',
    brand: {
      name: 'HappiMe',
      location: 'India',
      tagline: 'Small Bites. Lasting Happiness.',
      description:
        'At HappiMe, we believe the little moments matter. Our two dark chocolate experiences bring together rich cocoa and selected minerals for everyday moments of self-care.',
      marqueeItems: [
        'A LITTLE HAPPINESS IN EVERY BITE',
        'SMALL BITES. LASTING HAPPINESS.',
        'HAPPY CALM BITES',
        'HAPPY PERIOD BITES',
        'DARK CHOCOLATE BITES',
        'HappiMe INDIA',
      ],
    },
    nav: {
      overview: 'Overview',
      story: 'Story',
      discover: 'Discover',
      ritual: 'The Ritual',
      collection: 'Collection',
      ourStory: 'Our Story',
      bag: 'Bag',
      viewing: 'Viewing',
      activeProduct: 'Active Product',
      languageLabel: 'Language',
      openMenuAria: 'Open navigation menu',
      closeMenuAria: 'Close navigation menu',
    },
    hero: {
      buyNowPrefix: 'Buy Now',
      discoverCta: 'Discover the Bites',
      prevProductAria: 'Previous product',
      nextProductAria: 'Next product',
      selectorRegionAria: 'HappiMe product selector',
    },
    discovery: {
      eyebrowPrefix: 'Inside Every Bite',
      headline: 'More Than Just Chocolate.',
      subtitle: 'Discover what goes into your favourite HappiMe Bites.',
      selectorGroupAria: 'Select HappiMe dark chocolate product',
    },
    ritual: {
      eyebrowPrefix: 'The HappiMe Ritual',
      headlineLines: ['Unwrap', 'a little', 'happiness.'],
      supportingLine1: 'A little dark chocolate.',
      supportingLine2: "A moment that's entirely yours.",
      discoverCta: 'Discover the Bites',
      productDetailsCta: 'Product Details',
      stageDisclosureSuffix: 'Artistic Unwrap Visualisation',
      chapters: [
        {
          id: 'anticipation',
          number: '01',
          label: 'Anticipation',
          heading: 'Something delicious awaits.',
          body: 'Every HappiMe Bite begins with the rich taste of dark chocolate.',
          targetProgress: 0.22,
        },
        {
          id: 'unwrap',
          number: '02',
          label: 'Unwrap',
          heading: 'Discover your chocolate moment.',
          body: 'Unwrap a little moment of happiness and discover the chocolate within.',
          targetProgress: 0.52,
        },
        {
          id: 'enjoy',
          number: '03',
          label: 'Enjoy',
          heading: 'Small Bites. Lasting Happiness.',
          body: 'Enjoy the rich taste of dark chocolate and discover your favourite HappiMe edition.',
          targetProgress: 0.74,
        },
      ],
      specLabels: {
        ingredients: 'Ingredient Information',
        category: 'Product Category',
        nutrition: 'Nutritional Details',
        pack: 'Pack & Storage',
      },
      specHeadings: {
        highlightsPrefix: 'Key Ingredient Highlights',
        categoryValue: 'Dark Chocolate Bites',
        nutritionPending: 'Pending Verification',
        packPending: 'Specs Pending Approval',
      },
    },
    collection: {
      eyebrow: 'HappiMe Collection · India',
      headline: 'Two Products. One HappiMe.',
      description:
        'Discover two distinctive dark chocolate experiences, each created for your everyday moments.',
      activeFocus: 'Active Focus',
      setFocus: 'Set Focus',
      specsButton: 'Product Details',
      addToBagPrefix: 'Add to Bag',
      previewPriceBadge: 'Preview Price',
      pairingEyebrow: 'The HappiMe Pairing',
      pairingHeadline: 'Bring Home More Happiness.',
      pairingDescription:
        'Two distinctive chocolate experiences. Choose your favourites and create your own HappiMe combination.',
      pairingPreviewPriceNote:
        'Preview prices shown in INR (₹) while final retail pricing awaits approval.',
      quickPairingsLabel: 'Choose Your Combination',
      presetLabels: {
        duo: {
          desktop: 'Signature Duo',
          mobile: 'Duo Pack',
          sublabel: '1 Calm · 1 Period',
        },
        'calm-focus': {
          desktop: 'Calm Trio',
          mobile: 'Calm Trio',
          sublabel: '2 Calm · 1 Period',
        },
        'share': {
          desktop: 'HappiMe 4-Pack',
          mobile: '4-Pack',
          sublabel: '2 Calm · 2 Period',
        },
      },
      perPackSuffix: '/ pack',
      lineTotalLabel: 'Line Total',
      packSingular: 'Pack',
      packPlural: 'Packs',
      selectedSuffix: 'Selected',
      calmShort: 'Calm',
      periodShort: 'Period',
      addSelectionPrefix: 'Add Selection',
      modal: {
        closeAria: 'Close product specifications',
        highlightsLabel: 'Key Highlights',
        ingredientHighlightsHeading: 'Client-Provided Ingredient Highlights',
        legalDeclarationHeading: 'Complete Legal Ingredient Declaration',
        categoryNutritionHeading: 'Category & Nutritional Information',
        packStorageHeading: 'Pack & Storage Details',
        previewInrBadge: 'Preview Price (INR)',
        addToBagPrefix: 'Add to Bag',
      },
    },
    finale: {
      eyebrow: 'HappiMe · Dark Chocolate Bites',
      sectionTag: 'Two Worlds. One Happiness.',
      headline: 'Choose Your Happiness.',
      description:
        "Two distinctive dark chocolate experiences. One little moment that's yours.",
      calmWorldLabel: '01 · Calm World',
      calmTitle: 'Happy Calm Bites',
      calmTagline: 'Your little everyday pause.',
      calmExplore: 'Explore Calm Bites',
      periodWorldLabel: '02 · Period World',
      periodTitle: 'Happy Period Bites',
      periodTagline: 'Your moment. Your chocolate.',
      periodExplore: 'Explore Period Bites',
      signature: 'Small Bites. Lasting Happiness.',
      cta: 'Find Your HappiMe',
    },
    brandStory: {
      eyebrowPrefix: 'About HappiMe',
      sectionName: 'The HappiMe Difference',
      headlineLines: ['Small Bites.', 'Thoughtfully Made.'],
      supportingHeadline: 'Dark chocolate. Selected minerals. Little everyday moments.',
      brandMessage:
        "HappiMe brings together the rich taste of dark chocolate and selected mineral ingredients in two distinctive chocolate experiences, created for life's little moments.",
      captionOne: '01 / The Richness of Dark Chocolate',
      captionOneSub: 'Artistic chocolate photography',
      captionTwo: '02 / Two Distinctive HappiMe Experiences',
      captionTwoSub: 'Happy Calm Bites · Happy Period Bites',
      captionThree: '03 / Little Everyday Moments',
      captionThreeSub: 'Artistic lifestyle representation',
      everydayHeading: 'Two Formulations. One Standard of Care.',
      everydayBody:
        'Each HappiMe edition pairs rich dark chocolate with its own selected mineral blend—presented in distinct blue and pink packaging so every choice feels clear and personal.',
      calmCompositionLabel: '01 · Happy Calm Bites',
      calmCompositionList: 'Dark Chocolate · Blended Magnesium · Blended Calcium · Sodium & Potassium',
      periodCompositionLabel: '02 · Happy Period Bites',
      periodCompositionList: 'Dark Chocolate · Blended Magnesium · Sodium & Potassium · Blended Iron',
      viewProductInfoCta: 'View product information',
      closingLineOne: 'Small Bites.',
      closingLineTwo: 'Lasting Happiness.',
      closingCta: 'Discover the Bites',
      pillars: [
        {
          number: '01',
          title: 'Little Everyday Moments',
          detail:
            "Happiness doesn't always need a big occasion. HappiMe is created for the little moments you make for yourself.",
        },
        {
          number: '02',
          title: 'Made with Dark Chocolate',
          detail:
            'Discover the rich taste of cocoa in delicious dark chocolate bites, created for moments worth enjoying.',
        },
        {
          number: '03',
          title: 'Thoughtfully Selected Minerals',
          detail:
            'Happy Calm Bites and Happy Period Bites bring together dark chocolate and their own selected mineral blends.',
        },
        {
          number: '04',
          title: 'Food Quality & Transparency',
          detail:
            'Discover what goes into your HappiMe Bites through clear ingredient and product information.',
        },
      ],
    },
    cart: {
      title: 'Shopping Bag',
      closeAria: 'Close shopping bag',
      emptyHeadline: 'Your bag is empty.',
      emptyDescription:
        'Discover Happy Calm Bites and Happy Period Bites — two distinctive dark chocolate experiences.',
      addPrefix: 'Add',
      removeLabel: 'Remove',
      subtotalLabel: 'Subtotal (INR)',
      previewNotice:
        'Preview prices are displayed in Indian Rupees (INR) to demonstrate bag calculations. Final retail pricing is pending approval, and live checkout is disabled.',
      approvedNotice:
        'Local bag saved in your browser. Final Indian payment gateway and shipping checkout are not yet connected in this preview.',
      checkoutDisabledPreview: 'Checkout Disabled — Preview Pricing Only',
      checkoutDisabledNoGateway: 'Checkout Unavailable (No Payment Gateway Connected)',
    },
    footer: {
      motionReduced: 'Motion: Reduced',
      motionFull: 'Motion: Full',
      storefrontNote: 'Dark Chocolate Bites · Preview Storefront · INR (₹)',
    },
    mobileSticky: {
      categoryLabel: 'Dark Chocolate',
      buyNow: 'Buy Now',
    },
    products: {
      bergamot: {
        id: 'bergamot',
        indexLabel: '01',
        editionLabel: 'Product 01',
        name: 'Happy Calm Bites',
        shortName: 'Calm Bites',
        subtitle: 'Dark Chocolate Bites',
        heroEyebrow: 'PRODUCT 01 · DARK CHOCOLATE BITES',
        heroTagline: 'A little pause. A little happiness.',
        heroDescription:
          'Discover delicious dark chocolate combined with a mineral blend, made for those little everyday moments you take for yourself.',
        storyEyebrow: 'HappiMe STORY • PRODUCT 01',
        storyHeadlineLines: ['Little Bites.', 'Meaningful', 'Moments.'],
        storyDescription:
          "Happiness doesn't always need a big occasion. HappiMe Calm Bites bring together the rich taste of dark chocolate with a carefully selected mineral blend for life's everyday pauses.",
        storyCtaLabel: 'DISCOVER CALM BITES',
        storyInfoStrip: [
          { line1: 'DARK', line2: 'CHOCOLATE' },
          { line1: 'MAGNESIUM', line2: '& CALCIUM' },
          { line1: 'SODIUM &', line2: 'POTASSIUM' },
        ],
        storyPanelIdLine1: 'PRODUCT 01',
        storyPanelIdLine2: 'HAPPY CALM BITES',
        discoveryControlsSubtitle:
          'Dark chocolate combined with blended magnesium, calcium, sodium and potassium.',
        discoveryHighlights: [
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
        collectionTagline: 'Your little everyday pause.',
        collectionDescription:
          'Delicious dark chocolate combined with a mineral blend featuring magnesium, calcium, sodium and potassium.',
        collectionAttributes: [
          'Dark Chocolate',
          'Blended Magnesium',
          'Blended Calcium',
          'Sodium & Potassium',
        ],
        pairingWorldLabel: '01 · Calm World',
        modalIngredientSummary:
          'Dark Chocolate, Blended Magnesium, Blended Calcium, Sodium & Potassium.',
        modalLegalDeclarationNote:
          'Complete FSSAI ingredient declaration (with all ingredients in descending order, mineral forms, and allergens) will be published upon final packaging approval.',
        modalCategoryLabel: 'Dark Chocolate Bites · Product 01 · India',
        modalNutritionNote:
          'Verified nutritional information panel is pending laboratory and final packaging confirmation.',
        modalPackStorageNote:
          'Verified net weight, serving size, shelf life, and storage guidance will be published from final approved packaging.',
        plateCaption: 'Plate 02 — Happy Calm Bites Preview',
      },
      fig: {
        id: 'fig',
        indexLabel: '02',
        editionLabel: 'Product 02',
        name: 'Happy Period Bites',
        shortName: 'Period Bites',
        subtitle: 'Dark Chocolate Bites',
        heroEyebrow: 'PRODUCT 02 · DARK CHOCOLATE BITES',
        heroTagline: 'Your moment. Your chocolate.',
        heroDescription:
          'Enjoy a delicious dark chocolate experience with a mineral blend, created for your little moments of self-care during your period.',
        storyEyebrow: 'HappiMe STORY • PRODUCT 02',
        storyHeadlineLines: ['Little Bites.', 'Meaningful', 'Moments.'],
        storyDescription:
          "Happiness doesn't always need a big occasion. HappiMe Period Bites bring together rich dark chocolate and a carefully selected mineral blend for your moments of self-care.",
        storyCtaLabel: 'DISCOVER PERIOD BITES',
        storyInfoStrip: [
          { line1: 'DARK', line2: 'CHOCOLATE' },
          { line1: 'MAGNESIUM', line2: '& IRON' },
          { line1: 'SODIUM &', line2: 'POTASSIUM' },
        ],
        storyPanelIdLine1: 'PRODUCT 02',
        storyPanelIdLine2: 'HAPPY PERIOD BITES',
        discoveryControlsSubtitle:
          'Dark chocolate combined with blended magnesium, sodium, potassium and iron.',
        discoveryHighlights: [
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
        collectionTagline: "A chocolate moment that's yours.",
        collectionDescription:
          'Delicious dark chocolate combined with a mineral blend featuring magnesium, sodium, potassium and iron.',
        collectionAttributes: [
          'Dark Chocolate',
          'Blended Magnesium',
          'Sodium & Potassium',
          'Blended Iron',
        ],
        pairingWorldLabel: '02 · Period World',
        modalIngredientSummary:
          'Dark Chocolate, Blended Magnesium, Sodium & Potassium, Blended Iron.',
        modalLegalDeclarationNote:
          'Complete FSSAI ingredient declaration (with all ingredients in descending order, mineral forms, and allergens) will be published upon final packaging approval.',
        modalCategoryLabel: 'Dark Chocolate Bites · Product 02 · India',
        modalNutritionNote:
          'Verified nutritional information panel is pending laboratory and final packaging confirmation.',
        modalPackStorageNote:
          'Verified net weight, serving size, shelf life, and storage guidance will be published from final approved packaging.',
        plateCaption: 'Plate 02 — Happy Period Bites Preview',
      },
    },
  },
  hi: {
    lang: 'hi',
    htmlLang: 'hi-IN',
    brand: {
      name: 'HappiMe',
      location: 'भारत',
      tagline: 'छोटी बाइट्स। बड़ी खुशियाँ।',
      description:
        'HappiMe का मानना है कि छोटे-छोटे पल सबसे खास होते हैं। हमारी दो खास डार्क चॉकलेट बाइट्स स्वादिष्ट कोको और चुने हुए मिनरल्स का मेल हैं।',
      marqueeItems: [
        'हर बाइट में थोड़ी सी खुशी',
        'छोटी बाइट्स। बड़ी खुशियाँ।',
        'HAPPY CALM BITES',
        'HAPPY PERIOD BITES',
        'डार्क चॉकलेट बाइट्स',
        'HappiMe भारत',
      ],
    },
    nav: {
      overview: 'मुख्य पृष्ठ',
      story: 'कहानी',
      discover: 'खोजें',
      ritual: 'अनुभव',
      collection: 'कलेक्शन',
      ourStory: 'हमारे बारे में',
      bag: 'बैग',
      viewing: 'देख रहे हैं',
      activeProduct: 'चुना हुआ प्रोडक्ट',
      languageLabel: 'भाषा',
      openMenuAria: 'मेनू खोलें',
      closeMenuAria: 'मेनू बंद करें',
    },
    hero: {
      buyNowPrefix: 'अभी खरीदें',
      discoverCta: 'और जानें',
      prevProductAria: 'पिछला प्रोडक्ट',
      nextProductAria: 'अगला प्रोडक्ट',
      selectorRegionAria: 'HappiMe प्रोडक्ट चुनें',
    },
    discovery: {
      eyebrowPrefix: 'हर बाइट के अंदर',
      headline: 'सिर्फ चॉकलेट से कुछ ज़्यादा।',
      subtitle: 'जानिए आपकी पसंदीदा HappiMe Bites में क्या शामिल है।',
      selectorGroupAria: 'HappiMe डार्क चॉकलेट प्रोडक्ट चुनें',
    },
    ritual: {
      eyebrowPrefix: 'HappiMe चॉकलेट अनुभव',
      headlineLines: ['खोलिए', 'खुशी का', 'एक पल।'],
      supportingLine1: 'थोड़ी सी डार्क चॉकलेट।',
      supportingLine2: 'एक पल, जो सिर्फ आपका है।',
      discoverCta: 'बाइट्स देखें',
      productDetailsCta: 'प्रोडक्ट की जानकारी',
      stageDisclosureSuffix: 'कलात्मक दृश्य प्रस्तुति',
      chapters: [
        {
          id: 'anticipation',
          number: '01',
          label: 'शुरुआत',
          heading: 'कुछ स्वादिष्ट आपका इंतज़ार कर रहा है।',
          body: 'हर HappiMe बाइट की शुरुआत डार्क चॉकलेट के भरपूर स्वाद से होती है।',
          targetProgress: 0.22,
        },
        {
          id: 'unwrap',
          number: '02',
          label: 'खोलें',
          heading: 'चॉकलेट का अपना पल खोजें।',
          body: 'रैपर खोलें और अंदर छिपी स्वादिष्ट डार्क चॉकलेट का आनंद लें।',
          targetProgress: 0.52,
        },
        {
          id: 'enjoy',
          number: '03',
          label: 'आनंद लें',
          heading: 'छोटी बाइट्स। बड़ी खुशियाँ।',
          body: 'डार्क चॉकलेट के भरपूर स्वाद का आनंद लें और अपनी पसंदीदा HappiMe बाइट चुनें।',
          targetProgress: 0.74,
        },
      ],
      specLabels: {
        ingredients: 'सामग्री की जानकारी',
        category: 'प्रोडक्ट श्रेणी',
        nutrition: 'पोषण संबंधी जानकारी',
        pack: 'पैक और स्टोरेज',
      },
      specHeadings: {
        highlightsPrefix: 'मुख्य सामग्री',
        categoryValue: 'डार्क चॉकलेट बाइट्स',
        nutritionPending: 'पुष्टि प्रक्रिया में',
        packPending: 'पैकेजिंग अनुमोदन लंबित',
      },
    },
    collection: {
      eyebrow: 'HappiMe कलेक्शन · भारत',
      headline: 'दो प्रोडक्ट्स। एक HappiMe।',
      description:
        'दो खास डार्क चॉकलेट अनुभव, जो आपके रोज़मर्रा के छोटे-छोटे पलों के लिए बनाए गए हैं।',
      activeFocus: 'चुना हुआ',
      setFocus: 'चुनें',
      specsButton: 'प्रोडक्ट की जानकारी',
      addToBagPrefix: 'बैग में डालें',
      previewPriceBadge: 'प्रीव्यू कीमत',
      pairingEyebrow: 'HappiMe पेयरिंग',
      pairingHeadline: 'घर लाइए और भी खुशियाँ।',
      pairingDescription:
        'दो खास चॉकलेट अनुभव। अपनी पसंद चुनें और अपना HappiMe कॉम्बिनेशन बनाएँ।',
      pairingPreviewPriceNote:
        'अंतिम कीमत तय होने तक प्रीव्यू कीमत रुपये (₹) में दिखाई गई है।',
      quickPairingsLabel: 'अपना कॉम्बिनेशन चुनें',
      presetLabels: {
        duo: {
          desktop: 'सिग्नेचर डुओ',
          mobile: 'डुओ पैक',
          sublabel: '1 Calm · 1 Period',
        },
        'calm-focus': {
          desktop: 'Calm ट्रायो',
          mobile: 'Calm ट्रायो',
          sublabel: '2 Calm · 1 Period',
        },
        'share': {
          desktop: 'HappiMe 4-पैक',
          mobile: '4-पैक',
          sublabel: '2 Calm · 2 Period',
        },
      },
      perPackSuffix: '/ पैक',
      lineTotalLabel: 'कुल कीमत',
      packSingular: 'पैक',
      packPlural: 'पैक',
      selectedSuffix: 'चुने गए',
      calmShort: 'Calm',
      periodShort: 'Period',
      addSelectionPrefix: 'बैग में डालें',
      modal: {
        closeAria: 'प्रोडक्ट की जानकारी बंद करें',
        highlightsLabel: 'मुख्य बातें',
        ingredientHighlightsHeading: 'मुख्य सामग्री की झलक',
        legalDeclarationHeading: 'पूर्ण कानूनी सामग्री सूची',
        categoryNutritionHeading: 'श्रेणी और पोषण जानकारी',
        packStorageHeading: 'पैक और स्टोरेज जानकारी',
        previewInrBadge: 'प्रीव्यू कीमत (INR)',
        addToBagPrefix: 'बैग में डालें',
      },
    },
    finale: {
      eyebrow: 'HappiMe · डार्क चॉकलेट बाइट्स',
      sectionTag: 'दो दुनिया। एक खुशी।',
      headline: 'अपनी खुशी चुनें।',
      description:
        'दो खास डार्क चॉकलेट अनुभव। एक छोटा सा पल, जो सिर्फ आपका है।',
      calmWorldLabel: '01 · Calm वर्ल्ड',
      calmTitle: 'Happy Calm Bites',
      calmTagline: 'रोज़मर्रा का आपका छोटा सा विराम।',
      calmExplore: 'Calm Bites देखें',
      periodWorldLabel: '02 · Period वर्ल्ड',
      periodTitle: 'Happy Period Bites',
      periodTagline: 'आपका पल। आपकी चॉकलेट।',
      periodExplore: 'Period Bites देखें',
      signature: 'छोटी बाइट्स। बड़ी खुशियाँ।',
      cta: 'अपना HappiMe चुनें',
    },
    brandStory: {
      eyebrowPrefix: 'HappiMe के बारे में',
      sectionName: 'खास पहचान',
      headlineLines: ['छोटी-सी बाइट।', 'सोच-समझकर बनाई गई।'],
      supportingHeadline: 'डार्क चॉकलेट, चुने हुए मिनरल्स और रोज़मर्रा के छोटे-छोटे खुशी के पल।',
      brandMessage:
        'HappiMe डार्क चॉकलेट के भरपूर स्वाद और चुने हुए मिनरल्स को दो खास चॉकलेट अनुभवों में साथ लाता है — आपके रोज़मर्रा के पलों के लिए।',
      captionOne: '01 / डार्क चॉकलेट का भरपूर स्वाद',
      captionOneSub: 'कलात्मक चॉकलेट फोटोग्राफी',
      captionTwo: '02 / HappiMe के दो खास अनुभव',
      captionTwoSub: 'Happy Calm Bites · Happy Period Bites',
      captionThree: '03 / रोज़मर्रा के छोटे पल',
      captionThreeSub: 'कलात्मक लाइफस्टाइल दृश्य',
      everydayHeading: 'दो अलग मिश्रण। एक ही सोच।',
      everydayBody:
        'हर HappiMe अनुभव में डार्क चॉकलेट के साथ अलग चुने हुए मिनरल्स शामिल हैं — नीली और गुलाबी पैकेजिंग में, ताकि आपकी पसंद हमेशा स्पष्ट रहे।',
      calmCompositionLabel: '01 · Happy Calm Bites',
      calmCompositionList: 'डार्क चॉकलेट · मैग्नीशियम · कैल्शियम · सोडियम और पोटैशियम',
      periodCompositionLabel: '02 · Happy Period Bites',
      periodCompositionList: 'डार्क चॉकलेट · मैग्नीशियम · सोडियम और पोटैशियम · आयरन',
      viewProductInfoCta: 'प्रोडक्ट की जानकारी देखें',
      closingLineOne: 'छोटी सी बाइट।',
      closingLineTwo: 'बड़ी खुशी।',
      closingCta: 'HappiMe Bites देखें',
      pillars: [
        {
          number: '01',
          title: 'रोज़मर्रा के खुशी के पल',
          detail:
            'खुशी के लिए हमेशा किसी बड़े मौके की ज़रूरत नहीं होती। HappiMe आपके अपने छोटे-छोटे पलों के लिए है।',
        },
        {
          number: '02',
          title: 'डार्क चॉकलेट से बनी',
          detail:
            'कोको के भरपूर स्वाद के साथ स्वादिष्ट डार्क चॉकलेट बाइट्स का आनंद लें।',
        },
        {
          number: '03',
          title: 'चुने हुए मिनरल्स',
          detail:
            'Happy Calm Bites और Happy Period Bites में डार्क चॉकलेट के साथ अलग-अलग चुने हुए मिनरल्स का मिश्रण है।',
        },
        {
          number: '04',
          title: 'गुणवत्ता और सही जानकारी',
          detail:
            'जानिए आपकी HappiMe Bites में क्या शामिल है और प्रोडक्ट से जुड़ी जानकारी आसानी से देखें।',
        },
      ],
    },
    cart: {
      title: 'शॉपिंग बैग',
      closeAria: 'शॉपिंग बैग बंद करें',
      emptyHeadline: 'आपका बैग खाली है।',
      emptyDescription:
        'Happy Calm Bites और Happy Period Bites देखें — दो स्वादिष्ट डार्क चॉकलेट अनुभव।',
      addPrefix: 'जोड़ें:',
      removeLabel: 'हटाएँ',
      subtotalLabel: 'कुल कीमत (INR)',
      previewNotice:
        'बैग की गणना दिखाने के लिए प्रीव्यू कीमत रुपये (INR) में दी गई है। अंतिम कीमत अनुमोदन के अधीन है और लाइव चेकआउट अभी बंद है।',
      approvedNotice:
        'आपका बैग ब्राउज़र में सहेजा गया है। इस प्रीव्यू में पेमेंट गेटवे और शिपिंग चेकआउट अभी जुड़ा नहीं है।',
      checkoutDisabledPreview: 'चेकआउट बंद है — केवल प्रीव्यू कीमत',
      checkoutDisabledNoGateway: 'चेकआउट उपलब्ध नहीं है',
    },
    footer: {
      motionReduced: 'एनीमेशन: कम',
      motionFull: 'एनीमेशन: पूरा',
      storefrontNote: 'डार्क चॉकलेट बाइट्स · प्रीव्यू स्टोरफ्रंट · INR (₹)',
    },
    mobileSticky: {
      categoryLabel: 'डार्क चॉकलेट',
      buyNow: 'अभी खरीदें',
    },
    products: {
      bergamot: {
        id: 'bergamot',
        indexLabel: '01',
        editionLabel: 'प्रोडक्ट 01',
        name: 'Happy Calm Bites',
        shortName: 'Calm Bites',
        subtitle: 'डार्क चॉकलेट बाइट्स',
        heroEyebrow: 'प्रोडक्ट 01 · डार्क चॉकलेट बाइट्स',
        heroTagline: 'थोड़ा सा समय, थोड़ी सी खुशी।',
        heroDescription:
          'स्वादिष्ट डार्क चॉकलेट और चुने हुए मिनरल्स का मेल, आपके रोज़मर्रा के छोटे-छोटे पलों के लिए।',
        storyEyebrow: 'HappiMe कहानी • प्रोडक्ट 01',
        storyHeadlineLines: ['छोटी सी बाइट।', 'खुशी के', 'खास पल।'],
        storyDescription:
          'खुशी के लिए हमेशा किसी बड़े मौके की ज़रूरत नहीं होती। HappiMe Calm Bites स्वादिष्ट डार्क चॉकलेट और चुने हुए मिनरल्स का मेल है, आपके रोज़मर्रा के खास पलों के लिए।',
        storyCtaLabel: 'CALM BITES देखें',
        storyInfoStrip: [
          { line1: 'डार्क', line2: 'चॉकलेट' },
          { line1: 'मैग्नीशियम', line2: 'और कैल्शियम' },
          { line1: 'सोडियम और', line2: 'पोटैशियम' },
        ],
        storyPanelIdLine1: 'प्रोडक्ट 01',
        storyPanelIdLine2: 'HAPPY CALM BITES',
        discoveryControlsSubtitle:
          'डार्क चॉकलेट के साथ मैग्नीशियम, कैल्शियम, सोडियम और पोटैशियम।',
        discoveryHighlights: [
          {
            id: 'calm-dark-chocolate',
            number: '01',
            slot: 'upper-left',
            marker: 'cocoa',
            title: 'डार्क चॉकलेट',
            description:
              'कोको का भरपूर स्वाद, हर HappiMe Calm Bite की खासियत।',
          },
          {
            id: 'calm-blended-magnesium',
            number: '02',
            slot: 'lower-left',
            marker: 'magnesium',
            title: 'मैग्नीशियम',
            description:
              'Calm Bites में शामिल चुने हुए मिनरल्स में से एक।',
          },
          {
            id: 'calm-blended-calcium',
            number: '03',
            slot: 'upper-right',
            marker: 'calcium',
            title: 'कैल्शियम',
            description: 'Calm Bites के मिनरल मिश्रण का एक हिस्सा।',
          },
          {
            id: 'calm-sodium-potassium',
            number: '04',
            slot: 'lower-right',
            marker: 'electrolytes',
            title: 'सोडियम और पोटैशियम',
            description: 'Calm Bites के मिश्रण में शामिल दो मिनरल्स।',
          },
        ],
        collectionTagline: 'रोज़मर्रा का आपका छोटा सा विराम।',
        collectionDescription:
          'स्वादिष्ट डार्क चॉकलेट के साथ मैग्नीशियम, कैल्शियम, सोडियम और पोटैशियम का मिश्रण।',
        collectionAttributes: [
          'डार्क चॉकलेट',
          'मैग्नीशियम',
          'कैल्शियम',
          'सोडियम और पोटैशियम',
        ],
        pairingWorldLabel: '01 · Calm वर्ल्ड',
        modalIngredientSummary:
          'डार्क चॉकलेट, मैग्नीशियम, कैल्शियम, सोडियम और पोटैशियम।',
        modalLegalDeclarationNote:
          'पूर्ण FSSAI सामग्री सूची (सभी सामग्री, मिनरल रूप और एलर्जन सहित) अंतिम पैकेजिंग अनुमोदन के बाद प्रकाशित की जाएगी।',
        modalCategoryLabel: 'डार्क चॉकलेट बाइट्स · प्रोडक्ट 01 · भारत',
        modalNutritionNote:
          'प्रमाणित पोषण तालिका अंतिम लैब जांच और पैकेजिंग पुष्टि के बाद जोड़ी जाएगी।',
        modalPackStorageNote:
          'शुद्ध वज़न, सर्विंग साइज़, शेल्फ लाइफ और स्टोरेज निर्देश अंतिम पैकेजिंग के अनुसार अपडेट किए जाएँगे।',
        plateCaption: 'प्लेट 02 — Happy Calm Bites प्रीव्यू',
      },
      fig: {
        id: 'fig',
        indexLabel: '02',
        editionLabel: 'प्रोडक्ट 02',
        name: 'Happy Period Bites',
        shortName: 'Period Bites',
        subtitle: 'डार्क चॉकलेट बाइट्स',
        heroEyebrow: 'प्रोडक्ट 02 · डार्क चॉकलेट बाइट्स',
        heroTagline: 'आपका पल, आपकी चॉकलेट।',
        heroDescription:
          'पीरियड्स के दौरान अपने लिए निकाले गए छोटे-छोटे पलों के लिए डार्क चॉकलेट और मिनरल्स का स्वादिष्ट मेल।',
        storyEyebrow: 'HappiMe कहानी • प्रोडक्ट 02',
        storyHeadlineLines: ['छोटी सी बाइट।', 'खुशी के', 'खास पल।'],
        storyDescription:
          'खुशी के लिए हमेशा किसी बड़े मौके की ज़रूरत नहीं होती। HappiMe Period Bites स्वादिष्ट डार्क चॉकलेट और चुने हुए मिनरल्स का मेल है, आपके अपने खास पलों के लिए।',
        storyCtaLabel: 'PERIOD BITES देखें',
        storyInfoStrip: [
          { line1: 'डार्क', line2: 'चॉकलेट' },
          { line1: 'मैग्नीशियम', line2: 'और आयरन' },
          { line1: 'सोडियम और', line2: 'पोटैशियम' },
        ],
        storyPanelIdLine1: 'प्रोडक्ट 02',
        storyPanelIdLine2: 'HAPPY PERIOD BITES',
        discoveryControlsSubtitle:
          'डार्क चॉकलेट के साथ मैग्नीशियम, सोडियम, पोटैशियम और आयरन।',
        discoveryHighlights: [
          {
            id: 'period-dark-chocolate',
            number: '01',
            slot: 'upper-left',
            marker: 'cocoa',
            title: 'डार्क चॉकलेट',
            description: 'कोको से बनी चॉकलेट का स्वादिष्ट अनुभव।',
          },
          {
            id: 'period-blended-magnesium',
            number: '02',
            slot: 'lower-left',
            marker: 'magnesium',
            title: 'मैग्नीशियम',
            description:
              'Period Bites के चुने हुए मिनरल मिश्रण का एक हिस्सा।',
          },
          {
            id: 'period-sodium-potassium',
            number: '03',
            slot: 'upper-right',
            marker: 'electrolytes',
            title: 'सोडियम और पोटैशियम',
            description: 'Period Bites के मिश्रण में शामिल दो मिनरल्स।',
          },
          {
            id: 'period-blended-iron',
            number: '04',
            slot: 'lower-right',
            marker: 'iron',
            title: 'आयरन',
            description:
              'Period Bites में शामिल चुने हुए मिनरल्स में से एक।',
          },
        ],
        collectionTagline: 'चॉकलेट का एक पल, सिर्फ आपका।',
        collectionDescription:
          'स्वादिष्ट डार्क चॉकलेट के साथ मैग्नीशियम, सोडियम, पोटैशियम और आयरन का मिश्रण।',
        collectionAttributes: [
          'डार्क चॉकलेट',
          'मैग्नीशियम',
          'सोडियम और पोटैशियम',
          'आयरन',
        ],
        pairingWorldLabel: '02 · Period वर्ल्ड',
        modalIngredientSummary:
          'डार्क चॉकलेट, मैग्नीशियम, सोडियम और पोटैशियम, आयरन।',
        modalLegalDeclarationNote:
          'पूर्ण FSSAI सामग्री सूची (सभी सामग्री, मिनरल रूप और एलर्जन सहित) अंतिम पैकेजिंग अनुमोदन के बाद प्रकाशित की जाएगी।',
        modalCategoryLabel: 'डार्क चॉकलेट बाइट्स · प्रोडक्ट 02 · भारत',
        modalNutritionNote:
          'प्रमाणित पोषण तालिका अंतिम लैब जांच और पैकेजिंग पुष्टि के बाद जोड़ी जाएगी।',
        modalPackStorageNote:
          'शुद्ध वज़न, सर्विंग साइज़, शेल्फ लाइफ और स्टोरेज निर्देश अंतिम पैकेजिंग के अनुसार अपडेट किए जाएँगे।',
        plateCaption: 'प्लेट 02 — Happy Period Bites प्रीव्यू',
      },
    },
  },
};

export function getHappiMeLocale(lang: LanguageCode = 'en'): HappiMeLocaleBundle {
  return HAPPIME_CONTENT[lang] ?? HAPPIME_CONTENT.en;
}

export function getProductHighlights(
  flavourId: FlavourId,
  lang: LanguageCode = 'en',
): readonly [
  ProductIngredientHighlight,
  ProductIngredientHighlight,
  ProductIngredientHighlight,
  ProductIngredientHighlight,
] {
  return getHappiMeLocale(lang).products[flavourId].discoveryHighlights;
}

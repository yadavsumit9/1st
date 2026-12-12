import type { FlavourId } from './products';
import { getAuthoritativeIngredientHighlights } from './clientIngredientHighlights';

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
  readonly heroHeadlineLines: readonly [string, string];
  readonly heroTagline: string;
  readonly heroDescription: string;
  readonly heroDiscoverCta: string;
  readonly storyEyebrow: string;
  readonly storyHeadlineLines: readonly [string, string];
  readonly storyDescription: string;
  readonly storyClosingLine: string;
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
  readonly collectionHeadline: string;
  readonly collectionTagline: string;
  readonly collectionDescription: string;
  readonly collectionExploreCta: string;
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
    readonly philosophy: string;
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
    readonly headlineLines: readonly [string, string];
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
    readonly headlineLines: readonly [string, string];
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
    readonly headlineLines: readonly [string, string, string];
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
    readonly storyParagraphs: readonly string[];
    readonly closingStatement: string;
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
      philosophy:
        "Life doesn't feel the same every day. Your little moments can still be sweet.",
      description:
        "Life doesn't feel the same every day. Your little moments can still be sweet.",
      marqueeItems: [
        'SMALL BITES. LASTING HAPPINESS.',
        'A LITTLE MOMENT FOR YOU.',
        'DIFFERENT DAYS. DIFFERENT FEELINGS.',
        'YOUR DAYS. YOUR PACE.',
        'MAKE ROOM FOR YOURSELF.',
        'LITTLE MOMENTS MATTER.',
      ],
    },
    nav: {
      overview: 'Overview',
      story: 'Story',
      discover: 'Discover',
      ritual: 'The Ritual',
      collection: 'Collection',
      ourStory: 'About HappiMe',
      bag: 'Bag',
      viewing: 'Viewing',
      activeProduct: 'Active Product',
      languageLabel: 'Language',
      openMenuAria: 'Open navigation menu',
      closeMenuAria: 'Close navigation menu',
    },
    hero: {
      buyNowPrefix: 'Buy Now',
      discoverCta: 'Discover My Calm',
      prevProductAria: 'Previous product',
      nextProductAria: 'Next product',
      selectorRegionAria: 'HappiMe product selector',
    },
    discovery: {
      eyebrowPrefix: 'THE THOUGHT BEHIND EVERY BITE',
      headline: 'Good things begin with thoughtful choices.',
      headlineLines: ['Good things begin', 'with thoughtful choices.'],
      subtitle:
        'Every little bite has a story. Discover the ingredients behind yours.',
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
      headline: 'Two little ways to make the day yours.',
      headlineLines: ['Two little ways', 'to make the day yours.'],
      description:
        "Life doesn't feel the same every day. Your little moments can still be sweet.",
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
      eyebrow: 'HappiMe · Small Bites. Lasting Happiness.',
      sectionTag: 'Two Worlds. One HappiMe.',
      headline: 'Different days. Different feelings. Still beautifully you.',
      headlineLines: [
        'Different days.',
        'Different feelings.',
        'Still beautifully you.',
      ],
      description:
        "Whether you're making room for a quiet moment or adding a little sweetness to a different kind of day, make it yours with HappiMe.",
      calmWorldLabel: '01 · Calm World',
      calmTitle: 'Happy Calm Bites',
      calmTagline: 'A little pause for your everyday story.',
      calmExplore: 'Discover My Calm',
      periodWorldLabel: '02 · Period World',
      periodTitle: 'Happy Period Bites',
      periodTagline: 'A little extra love for your different days.',
      periodExplore: 'Explore My Period Bites',
      signature: 'Small Bites. Lasting Happiness.',
      cta: 'Find Your HappiMe',
    },
    brandStory: {
      eyebrowPrefix: 'About HappiMe',
      sectionName: 'Our Philosophy',
      headlineLines: ['Because little things', 'mean more than we think.'],
      supportingHeadline:
        "Life doesn't feel the same every day. Your little moments can still be sweet.",
      brandMessage:
        "Life isn't made only of the big moments. It's also made of the quiet pauses, familiar routines, unexpected smiles and little things we do for ourselves.",
      storyParagraphs: [
        "Life isn't made only of the big moments. It's also made of the quiet pauses, familiar routines, unexpected smiles and little things we do for ourselves.",
        'HappiMe is built around an appreciation of those moments.',
        'With thoughtfully created dark chocolate experiences, we celebrate the different kinds of days that make up everyday life.',
        'Some moments belong to calm. Some belong to a little extra kindness. Every moment belongs to you.',
      ],
      closingStatement:
        'We believe happiness deserves a little space in every day.',
      captionOne: '01 / The Richness of Dark Chocolate',
      captionOneSub: 'Artistic chocolate photography',
      captionTwo: '02 / Two Distinctive HappiMe Experiences',
      captionTwoSub: 'Happy Calm Bites · Happy Period Bites',
      captionThree: '03 / Little Everyday Moments',
      captionThreeSub: 'Artistic lifestyle representation',
      everydayHeading: 'Some moments belong to calm. Some belong to a little extra kindness.',
      everydayBody:
        'HappiMe is built around an appreciation of those moments. With thoughtfully created dark chocolate experiences, we celebrate the different kinds of days that make up everyday life — every moment belongs to you.',
      calmCompositionLabel: '01 · Happy Calm Bites',
      calmCompositionList:
        'Dark Chocolate · Blended Magnesium · Blended Calcium · Sodium & Potassium',
      periodCompositionLabel: '02 · Happy Period Bites',
      periodCompositionList:
        'Dark Chocolate · Blended Magnesium · Sodium & Potassium · Blended Iron',
      viewProductInfoCta: 'View product information',
      closingLineOne: 'Small Bites.',
      closingLineTwo: 'Lasting Happiness.',
      closingCta: 'Explore HappiMe',
      pillars: [
        {
          number: '01',
          title: 'A Little Moment For You',
          detail:
            "Happiness doesn't always wait for big occasions. HappiMe is made for the quiet pauses and personal moments that belong to you.",
        },
        {
          number: '02',
          title: 'Rich Dark Chocolate',
          detail:
            'Every HappiMe bite begins with smooth, deeply satisfying dark chocolate made for rituals worth slowing down for.',
        },
        {
          number: '03',
          title: 'Made For Different Days',
          detail:
            'Some moments belong to calm. Some belong to a little extra kindness. Two distinct dark chocolate experiences for how today feels.',
        },
        {
          number: '04',
          title: 'Thoughtful Transparency',
          detail:
            'Every little bite has a story. Discover the thoughtfully chosen ingredients and clear product details behind yours.',
        },
      ],
    },
    cart: {
      title: 'Shopping Bag',
      closeAria: 'Close shopping bag',
      emptyHeadline: 'Your bag is empty.',
      emptyDescription:
        'Discover Happy Calm Bites and Happy Period Bites — two thoughtfully created dark chocolate experiences.',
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
        heroEyebrow: '01 / A LITTLE MOMENT FOR YOU',
        heroHeadlineLines: ['When life gets loud,', 'take a little pause.'],
        heroTagline: 'A little bite. A moment of calm.',
        heroDescription:
          "Between the endless thoughts, busy days and everything on your mind, find a little moment that's entirely yours.",
        heroDiscoverCta: 'Discover My Calm',
        storyEyebrow: 'HappiMe STORY • PRODUCT 01',
        storyHeadlineLines: ['A little pause', 'changes the pace.'],
        storyDescription:
          'Life moves quickly. Between the things you have to do and the places you have to be, there is still room for a little moment of your own. Make it yours with the rich taste of dark chocolate and your favourite everyday ritual.',
        storyClosingLine:
          'Because not every moment needs to belong to the rest of the world.',
        storyCtaLabel: 'DISCOVER MY CALM',
        storyInfoStrip: [
          { line1: 'DARK', line2: 'CHOCOLATE' },
          { line1: 'MAGNESIUM', line2: '& CALCIUM' },
          { line1: 'SODIUM &', line2: 'POTASSIUM' },
        ],
        storyPanelIdLine1: 'PRODUCT 01',
        storyPanelIdLine2: 'HAPPY CALM BITES',
        discoveryControlsSubtitle:
          'Dark chocolate combined with blended magnesium, calcium, sodium and potassium.',
        discoveryHighlights: getAuthoritativeIngredientHighlights('bergamot'),
        collectionHeadline: 'For the days that never seem to stop.',
        collectionTagline: 'A little pause in the middle of everything.',
        collectionDescription:
          'Rich dark chocolate for the little moments you choose to keep for yourself.',
        collectionExploreCta: 'Explore Calm Bites',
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
        heroEyebrow: '02 / A LITTLE EXTRA KINDNESS',
        heroHeadlineLines: ['Some days ask for', 'a little more kindness.'],
        heroTagline: 'Little bites. A little extra love.',
        heroDescription:
          'For the days that feel a little different, make room for comfort, chocolate and a little extra love for yourself.',
        heroDiscoverCta: 'Explore My Period Bites',
        storyEyebrow: 'HappiMe STORY • PRODUCT 02',
        storyHeadlineLines: ['Your days.', 'Your pace.'],
        storyDescription:
          "Not every day feels the same, and you don't have to treat them all the same. Take your time, listen to yourself and enjoy the little things that make your day yours.",
        storyClosingLine: 'A little kindness looks good on every kind of day.',
        storyCtaLabel: 'EXPLORE MY PERIOD BITES',
        storyInfoStrip: [
          { line1: 'DARK', line2: 'CHOCOLATE' },
          { line1: 'MAGNESIUM', line2: '& IRON' },
          { line1: 'SODIUM &', line2: 'POTASSIUM' },
        ],
        storyPanelIdLine1: 'PRODUCT 02',
        storyPanelIdLine2: 'HAPPY PERIOD BITES',
        discoveryControlsSubtitle:
          'Dark chocolate combined with blended magnesium, sodium, potassium and iron.',
        discoveryHighlights: getAuthoritativeIngredientHighlights('fig'),
        collectionHeadline: 'For the days that feel a little different.',
        collectionTagline: 'A little extra love, just when you feel like it.',
        collectionDescription:
          'Thoughtfully created dark chocolate for your period-day rituals and personal moments.',
        collectionExploreCta: 'Explore Period Bites',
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
      tagline: 'छोटी बाइट्स। गहरी खुशियाँ।',
      philosophy:
        'हर दिन एक जैसा नहीं होता। फिर भी आपके छोटे पल मीठे बने रह सकते हैं।',
      description:
        'हर दिन एक जैसा नहीं होता। HappiMe की डार्क चॉकलेट बाइट्स आपके छोटे पलों को मीठा बनाती हैं।',
      marqueeItems: [
        'छोटी बाइट्स। गहरी खुशियाँ।',
        'एक छोटा सा पल सिर्फ आपका।',
        'अलग दिन। अलग एहसास।',
        'आपके दिन। आपकी रफ़्तार।',
        'अपने लिए थोड़ी जगह बनाएँ।',
        'छोटे पल मायने रखते हैं।',
      ],
    },
    nav: {
      overview: 'मुख्य पृष्ठ',
      story: 'कहानी',
      discover: 'खोजें',
      ritual: 'अनुभव',
      collection: 'कलेक्शन',
      ourStory: 'HappiMe के बारे में',
      bag: 'बैग',
      viewing: 'देख रहे हैं',
      activeProduct: 'चुना हुआ प्रोडक्ट',
      languageLabel: 'भाषा',
      openMenuAria: 'मेनू खोलें',
      closeMenuAria: 'मेनू बंद करें',
    },
    hero: {
      buyNowPrefix: 'अभी खरीदें',
      discoverCta: 'मेरा सुकून खोजें',
      prevProductAria: 'पिछला प्रोडक्ट',
      nextProductAria: 'अगला प्रोडक्ट',
      selectorRegionAria: 'HappiMe प्रोडक्ट चुनें',
    },
    discovery: {
      eyebrowPrefix: 'हर बाइट के पीछे की सोच',
      headline: 'अच्छी चीज़ें समझदारी से चुने गए विकल्पों से शुरू होती हैं।',
      headlineLines: ['अच्छी चीज़ें शुरू होती हैं', 'समझदारी से चुने गए विकल्पों से।'],
      subtitle: 'हर छोटी बाइट की अपनी कहानी है। जानिए आपकी बाइट के पीछे की सामग्री।',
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
          heading: 'छोटी बाइट्स। गहरी खुशियाँ।',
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
      headline: 'दिन को अपना बनाने के दो प्यारे अंदाज़।',
      headlineLines: ['दिन को अपना बनाने के', 'दो प्यारे अंदाज़।'],
      description:
        'हर दिन एक जैसा नहीं होता। फिर भी आपके छोटे पल मीठे बने रह सकते हैं।',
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
      eyebrow: 'HappiMe · छोटी बाइट्स। गहरी खुशियाँ।',
      sectionTag: 'दो दुनिया। एक HappiMe।',
      headline: 'अलग दिन। अलग एहसास। फिर भी खूबसूरत आप।',
      headlineLines: ['अलग दिन।', 'अलग एहसास।', 'फिर भी खूबसूरत आप।'],
      description:
        'चाहे आप अपने लिए एक शांत पल निकाल रही हों या किसी अलग दिन में थोड़ी मिठास जोड़ रही हों — इसे HappiMe के साथ अपना बनाएँ।',
      calmWorldLabel: '01 · Calm वर्ल्ड',
      calmTitle: 'Happy Calm Bites',
      calmTagline: 'आपकी रोज़मर्रा की कहानी का छोटा सा विराम।',
      calmExplore: 'Calm Bites देखें',
      periodWorldLabel: '02 · Period वर्ल्ड',
      periodTitle: 'Happy Period Bites',
      periodTagline: 'आपके अलग दिनों के लिए थोड़ा ज़्यादा प्यार।',
      periodExplore: 'Period Bites देखें',
      signature: 'छोटी बाइट्स। गहरी खुशियाँ।',
      cta: 'अपना HappiMe चुनें',
    },
    brandStory: {
      eyebrowPrefix: 'HappiMe के बारे में',
      sectionName: 'हमारी सोच',
      headlineLines: ['क्योंकि छोटी चीज़ें', 'हमारी सोच से ज़्यादा मायने रखती हैं।'],
      supportingHeadline:
        'हर दिन एक जैसा नहीं होता। फिर भी आपके छोटे पल मीठे बने रह सकते हैं।',
      brandMessage:
        'ज़िंदगी सिर्फ बड़े पलों से नहीं बनती। यह शांत विरामों, जानी-पहचानी आदतों, अनकही मुस्कानों और अपने लिए किए गए छोटे पलों से बनती है।',
      storyParagraphs: [
        'ज़िंदगी सिर्फ बड़े पलों से नहीं बनती। यह शांत विरामों, जानी-पहचानी आदतों, अनकही मुस्कानों और अपने लिए किए गए छोटे पलों से बनती है।',
        'HappiMe उन्हीं पलों की सराहना पर बना है।',
        'सोच-समझकर बनाए गए डार्क चॉकलेट अनुभवों के साथ हम हर तरह के दिनों का जश्न मनाते हैं।',
        'कुछ पल सुकून के होते हैं। कुछ पल थोड़े ज़्यादा प्यार के। हर पल सिर्फ आपका है।',
      ],
      closingStatement:
        'हम मानते हैं कि खुशी के लिए हर दिन में थोड़ी जगह होनी चाहिए।',
      captionOne: '01 / डार्क चॉकलेट का भरपूर स्वाद',
      captionOneSub: 'कलात्मक चॉकलेट फोटोग्राफी',
      captionTwo: '02 / HappiMe के दो खास अनुभव',
      captionTwoSub: 'Happy Calm Bites · Happy Period Bites',
      captionThree: '03 / रोज़मर्रा के छोटे पल',
      captionThreeSub: 'कलात्मक लाइफस्टाइल दृश्य',
      everydayHeading: 'कुछ पल सुकून के। कुछ पल थोड़े ज़्यादा प्यार के।',
      everydayBody:
        'HappiMe उन्हीं छोटे पलों के लिए बना है — दो अलग डार्क चॉकलेट अनुभव, ताकि हर दिन की आपकी पसंद हमेशा स्पष्ट और अपनी लगे।',
      calmCompositionLabel: '01 · Happy Calm Bites',
      calmCompositionList:
        'डार्क चॉकलेट · मैग्नीशियम · कैल्शियम · सोडियम और पोटैशियम',
      periodCompositionLabel: '02 · Happy Period Bites',
      periodCompositionList:
        'डार्क चॉकलेट · मैग्नीशियम · सोडियम और पोटैशियम · आयरन',
      viewProductInfoCta: 'प्रोडक्ट की जानकारी देखें',
      closingLineOne: 'छोटी बाइट्स।',
      closingLineTwo: 'गहरी खुशियाँ।',
      closingCta: 'HappiMe देखें',
      pillars: [
        {
          number: '01',
          title: 'एक छोटा पल आपके लिए',
          detail:
            'खुशी के लिए हमेशा किसी बड़े मौके की ज़रूरत नहीं होती। HappiMe आपके अपने शांत और निजी पलों के लिए है।',
        },
        {
          number: '02',
          title: 'भरपूर डार्क चॉकलेट',
          detail:
            'कोको के भरपूर स्वाद के साथ स्वादिष्ट डार्क चॉकलेट बाइट्स, उन पलों के लिए जब आप थोड़ा रुकना चाहती हैं।',
        },
        {
          number: '03',
          title: 'हर अलग दिन के लिए',
          detail:
            'कुछ पल सुकून के होते हैं और कुछ थोड़े ज़्यादा प्यार के। आज जैसा भी दिन हो, उसके लिए एक खास अनुभव।',
        },
        {
          number: '04',
          title: 'स्पष्ट और पारदर्शी जानकारी',
          detail:
            'जानिए आपकी HappiMe Bites में क्या शामिल है और हर प्रोडक्ट की जानकारी आसानी से देखें।',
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
        heroEyebrow: '01 / एक छोटा पल आपके लिए',
        heroHeadlineLines: ['जब शोर बढ़ जाए,', 'थोड़ा सा रुक जाएँ।'],
        heroTagline: 'एक छोटी बाइट। सुकून का एक पल।',
        heroDescription:
          'लगातार चलते विचारों और व्यस्त दिनों के बीच, एक छोटा सा पल निकालें जो पूरी तरह आपका हो।',
        heroDiscoverCta: 'Calm Bites देखें',
        storyEyebrow: 'HappiMe कहानी • प्रोडक्ट 01',
        storyHeadlineLines: ['एक छोटा सा विराम', 'दिन की रफ़्तार बदल देता है।'],
        storyDescription:
          'ज़िंदगी तेज़ी से चलती है। ज़रूरी कामों और ज़िम्मेदारियों के बीच भी अपने लिए एक छोटे से पल की जगह होती है। डार्क चॉकलेट के भरपूर स्वाद के साथ उस पल को अपना बनाएँ।',
        storyClosingLine: 'क्योंकि हर पल सिर्फ दुनिया के नाम होना ज़रूरी नहीं।',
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
        collectionHeadline: 'उन दिनों के लिए जो रुकते ही नहीं।',
        collectionTagline: 'सब कुछ के बीच आपका छोटा सा विराम।',
        collectionDescription:
          'समृद्ध डार्क चॉकलेट, उन छोटे पलों के लिए जिन्हें आप सिर्फ अपने लिए रखती हैं।',
        collectionExploreCta: 'Calm Bites देखें',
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
        heroEyebrow: '02 / थोड़ा ज़्यादा प्यार',
        heroHeadlineLines: ['कुछ दिन माँगते हैं', 'थोड़ी ज़्यादा नरमी।'],
        heroTagline: 'छोटी बाइट्स। थोड़ा ज़्यादा प्यार।',
        heroDescription:
          'उन दिनों के लिए जो थोड़े अलग महसूस होते हैं — सुकून, चॉकलेट और अपने लिए थोड़े ज़्यादा प्यार की जगह बनाएँ।',
        heroDiscoverCta: 'Period Bites देखें',
        storyEyebrow: 'HappiMe कहानी • प्रोडक्ट 02',
        storyHeadlineLines: ['आपके दिन।', 'आपकी रफ़्तार।'],
        storyDescription:
          'हर दिन एक जैसा महसूस नहीं होता, और हर दिन को एक जैसा निभाना ज़रूरी भी नहीं। अपना समय लें, खुद की सुनें और उन छोटी चीज़ों का आनंद लें जो दिन को आपका बनाती हैं।',
        storyClosingLine: 'थोड़ी सी नरमी हर तरह के दिन पर अच्छी लगती है।',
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
        collectionHeadline: 'उन दिनों के लिए जो थोड़े अलग लगते हैं।',
        collectionTagline: 'थोड़ा ज़्यादा प्यार, जब भी आपका मन करे।',
        collectionDescription:
          'आपके पीरियड दिनों और निजी पलों के लिए सोच-समझकर बनाई गई डार्क चॉकलेट।',
        collectionExploreCta: 'Period Bites देखें',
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

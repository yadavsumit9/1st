import { BRAND_INFO } from '../data/products';
import type { LanguageCode } from '../data/happimeContent';

export interface VerifiedBusinessRecord {
  readonly brandName: string;
  readonly copyrightYear: number;
  readonly countryLabel: string;
  readonly currencyLabel: string;
  readonly phoneDisplay: string;
  readonly phoneHref: string;
  readonly addressLine: string;
  readonly fssaiNote: string;
  /** Explicitly null because no verified email or social handles exist in project records. */
  readonly email: null;
  readonly socialProfiles: readonly never[];
}

/**
 * Strictly factual HappiMe business details verified directly from the physical
 * packaging artwork and approved project data. Unverified channels (email,
 * social handles, legal policy URLs) are intentionally omitted rather than invented.
 */
export const HAPPIME_VERIFIED_BUSINESS: VerifiedBusinessRecord = {
  brandName: BRAND_INFO.name,
  copyrightYear: BRAND_INFO.copyrightYear,
  countryLabel: 'India',
  currencyLabel: 'INR (₹)',
  phoneDisplay: '+91 80554 11114',
  phoneHref: 'tel:+918055411114',
  addressLine: '2/a Saikrupa Plaza, Datta Colony, Shahu Nagar, Jalgaon - 425 001',
  fssaiNote: 'FSSAI Lic No. 21526031003344 (Period Bites label)',
  email: null,
  socialProfiles: [],
};

export interface FooterExploreLink {
  readonly id: 'overview' | 'story' | 'discovery' | 'ritual' | 'ourStory';
  readonly href: string;
  readonly label: string;
}

export interface FooterShopLink {
  readonly id: 'calm' | 'period' | 'collection' | 'pairing';
  readonly action: 'open-calm' | 'open-period' | 'scroll-collection' | 'scroll-pairing';
  readonly label: string;
  readonly accent: 'calm' | 'period' | 'neutral';
}

export interface SignatureFooterCopy {
  readonly eyebrow: string;
  readonly headlineLine1: string;
  readonly headlineLine2: string;
  readonly supporting: string;
  readonly primaryCta: string;
  readonly brandSignature: string;
  readonly calmCaption: string;
  readonly periodCaption: string;
  readonly brandIntroHeading: string;
  readonly brandIntroBody: string;
  readonly groups: {
    readonly explore: string;
    readonly shop: string;
    readonly support: string;
  };
  readonly exploreLinks: readonly FooterExploreLink[];
  readonly shopLinks: readonly FooterShopLink[];
  readonly support: {
    readonly phoneLabel: string;
    readonly addressLabel: string;
    readonly productInfoLink: string;
    readonly faqsLink: string;
    readonly motionHeading: string;
    readonly fullMotionLabel: string;
    readonly reducedMotionLabel: string;
  };
  readonly strip: {
    readonly countryCurrency: string;
    readonly previewDisclosure: string;
    readonly backToTop: string;
    readonly backToTopAria: string;
  };
}

const FOOTER_COPY_EN: SignatureFooterCopy = {
  eyebrow: 'HappiMe · Small Bites. Lasting Happiness.',
  headlineLine1: 'Before you go,',
  headlineLine2: 'keep a little happiness close.',
  supporting:
    "Life will bring different days. Don't forget to make a little room for the moments that are yours.",
  primaryCta: 'Explore HappiMe',
  brandSignature: 'Small Bites. Lasting Happiness.',
  calmCaption: 'Happy Calm Bites',
  periodCaption: 'Happy Period Bites',
  brandIntroHeading: 'HappiMe',
  brandIntroBody:
    "Life doesn't feel the same every day. Your little moments can still be sweet.",
  groups: {
    explore: 'Explore',
    shop: 'Shop',
    support: 'Customer Support',
  },
  exploreLinks: [
    { id: 'overview', href: '#hero', label: 'Overview' },
    { id: 'story', href: '#story', label: 'Product Story' },
    { id: 'discovery', href: '#ingredients', label: 'Chocolate Discovery' },
    { id: 'ritual', href: '#explorer', label: 'The HappiMe Ritual' },
    { id: 'ourStory', href: '#craftsmanship', label: 'About HappiMe' },
  ],
  shopLinks: [
    {
      id: 'calm',
      action: 'open-calm',
      label: 'Happy Calm Bites',
      accent: 'calm',
    },
    {
      id: 'period',
      action: 'open-period',
      label: 'Happy Period Bites',
      accent: 'period',
    },
    {
      id: 'collection',
      action: 'scroll-collection',
      label: 'Product Collection',
      accent: 'neutral',
    },
    {
      id: 'pairing',
      action: 'scroll-pairing',
      label: 'Collection of Little Moments',
      accent: 'neutral',
    },
  ],
  support: {
    phoneLabel: 'Customer Support',
    addressLabel: 'Registered Address',
    productInfoLink: 'Product Information',
    faqsLink: 'Frequently Asked Questions',
    motionHeading: 'Motion Preference',
    fullMotionLabel: 'Full Motion',
    reducedMotionLabel: 'Reduced Motion',
  },
  strip: {
    countryCurrency: 'India · INR (₹)',
    previewDisclosure:
      'Dark Chocolate Bites · Preview Storefront · Final checkout & policies pending release',
    backToTop: 'Back to Top',
    backToTopAria: 'Scroll back to the top of HappiMe',
  },
};

const FOOTER_COPY_HI: SignatureFooterCopy = {
  eyebrow: 'HappiMe · छोटे बाइट्स। गहरी खुशियाँ।',
  headlineLine1: 'जाने से पहले,',
  headlineLine2: 'थोड़ी-सी खुशी पास रखें।',
  supporting:
    'ज़िंदगी अलग-अलग दिन लेकर आएगी। उन पलों के लिए थोड़ी जगह बनाना न भूलें जो सिर्फ आपके हैं।',
  primaryCta: 'HappiMe देखें',
  brandSignature: 'छोटे बाइट्स। गहरी खुशियाँ।',
  calmCaption: 'हैप्पी काम बाइट्स',
  periodCaption: 'हैप्पी पीरियड बाइट्स',
  brandIntroHeading: 'HappiMe',
  brandIntroBody:
    'हर दिन एक जैसा नहीं होता। फिर भी आपके छोटे पल मीठे बने रह सकते हैं।',
  groups: {
    explore: 'एक्सप्लोर',
    shop: 'शॉप',
    support: 'ग्राहक सहायता',
  },
  exploreLinks: [
    { id: 'overview', href: '#hero', label: 'परिचय' },
    { id: 'story', href: '#story', label: 'उत्पाद कहानी' },
    { id: 'discovery', href: '#ingredients', label: 'चॉकलेट डिस्कवरी' },
    { id: 'ritual', href: '#explorer', label: 'HappiMe अनुष्ठान' },
    { id: 'ourStory', href: '#craftsmanship', label: 'HappiMe के बारे में' },
  ],
  shopLinks: [
    {
      id: 'calm',
      action: 'open-calm',
      label: 'हैप्पी काम बाइट्स',
      accent: 'calm',
    },
    {
      id: 'period',
      action: 'open-period',
      label: 'हैप्पी पीरियड बाइट्स',
      accent: 'period',
    },
    {
      id: 'collection',
      action: 'scroll-collection',
      label: 'उत्पाद संग्रह',
      accent: 'neutral',
    },
    {
      id: 'pairing',
      action: 'scroll-pairing',
      label: 'अपना कॉम्बिनेशन बनाएं',
      accent: 'neutral',
    },
  ],
  support: {
    phoneLabel: 'संपर्क नंबर',
    addressLabel: 'पंजीकृत पता',
    productInfoLink: 'उत्पाद जानकारी',
    faqsLink: 'अक्सर पूछे जाने वाले प्रश्न',
    motionHeading: 'मोशन प्राथमिकता',
    fullMotionLabel: 'फुल मोशन',
    reducedMotionLabel: 'कम मोशन',
  },
  strip: {
    countryCurrency: 'भारत · INR (₹)',
    previewDisclosure:
      'डार्क चॉकलेट बाइट्स · प्रीव्यू स्टोरफ्रंट · अंतिम चेकआउट और नीतियां लॉन्च से पहले अपडेट होंगी',
    backToTop: 'शीर्ष पर लौटें',
    backToTopAria: 'HappiMe के शीर्ष पर वापस जाएं',
  },
};

export function getSignatureFooterCopy(lang: LanguageCode): SignatureFooterCopy {
  return lang === 'hi' ? FOOTER_COPY_HI : FOOTER_COPY_EN;
}

/**
 * Computes an optically balanced font size for the 7-character uppercase "HAPPIME"
 * display wordmark so it spans ~92–96% of the inner container width cleanly without
 * horizontal overflow or bottom clipping across 320px..2560px viewports.
 */
export function computeWordmarkFontSizePx(containerWidthPx: number): number {
  if (!Number.isFinite(containerWidthPx) || containerWidthPx <= 0) {
    return 60;
  }
  const safeWidth = Math.max(240, Math.min(1800, containerWidthPx));
  // Bricolage Grotesque 800 uppercase "HAPPIME" with 0.03em tracking has ~4.45em total advance width.
  // Scaling to ~94% of container width => width * 0.94 / 4.45 ≈ width * 0.211.
  return Math.round(safeWidth * 0.211 * 10) / 10;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAPPIME_PRICING_CONFIG,
  PRICE_COMING_SOON_LABEL,
  calculateBundleTotalPaise,
  calculateLineTotalPaise,
  formatLineTotal,
  formatPricePaise,
  formatStartingPrice,
  formatUnitPrice,
  getConfiguredVariantPricePaise,
  getStartingPricePaise,
  getUnitPricePaise,
  isLiveCheckoutAllowed,
  type HappiMePricingConfig,
} from './pricing';

test('formats integer paise into Indian Rupee en-IN notation with lakh grouping', () => {
  assert.equal(formatPricePaise(45000), '₹450');
  assert.equal(formatPricePaise(49900), '₹499');
  assert.equal(formatPricePaise(64900), '₹649');
  assert.equal(formatPricePaise(74900), '₹749');
  assert.equal(formatPricePaise(119900), '₹1,199');
  assert.equal(formatPricePaise(149900), '₹1,499');
  assert.equal(formatPricePaise(12500000), '₹1,25,000');
  assert.equal(formatPricePaise(49950), '₹499.50');
  assert.equal(formatPricePaise(0), '₹0');
});

test('maintains confirmed authoritative INR prices for all six individual pack variants and starting prices', () => {
  assert.equal(HAPPIME_PRICING_CONFIG.currency, 'INR');
  assert.equal(HAPPIME_PRICING_CONFIG.locale, 'en-IN');
  assert.equal(HAPPIME_PRICING_CONFIG.pricingApproved, true);
  assert.equal(HAPPIME_PRICING_CONFIG.paymentGatewayConnected, false);

  // Confirmed Happy Calm Bites variants
  assert.equal(getConfiguredVariantPricePaise('calm-10'), 45000);
  assert.equal(getConfiguredVariantPricePaise('calm-15'), 64900);
  assert.equal(getConfiguredVariantPricePaise('calm-28'), 119900);

  // Confirmed Happy Period Bites variants
  assert.equal(getConfiguredVariantPricePaise('period-10'), 49900);
  assert.equal(getConfiguredVariantPricePaise('period-15'), 74900);
  assert.equal(getConfiguredVariantPricePaise('period-28'), 149900);

  // Default 28-bite Everyday Pack unit prices
  assert.equal(getUnitPricePaise('bergamot'), 119900);
  assert.equal(getUnitPricePaise('fig'), 149900);
  assert.equal(formatUnitPrice('bergamot'), '₹1,199');
  assert.equal(formatUnitPrice('fig'), '₹1,499');

  // Lowest starting prices (10-bite Trial Packs)
  assert.equal(getStartingPricePaise('bergamot'), 45000);
  assert.equal(getStartingPricePaise('fig'), 49900);
  assert.equal(formatStartingPrice('bergamot'), '₹450');
  assert.equal(formatStartingPrice('fig'), '₹499');
});

test('keeps live payment gateway checkout disabled until paymentGatewayConnected is true', () => {
  assert.equal(isLiveCheckoutAllowed(), false);

  const liveGatewayConfig: HappiMePricingConfig = {
    ...HAPPIME_PRICING_CONFIG,
    pricingApproved: true,
    paymentGatewayConnected: true,
  };
  assert.equal(isLiveCheckoutAllowed(liveGatewayConfig), true);

  const unapprovedConfig: HappiMePricingConfig = {
    ...liveGatewayConfig,
    pricingApproved: false,
  };
  assert.equal(isLiveCheckoutAllowed(unapprovedConfig), false);
});

test('displays Price Coming Soon when neither approved nor preview price is set', () => {
  const unpricedConfig: HappiMePricingConfig = {
    ...HAPPIME_PRICING_CONFIG,
    variants: {},
    products: {
      bergamot: {
        productId: 'bergamot',
        displayName: 'Happy Calm Bites',
        approvedPricePaise: null,
        startingPricePaise: null,
        previewPricePaise: null,
      },
      fig: {
        productId: 'fig',
        displayName: 'Happy Period Bites',
        approvedPricePaise: null,
        startingPricePaise: null,
        previewPricePaise: null,
      },
    },
  };

  assert.equal(getUnitPricePaise('bergamot', unpricedConfig), null);
  assert.equal(formatUnitPrice('bergamot', unpricedConfig), PRICE_COMING_SOON_LABEL);
  assert.equal(formatStartingPrice('bergamot', unpricedConfig), PRICE_COMING_SOON_LABEL);
  assert.equal(formatLineTotal('fig', 2, unpricedConfig), PRICE_COMING_SOON_LABEL);
  assert.equal(calculateBundleTotalPaise(1, 1, unpricedConfig), null);
});

test('computes exact integer paise line and bundle totals without rounding errors', () => {
  assert.equal(calculateLineTotalPaise('bergamot', 2), 239800);
  assert.equal(formatLineTotal('bergamot', 2), '₹2,398');
  assert.equal(calculateLineTotalPaise('fig', 2), 299800);
  assert.equal(formatLineTotal('fig', 2), '₹2,998');
  assert.equal(calculateBundleTotalPaise(1, 1), 269800);
  assert.equal(formatPricePaise(calculateBundleTotalPaise(1, 1) ?? 0), '₹2,698');
  assert.equal(calculateBundleTotalPaise(0, 0), 0);
  assert.equal(calculateBundleTotalPaise(-2, 1), 149900);
});

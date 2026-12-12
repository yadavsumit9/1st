import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAPPIME_PRICING_CONFIG,
  PRICE_COMING_SOON_LABEL,
  calculateBundleTotalPaise,
  calculateLineTotalPaise,
  formatLineTotal,
  formatPricePaise,
  formatUnitPrice,
  getUnitPricePaise,
  isLiveCheckoutAllowed,
  type HappiMePricingConfig,
} from './pricing';

test('formats integer paise into Indian Rupee en-IN notation with lakh grouping', () => {
  assert.equal(formatPricePaise(49900), '₹499');
  assert.equal(formatPricePaise(59900), '₹599');
  assert.equal(formatPricePaise(109900), '₹1,099');
  assert.equal(formatPricePaise(149900), '₹1,499');
  assert.equal(formatPricePaise(12500000), '₹1,25,000');
  assert.equal(formatPricePaise(49950), '₹499.50');
  assert.equal(formatPricePaise(0), '₹0');
});

test('maintains independent editable INR prices for Happy Calm Bites and Happy Period Bites', () => {
  assert.equal(HAPPIME_PRICING_CONFIG.currency, 'INR');
  assert.equal(HAPPIME_PRICING_CONFIG.locale, 'en-IN');
  assert.equal(HAPPIME_PRICING_CONFIG.pricingApproved, false);

  const calmPaise = getUnitPricePaise('bergamot');
  const periodPaise = getUnitPricePaise('fig');
  assert.equal(calmPaise, 49900);
  assert.equal(periodPaise, 54900);
  assert.notEqual(calmPaise, 4200, 'Must not reuse old USD 42 as INR');
  assert.notEqual(periodPaise, 4400, 'Must not reuse old USD 44 as INR');
});

test('prevents live checkout while pricingApproved is false', () => {
  assert.equal(isLiveCheckoutAllowed(), false);

  const approvedConfig: HappiMePricingConfig = {
    ...HAPPIME_PRICING_CONFIG,
    pricingApproved: true,
    products: {
      bergamot: {
        ...HAPPIME_PRICING_CONFIG.products.bergamot,
        approvedPricePaise: 59900,
      },
      fig: {
        ...HAPPIME_PRICING_CONFIG.products.fig,
        approvedPricePaise: 64900,
      },
    },
  };
  assert.equal(isLiveCheckoutAllowed(approvedConfig), true);
  assert.equal(formatUnitPrice('bergamot', approvedConfig), '₹599');
  assert.equal(formatUnitPrice('fig', approvedConfig), '₹649');
});

test('displays Price Coming Soon when neither approved nor preview price is set', () => {
  const unpricedConfig: HappiMePricingConfig = {
    ...HAPPIME_PRICING_CONFIG,
    products: {
      bergamot: {
        productId: 'bergamot',
        displayName: 'Happy Calm Bites',
        approvedPricePaise: null,
        previewPricePaise: null,
      },
      fig: {
        productId: 'fig',
        displayName: 'Happy Period Bites',
        approvedPricePaise: null,
        previewPricePaise: null,
      },
    },
  };

  assert.equal(getUnitPricePaise('bergamot', unpricedConfig), null);
  assert.equal(formatUnitPrice('bergamot', unpricedConfig), PRICE_COMING_SOON_LABEL);
  assert.equal(formatLineTotal('fig', 2, unpricedConfig), PRICE_COMING_SOON_LABEL);
  assert.equal(calculateBundleTotalPaise(1, 1, unpricedConfig), null);
});

test('computes exact integer paise line and bundle totals without rounding errors', () => {
  assert.equal(calculateLineTotalPaise('bergamot', 3), 149700);
  assert.equal(formatLineTotal('bergamot', 3), '₹1,497');
  assert.equal(calculateBundleTotalPaise(1, 1), 104800);
  assert.equal(formatPricePaise(calculateBundleTotalPaise(1, 1) ?? 0), '₹1,048');
  assert.equal(calculateBundleTotalPaise(0, 0), 0);
  assert.equal(calculateBundleTotalPaise(-2, 1), 54900);
});

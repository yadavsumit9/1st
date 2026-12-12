import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BRAND_NAME,
  normalizeBrandName,
  splitBrandText,
} from './brandName';

describe('brandName', () => {
  it('defines the exact official BRAND_NAME spelling', () => {
    assert.equal(BRAND_NAME, 'HappiMe');
  });

  it('normalizes every incorrect brand spelling variation to HappiMe', () => {
    const variations = [
      'HAPPIME',
      'happime',
      'Happime',
      'HAPPIMe',
      'Happi Me',
      'HAPPI ME',
      'Happy Me',
      'HappyMe',
      'HAPPYME',
    ];
    for (const variant of variations) {
      assert.equal(normalizeBrandName(variant), 'HappiMe');
      assert.equal(
        normalizeBrandName(`THE ${variant} COLLECTION`),
        'THE HappiMe COLLECTION',
      );
    }
  });

  it('never alters official product names or technical URLs/identifiers', () => {
    assert.equal(
      normalizeBrandName('Happy Calm Bites & Happy Period Bites'),
      'Happy Calm Bites & Happy Period Bites',
    );
    assert.equal(
      normalizeBrandName('https://happime.in/happime-assets'),
      'https://happime.in/happime-assets',
    );
  });

  it('splits mixed strings cleanly so brand tokens can isolate text-transform: none', () => {
    assert.deepEqual(splitBrandText('THE HAPPIME COLLECTION'), [
      { text: 'THE ', isBrand: false },
      { text: 'HappiMe', isBrand: true },
      { text: ' COLLECTION', isBrand: false },
    ]);

    assert.deepEqual(splitBrandText('About HappiMe'), [
      { text: 'About ', isBrand: false },
      { text: 'HappiMe', isBrand: true },
    ]);

    assert.deepEqual(splitBrandText('HAPPIME भारत'), [
      { text: 'HappiMe', isBrand: true },
      { text: ' भारत', isBrand: false },
    ]);

    assert.deepEqual(splitBrandText('Two Worlds. One HappiMe.'), [
      { text: 'Two Worlds. One ', isBrand: false },
      { text: 'HappiMe', isBrand: true },
      { text: '.', isBrand: false },
    ]);

    assert.deepEqual(splitBrandText('HAPPY CALM BITES'), [
      { text: 'HAPPY CALM BITES', isBrand: false },
    ]);
  });
});

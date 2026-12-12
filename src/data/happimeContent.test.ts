import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  HAPPIME_CONTENT,
  getHappiMeLocale,
  getProductHighlights,
} from './happimeContent';
import { BRAND_INFO, CRAFTSMANSHIP_PILLARS, FLAVOURS } from './products';

describe('happimeContent — bilingual product-specific accuracy & FSSAI compliance', () => {
  it('assigns the exact 4 client-provided highlights to Happy Calm Bites (never Iron)', () => {
    const calmEn = getProductHighlights('bergamot', 'en');
    assert.deepEqual(
      calmEn.map((h) => `${h.number} ${h.title}`),
      [
        '01 Dark Chocolate',
        '02 Blended Magnesium',
        '03 Blended Calcium',
        '04 Sodium & Potassium',
      ],
    );
    assert.deepEqual(
      calmEn.map((h) => h.marker),
      ['cocoa', 'magnesium', 'calcium', 'electrolytes'],
    );

    const calmHi = getProductHighlights('bergamot', 'hi');
    assert.deepEqual(
      calmHi.map((h) => `${h.number} ${h.title}`),
      [
        '01 डार्क चॉकलेट',
        '02 मैग्नीशियम',
        '03 कैल्शियम',
        '04 सोडियम और पोटैशियम',
      ],
    );

    // Strict isolation: Calm Bites must never list Iron in EN or HI
    const calmBlobEn = JSON.stringify({
      content: HAPPIME_CONTENT.en.products.bergamot,
      flavour: FLAVOURS.bergamot,
    }).toLowerCase();
    assert.equal(/\biron\b/.test(calmBlobEn), false, 'Calm Bites (EN) must not reference Iron');

    const calmBlobHi = JSON.stringify(HAPPIME_CONTENT.hi.products.bergamot);
    assert.equal(calmBlobHi.includes('आयरन'), false, 'Calm Bites (HI) must not reference आयरन');
  });

  it('assigns the exact 4 client-provided highlights to Happy Period Bites (never Calcium)', () => {
    const periodEn = getProductHighlights('fig', 'en');
    assert.deepEqual(
      periodEn.map((h) => `${h.number} ${h.title}`),
      [
        '01 Dark Chocolate',
        '02 Blended Magnesium',
        '03 Sodium & Potassium',
        '04 Blended Iron',
      ],
    );
    assert.deepEqual(
      periodEn.map((h) => h.marker),
      ['cocoa', 'magnesium', 'electrolytes', 'iron'],
    );

    const periodHi = getProductHighlights('fig', 'hi');
    assert.deepEqual(
      periodHi.map((h) => `${h.number} ${h.title}`),
      [
        '01 डार्क चॉकलेट',
        '02 मैग्नीशियम',
        '03 सोडियम और पोटैशियम',
        '04 आयरन',
      ],
    );

    // Strict isolation: Period Bites must never list Calcium in EN or HI
    const periodBlobEn = JSON.stringify({
      content: HAPPIME_CONTENT.en.products.fig,
      flavour: FLAVOURS.fig,
    }).toLowerCase();
    assert.equal(
      /\bcalcium\b/.test(periodBlobEn),
      false,
      'Period Bites (EN) must not reference Calcium',
    );

    const periodBlobHi = JSON.stringify(HAPPIME_CONTENT.hi.products.fig);
    assert.equal(
      periodBlobHi.includes('कैल्शियम'),
      false,
      'Period Bites (HI) must not reference कैल्शियम',
    );
  });

  it('contains zero unverified health/medical claims or invented nutritional quantities across EN, HI, and index.html', () => {
    const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf-8');
    const combinedPublicContent = [
      JSON.stringify(HAPPIME_CONTENT),
      JSON.stringify(FLAVOURS),
      JSON.stringify(BRAND_INFO),
      JSON.stringify(CRAFTSMANSHIP_PILLARS),
      indexHtml,
    ].join('\n');

    const forbiddenPatterns: Array<[string, RegExp]> = [
      ['PMS claim', /\bpms\b/i],
      ['Period pain / cramps claim', /period pain|menstrual cramp|\bcramp/i],
      ['Hormonal balance claim', /hormon(e|al)|menstrual cycle/i],
      ['Inflammation claim', /inflammat/i],
      ['Brain cell / nerve claim', /brain cell|nerve signal|neurological/i],
      ['Anxiety / stress / sleep treatment', /\banxiety\b|\bstress relief\b|\bcure\b|\btreatment\b/i],
      ['Uterine / muscle relaxation claim', /uterin|muscle relax/i],
      ['Invented cocoa percentage', /\b[5-9]\d%\s*(dark|cocoa|cacao)/i],
      ['Invented mineral dosages or calories', /\b\d+\s*(mg|mcg|kcal)\b/i],
    ];

    for (const [label, pattern] of forbiddenPatterns) {
      assert.equal(
        pattern.test(combinedPublicContent),
        false,
        `Forbidden claim/metric (${label}) found in public content`,
      );
    }
  });

  it('contains zero legacy Solère, apéritif, or botanical beverage strings in public content or index.html', () => {
    const collectStrings = (value: unknown, out: string[] = []): string[] => {
      if (typeof value === 'string') {
        out.push(value);
      } else if (Array.isArray(value)) {
        for (const item of value) collectStrings(item, out);
      } else if (value && typeof value === 'object') {
        for (const v of Object.values(value)) collectStrings(v, out);
      }
      return out;
    };

    const indexHtml = fs.readFileSync(path.resolve('index.html'), 'utf-8');
    const combinedPublicValues = [
      ...collectStrings(HAPPIME_CONTENT),
      ...collectStrings(FLAVOURS),
      ...collectStrings(BRAND_INFO),
      ...collectStrings(CRAFTSMANSHIP_PILLARS),
      indexHtml,
    ].join('\n');

    const legacyPattern = /solère|solere|apéritif|aperitif|botanical|bergamot rind|mission fig|grasse|0\.0%\s*alc|750ml/i;
    assert.equal(
      legacyPattern.test(combinedPublicValues),
      false,
      'Legacy beverage/placeholder strings must not remain in public content',
    );
  });

  it('provides complete English and Hindi locale bundles and archives unverified claims strictly outside src/', () => {
    const en = getHappiMeLocale('en');
    const hi = getHappiMeLocale('hi');
    assert.equal(en.htmlLang, 'en-IN');
    assert.equal(hi.htmlLang, 'hi-IN');
    assert.ok(hi.nav.story.length > 0 && hi.nav.story !== en.nav.story);
    assert.ok(hi.brand.description.includes('डार्क चॉकलेट'));

    const reviewDocPath = path.resolve('docs/client-content-review.md');
    assert.equal(fs.existsSync(reviewDocPath), true, 'Private claims review doc must exist at docs/client-content-review.md');
    const reviewDoc = fs.readFileSync(reviewDocPath, 'utf-8');
    assert.ok(reviewDoc.includes('Happy Calm Bites'));
    assert.ok(reviewDoc.includes('Happy Period Bites'));
    assert.ok(reviewDoc.includes('FSSAI'));
  });
});

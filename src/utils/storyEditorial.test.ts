import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STORY_INFO_STRIP,
  getStoryEditorialContent,
} from './storyEditorial';

describe('storyEditorial', () => {
  it('maps Calm Bites to approved Deep Teal editorial content, accents, and Calm mineral strip', () => {
    const calm = getStoryEditorialContent('bergamot', 'en');
    assert.equal(calm.eyebrow, 'HappiMe STORY • PRODUCT 01');
    assert.deepEqual(calm.headlineLines, [
      'A little pause',
      'changes the pace.',
    ]);
    assert.equal(
      calm.closingLine,
      'Because not every moment needs to belong to the rest of the world.',
    );
    assert.equal(calm.ctaLabel, 'DISCOVER MY CALM');
    assert.equal(calm.panelWordmark, 'CALM');
    assert.equal(calm.panelIdLine1, 'PRODUCT 01');
    assert.equal(calm.panelIdLine2, 'HAPPY CALM BITES');
    assert.deepEqual(
      calm.infoStrip.map((c) => `${c.line1} ${c.line2}`),
      ['DARK CHOCOLATE', 'MAGNESIUM & CALCIUM', 'SODIUM & POTASSIUM'],
    );
    assert.equal(calm.colors.headlinePrimary, '#073D49');
    assert.equal(calm.colors.headlineAccent, '#0B6477');
    assert.equal(calm.colors.panelBg, '#0B6477');
    assert.equal(calm.colors.ctaBg, '#0B6477');
    assert.equal(calm.colors.ctaFg, '#FFFFFF');
  });

  it('maps Period Bites to approved Peach Pink editorial content, accents, and Period mineral strip', () => {
    const period = getStoryEditorialContent('fig', 'en');
    assert.equal(period.eyebrow, 'HappiMe STORY • PRODUCT 02');
    assert.deepEqual(period.headlineLines, ['Your days.', 'Your pace.']);
    assert.equal(
      period.closingLine,
      'A little kindness looks good on every kind of day.',
    );
    assert.equal(period.ctaLabel, 'EXPLORE MY PERIOD BITES');
    assert.equal(period.panelWordmark, 'PERIOD');
    assert.equal(period.panelIdLine1, 'PRODUCT 02');
    assert.equal(period.panelIdLine2, 'HAPPY PERIOD BITES');
    assert.deepEqual(
      period.infoStrip.map((c) => `${c.line1} ${c.line2}`),
      ['DARK CHOCOLATE', 'MAGNESIUM & IRON', 'SODIUM & POTASSIUM'],
    );
    assert.equal(period.colors.headlinePrimary, '#482128');
    assert.equal(period.colors.headlineAccent, '#632E36');
    assert.equal(period.colors.panelBg, '#F7B5AD');
    assert.equal(period.colors.ctaBg, '#632E36');
    assert.equal(period.colors.ctaFg, '#FFFFFF');
    assert.equal(period.colors.panelIdLine2, '#482128');
  });

  it('provides localized Hindi editorial content with distinct Calm vs Period mineral strips', () => {
    const calmHi = getStoryEditorialContent('bergamot', 'hi');
    const periodHi = getStoryEditorialContent('fig', 'hi');
    assert.equal(calmHi.infoStrip.length, 3);
    assert.equal(periodHi.infoStrip.length, 3);
    const calmText = JSON.stringify(calmHi);
    const periodText = JSON.stringify(periodHi);
    assert.ok(calmText.includes('कैल्शियम'));
    assert.equal(calmText.includes('आयरन'), false);
    assert.ok(periodText.includes('आयरन'));
    assert.equal(periodText.includes('कैल्शियम'), false);
  });

  it('uses independent wordmark scales for CALM vs PERIOD and approved 3-column base strip', () => {
    const calm = getStoryEditorialContent('bergamot');
    const period = getStoryEditorialContent('fig');
    assert.notEqual(calm.panelWordmarkFontSize, period.panelWordmarkFontSize);
    assert.equal(STORY_INFO_STRIP.length, 3);
    assert.deepEqual(
      STORY_INFO_STRIP.map((c) => `${c.line1} ${c.line2}`),
      ['DARK CHOCOLATE', 'SELECTED MINERALS', 'AN INDIAN BRAND'],
    );
  });

  it('contains zero unsupported medical claims, cocoa percentages, or invented nutrition figures', () => {
    const forbidden =
      /stress|anxiety|cramp|pain|hormone|pms|relief|inflammation|brain cell|nerve|uterine|mg|mcg|kcal|%\s*cocoa|70%|ashwagandha|cure|treatment|medical|clinical/i;
    for (const lang of ['en', 'hi'] as const) {
      for (const id of ['bergamot', 'fig'] as const) {
        const c = getStoryEditorialContent(id, lang);
        const combined = [
          c.eyebrow,
          ...c.headlineLines,
          c.description,
          c.closingLine,
          c.ctaLabel,
          c.panelIdLine1,
          c.panelIdLine2,
          ...c.infoStrip.map((s) => `${s.line1} ${s.line2}`),
        ].join(' ');
        assert.equal(
          forbidden.test(combined),
          false,
          `Unexpected claim text in ${id} (${lang}): ${combined}`,
        );
      }
    }
  });
});

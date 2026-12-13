import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CRAFTSMANSHIP_PILLARS } from '../data/products';
import { HAPPIME_CONTENT } from '../data/happimeContent';
import {
  ABOUT_DARK_CHOCOLATE_ASSET,
  ABOUT_LETTER_PALETTE,
  computeLetterUnfoldState,
  getAboutLetterContent,
  getThoughtfulDetailsColumns,
} from './aboutLetter';

test('delivers exact approved English copy for all three editorial chapters and restores the 4 original brand points verbatim', () => {
  const en = getAboutLetterContent('en');

  // Experience 01 — Cover & Personal Letter (preserved intact)
  assert.equal(en.experience01.eyebrow, 'ABOUT HappiMe');
  assert.equal(en.experience01.noteTag, 'A LITTLE NOTE / 01');
  assert.deepEqual(en.experience01.headlineLines, [
    'To the person',
    'behind all',
    'the things',
    'you do.',
  ]);
  assert.equal(
    en.experience01.supportingLine,
    'Not another thing on your to-do list. Just a little something for yourself.',
  );
  assert.equal(en.experience01.letterSalutation, 'Dear you,');
  assert.deepEqual(en.experience01.letterParagraphs, [
    'Somewhere between the plans, the people and the everyday rush, there is still a little moment that belongs entirely to you.',
    "That's the moment we had in mind when creating HappiMe.",
    'Not because every day has to be perfect. Not because every moment has to be productive.',
    'But because the little things you do for yourself matter, too.',
    'Different days. Different feelings. Always a little room for you.',
  ]);
  assert.equal(en.experience01.letterSignOff, 'With a little love,');
  assert.equal(en.experience01.letterBrandName, 'HappiMe');
  assert.equal(en.experience01.letterTagline, 'Small Bites. Lasting Happiness.');

  // Experience 02 — Four Thoughtful Details (exact restored original points)
  assert.equal(en.experience02.eyebrow, 'THE LITTLE THOUGHTS BEHIND HappiMe');
  assert.deepEqual(en.experience02.headlineLines, [
    "It's the little things",
    'that make all the difference.',
  ]);
  assert.equal(
    en.experience02.supportingCopy,
    'Four thoughtful details. One little reason to smile.',
  );
  assert.equal(en.experience02.details.length, 4);
  assert.deepEqual(
    en.experience02.details.map((d) => [d.number, d.title, d.description]),
    CRAFTSMANSHIP_PILLARS.map((p) => [p.number, p.title, p.detail]),
  );

  // Only Point 04 carries the functional View Product Information link
  assert.deepEqual(
    en.experience02.details.map((d) => d.actionLabel ?? null),
    [null, null, null, 'View Product Information'],
  );

  // Hindi localization preserves the exact 4 original Hindi pillars verbatim
  const hi = getAboutLetterContent('hi');
  assert.deepEqual(
    hi.experience02.details.map((d) => [d.number, d.title, d.description]),
    HAPPIME_CONTENT.hi.brandStory.pillars.map((p) => [
      p.number,
      p.title,
      p.detail,
    ]),
  );
  assert.equal(
    hi.experience02.details[3].actionLabel,
    HAPPIME_CONTENT.hi.brandStory.viewProductInfoCta,
  );

  // Removed 3-row moments copy must never reappear
  const serializedEn = JSON.stringify(en);
  for (const removedPhrase of [
    'Some moments are worth keeping.',
    'A moment between everything.',
    "Today doesn't have to feel like yesterday.",
    "You don't always need a reason.",
  ]) {
    assert.equal(
      serializedEn.includes(removedPhrase),
      false,
      `Removed phrase must not remain: ${removedPhrase}`,
    );
  }

  // Experience 03 — A Little Reminder (preserved intact)
  assert.equal(en.experience03.eyebrow, 'A LITTLE REMINDER FROM HappiMe');
  assert.deepEqual(en.experience03.mainStatementLines, [
    'You are more than',
    'the things you get done.',
  ]);
  assert.equal(
    `${en.experience03.secondaryPrefix}${en.experience03.secondaryUnderlined}${en.experience03.secondaryPunctuation}`,
    'Make a little room for you.',
  );
  assert.equal(
    en.experience03.supportingCopy,
    'However today feels, whatever tomorrow brings, your little moments are yours to keep.',
  );
  assert.equal(en.experience03.brandSignature, 'Small Bites. Lasting Happiness.');
  assert.equal(en.experience03.ctaLabel, 'Find Your Little Moment');
});

test('enforces strict HappiMe spelling, approved palette tokens, authentic dark chocolate asset, and zero fabricated claims', () => {
  assert.equal(ABOUT_LETTER_PALETTE.deepTeal, '#0B6477');
  assert.equal(ABOUT_LETTER_PALETTE.darkTeal, '#073D49');
  assert.equal(ABOUT_LETTER_PALETTE.deepestTeal, '#052D36');
  assert.equal(ABOUT_LETTER_PALETTE.peachPink, '#F7B5AD');
  assert.equal(ABOUT_LETTER_PALETTE.darkRose, '#632E36');
  assert.equal(ABOUT_LETTER_PALETTE.paperCanvas, '#F7F5EF');
  assert.equal(ABOUT_LETTER_PALETTE.letterSurface, '#FFFEFA');
  assert.equal(ABOUT_LETTER_PALETTE.softTeal, '#E5F3F5');
  assert.equal(ABOUT_LETTER_PALETTE.softPeach, '#FBE5DE');

  const combined = JSON.stringify({
    en: getAboutLetterContent('en'),
    hi: getAboutLetterContent('hi'),
  });

  // Never misspell HappiMe
  assert.equal(
    /\b(HAPPIME|Happime|HAPPIMe|HAPPYME|HappyMe|Happy Me|HAPPI ME)\b/.test(
      combined,
    ),
    false,
  );

  // Zero invented medical, pain-relief, clinical, founder, or testimonial claims
  assert.equal(
    /pain relief|cures|hormone|clinical|testimonial|founded in|our founder|fssai/i.test(
      combined,
    ),
    false,
  );

  // Authentic dark chocolate square asset for Point 02 exists on disk
  const assetDiskPath = path.resolve(
    'public',
    ABOUT_DARK_CHOCOLATE_ASSET.replace(/^\//, ''),
  );
  assert.equal(
    fs.existsSync(assetDiskPath),
    true,
    'Point 02 authentic dark chocolate cutout asset must exist',
  );
});

test('maps responsive viewports from 320px to 3840px cleanly across 1, 2, and 4 editorial bento columns', () => {
  for (const w of [320, 360, 390, 430, 599]) {
    assert.equal(getThoughtfulDetailsColumns(w), 1);
  }
  for (const w of [600, 768, 1024, 1279]) {
    assert.equal(getThoughtfulDetailsColumns(w), 2);
  }
  for (const w of [1280, 1440, 1920, 2560, 3840]) {
    assert.equal(getThoughtfulDetailsColumns(w), 4);
  }
});

test('computes smooth bounded paper-unfold kinematics with instant flat resting state on reduced motion and narrow screens', () => {
  const entry = computeLetterUnfoldState({
    viewportProgress: 0.04,
    viewportWidth: 1440,
    reducedMotion: false,
  });
  assert.equal(entry.unfoldProgress, 0);
  assert.equal(entry.foldRotateXDeg, -14);
  assert.equal(entry.deskTiltDeg, -0.75);

  const settled = computeLetterUnfoldState({
    viewportProgress: 0.36,
    viewportWidth: 1440,
    reducedMotion: false,
  });
  assert.equal(settled.unfoldProgress, 1);
  assert.equal(settled.foldRotateXDeg, 0);
  assert.equal(settled.arrivalTranslateYPx, 0);
  assert.equal(settled.readingRevealed, true);
  assert.equal(settled.signatureRevealed, true);

  for (const width of [320, 390, 768, 1024]) {
    const mobile = computeLetterUnfoldState({
      viewportProgress: 0.25,
      viewportWidth: width,
      reducedMotion: false,
    });
    assert.equal(mobile.deskTiltDeg, 0);
  }

  const reduced = computeLetterUnfoldState({
    viewportProgress: 0,
    viewportWidth: 1440,
    reducedMotion: true,
  });
  assert.equal(reduced.unfoldProgress, 1);
  assert.equal(reduced.foldRotateXDeg, 0);
  assert.equal(reduced.deskTiltDeg, 0);
  assert.equal(reduced.readingRevealed, true);
  assert.equal(reduced.signatureRevealed, true);
});

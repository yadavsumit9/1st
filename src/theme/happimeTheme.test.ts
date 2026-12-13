import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getHeaderColorState,
  getThemeForSlot,
  getThemeWorldId,
  HAPPIME_BRAND_PALETTE,
  HAPPIME_NEUTRALS,
  HAPPIME_THEMES,
} from './happimeTheme';
import type { StageSceneId } from '../utils/stageChoreography';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test('maps product slots stably to Deep Teal Calm (#0B6477) and centralized Peach Pink Period (#F7B5AD) worlds', () => {
  assert.equal(getThemeWorldId('bergamot'), 'calm');
  assert.equal(getThemeWorldId('fig'), 'period');
  assert.equal(HAPPIME_BRAND_PALETTE.calm.primary, '#0B6477');
  assert.equal(HAPPIME_BRAND_PALETTE.period.primary, '#F7B5AD');
  assert.equal(getThemeForSlot('bergamot').heroBg, '#0B6477');
  assert.equal(getThemeForSlot('fig').heroBg, HAPPIME_BRAND_PALETTE.period.primary);

  // Sliding marquee colour synchronization follows the authoritative product theme
  const calm = getThemeForSlot('bergamot');
  assert.equal(calm.ribbonBg, '#073D49');
  assert.equal(calm.ribbonFg, '#FFFFFF');
  assert.equal(calm.ribbonAccent, '#65C4CF');
  assert.equal(calm.ribbonSecondaryAccent, '#F7B5AD');

  const period = getThemeForSlot('fig');
  assert.equal(period.ribbonBg, '#632E36');
  assert.equal(period.ribbonFg, '#FFFFFF');
  assert.equal(period.ribbonAccent, '#F7B5AD');
  assert.equal(period.ribbonSecondaryAccent, '#FAD5CF');
  assert.notEqual(period.ribbonBg, calm.ribbonBg);
});

test('defines all 22 required semantic CSS variables for both Calm and Period worlds', () => {
  const requiredVars = [
    '--brand-primary',
    '--brand-secondary',
    '--brand-accent',
    '--brand-dark',
    '--page-background',
    '--surface-background',
    '--hero-background',
    '--hero-text',
    '--hero-muted-text',
    '--section-background',
    '--section-text',
    '--studio-background',
    '--studio-glow',
    '--studio-text',
    '--button-background',
    '--button-text',
    '--button-hover',
    '--button-border',
    '--border-colour',
    '--focus-ring',
    '--shadow-colour',
    '--decorative-accent',
  ] as const;

  for (const theme of [HAPPIME_THEMES.calm, HAPPIME_THEMES.period]) {
    for (const token of requiredVars) {
      assert.ok(
        theme.cssVars[token] && theme.cssVars[token].length > 0,
        `Missing token ${token} in ${theme.id}`
      );
    }
  }
});

test('enforces WCAG AA >= 4.5:1 text contrast on all primary Calm, Period, and Neutral combinations', () => {
  const pairs: [string, string, string][] = [
    ['White on Calm Hero #0B6477', '#FFFFFF', HAPPIME_THEMES.calm.heroBg],
    ['Soft Teal on Calm Hero #0B6477', HAPPIME_THEMES.calm.heroMuted, HAPPIME_THEMES.calm.heroBg],
    ['Readable Light Teal on Calm Hero #0B6477', HAPPIME_BRAND_PALETTE.calm.readableAccent, HAPPIME_THEMES.calm.heroBg],
    ['Dark Teal on Calm CTA #FFFFFF', HAPPIME_THEMES.calm.heroCtaFg, HAPPIME_THEMES.calm.heroCtaBg],
    ['White on Calm Marquee #073D49', HAPPIME_THEMES.calm.ribbonFg, HAPPIME_THEMES.calm.ribbonBg],
    ['Dark Rose on Period Hero #F7B5AD', HAPPIME_THEMES.period.heroInk, HAPPIME_THEMES.period.heroBg],
    ['Deep Rose on Period Hero #F7B5AD', HAPPIME_THEMES.period.heroMuted, HAPPIME_THEMES.period.heroBg],
    ['White on Period CTA #632E36', HAPPIME_THEMES.period.heroCtaFg, HAPPIME_THEMES.period.heroCtaBg],
    ['White on Period Marquee #632E36', HAPPIME_THEMES.period.ribbonFg, HAPPIME_THEMES.period.ribbonBg],
    ['Dark Teal on Calm Soft Teal #E5F3F5', HAPPIME_NEUTRALS.calmDarkTeal, HAPPIME_NEUTRALS.calmSoftBg],
    ['Deep Rose on Period Soft Peach #FFF0EB', HAPPIME_NEUTRALS.periodDeepRose, HAPPIME_NEUTRALS.periodSoftPeach],
    ['Primary Text on White', HAPPIME_NEUTRALS.primaryText, HAPPIME_NEUTRALS.white],
    ['Secondary Text on White', HAPPIME_NEUTRALS.secondaryText, HAPPIME_NEUTRALS.white],
    ['White on Calm Explorer #073D49', '#FFFFFF', HAPPIME_THEMES.calm.explorerBg],
    ['Soft Teal on Calm Explorer #073D49', HAPPIME_THEMES.calm.explorerMuted, HAPPIME_THEMES.calm.explorerBg],
    ['Light Teal Accent on Calm Explorer #073D49', HAPPIME_THEMES.calm.explorerAccent, HAPPIME_THEMES.calm.explorerBg],
    ['White on Period Explorer #482128', '#FFFFFF', HAPPIME_THEMES.period.explorerBg],
    ['Light Peach on Period Explorer #482128', HAPPIME_THEMES.period.explorerMuted, HAPPIME_THEMES.period.explorerBg],
    ['Peach Pink on Deepest Teal Footer #052D36', HAPPIME_BRAND_PALETTE.period.primary, HAPPIME_NEUTRALS.footerDark],
  ];

  for (const [label, fg, bg] of pairs) {
    const ratio = contrastRatio(fg, bg);
    assert.ok(
      ratio >= 4.5,
      `${label} contrast ratio ${ratio.toFixed(2)} is below WCAG AA 4.5:1`
    );
  }
});

test('header state adapts per section beneath it and maintains WCAG AA contrast across all scenes', () => {
  const scenes: StageSceneId[] = [
    'hero',
    'story',
    'ingredients',
    'explorer',
    'collection',
    'finale',
    'craft',
  ];

  for (const themeId of ['calm', 'period'] as const) {
    for (const scene of scenes) {
      const state = getHeaderColorState(scene, themeId, true);
      assert.ok(state.background.startsWith('#'), `Expected opaque hex bg when scrolled on ${scene}/${themeId}`);
      const inkRatio = contrastRatio(state.ink, state.background);
      const ctaRatio = contrastRatio(state.ctaFg, state.ctaBg);
      assert.ok(
        inkRatio >= 4.5,
        `Header ink contrast ${inkRatio.toFixed(2)} failed on ${scene}/${themeId}`
      );
      assert.ok(
        ctaRatio >= 4.5,
        `Header CTA contrast ${ctaRatio.toFixed(2)} failed on ${scene}/${themeId}`
      );
    }
  }

  // Neutral scenes stay white regardless of active world
  assert.equal(getHeaderColorState('story', 'period', true).background, '#FFFFFF');
  assert.equal(getHeaderColorState('collection', 'calm', true).background, '#FFFFFF');
});

test('contains zero legacy Royal Blue, Bright Pink, mustard, yellow, gold, or burgundy tokens', () => {
  const serialized = JSON.stringify(HAPPIME_THEMES).toUpperCase();
  const forbidden = [
    '#003D99',
    '#07254E',
    '#09254B',
    '#0B2345',
    '#38D6F5',
    '#A8DFFF',
    '#EAF5FF',
    '#FF77AB',
    '#9C1835',
    '#58152F',
    '#FFC6DC',
    '#FFF0F5',
    '#F2D23C',
    '#F4D84A',
    '#7A1938',
    '#52142A',
    '#FAF9F5',
    '#151513',
  ];
  for (const hex of forbidden) {
    assert.equal(serialized.includes(hex), false, `Found forbidden legacy colour ${hex}`);
  }
});

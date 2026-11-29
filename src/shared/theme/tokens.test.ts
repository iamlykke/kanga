import { describe, expect, it } from '@jest/globals';

import { ACCENTS, buildTheme, lightTheme, USER_COLORS } from './tokens';

// WCAG 2.1 relative luminance and contrast ratio.
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((v) =>
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const c = lightTheme.colors;

describe('light theme contrast (constitution, Principle VII: 4.5:1)', () => {
  it.each([
    ['primary text on background', c.textPrimary, c.background],
    ['secondary text on background', c.textSecondary, c.background],
    ['muted text on background', c.textMuted, c.background],
    ['muted text on cards', c.textMuted, c.surface],
    ['danger text on cards', c.danger, c.surface],
    ['text on accent', c.onAccent, c.accent],
    ['muted text on accent', c.onAccentMuted, c.accent],
    ['accent text on its tint', c.accent, c.accentTint],
    ['accent text on the screen', c.accent, c.background],
    ['danger text on the screen', c.danger, c.background],
    ['danger text pressed', c.danger, c.dangerTint],
    ['text on danger', c.onAccent, c.danger],
    ['success text on its tint', c.success, c.successTint],
    ['success text pressed', c.success, c.successTintPressed],
  ])('%s', (_, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(USER_COLORS)('white letters on %s', (color) => {
    expect(contrast('#FFFFFF', c.user[color].solid)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(USER_COLORS)('icons on %s tint', (color) => {
    expect(contrast(c.user[color].onTint, c.user[color].tint)).toBeGreaterThanOrEqual(4.5);
  });
});

describe.each(ACCENTS)('accent %s', (accent) => {
  const a = buildTheme(accent).colors;
  it.each([
    ['text on accent', a.onAccent, a.accent],
    ['muted text on accent', a.onAccentMuted, a.accent],
    ['accent text on its tint', a.accent, a.accentTint],
    ['accent text on the screen', a.accent, a.background],
    ['accent text on cards', a.accent, a.surface],
  ])('%s', (_, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

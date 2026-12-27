export const HERO_FONT_SIZE = 64;
const HERO_FONT_SIZE_COMPACT = 48;

/** Screens lower than this (360×640 phones) get tighter forms, so the categories stay in sight. */
const COMPACT_HEIGHT = 700;

/** Room for a character in em, letter spacing included, with a margin over Onest Bold's digits. */
const DIGIT_EM = 0.66;
/** Space at the screen edges, and the caret with the currency code after the number. */
const EDGES = 40;
const CURRENCY = 60;

interface WindowSize {
  width: number;
  height: number;
  fontScale: number;
}

export function isCompactHeight(height: number): boolean {
  return height < COMPACT_HEIGHT;
}

/** The size of the big amount in a form: a long number shrinks until it fits on one line. */
export function heroFontSize(value: string, { width, height, fontScale }: WindowSize): number {
  const max = isCompactHeight(height) ? HERO_FONT_SIZE_COMPACT : HERO_FONT_SIZE;
  const room = width - EDGES - CURRENCY * fontScale;
  const fit = room / (Math.max(value.length, 1) * DIGIT_EM * fontScale);
  return Math.floor(Math.min(max, fit));
}

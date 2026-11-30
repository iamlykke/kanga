/** A key of the amount keypad: a digit, the decimal mark or backspace. */
export type KeypadKey =
  '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'decimal' | 'back';

/** Whole digits beyond this are ignored: nobody records a billion-unit expense by hand. */
const MAX_WHOLE_DIGITS = 9;

/**
 * The amount text after one key press. Keeps the text something `parseAmountInput` reads:
 * one decimal mark at most, no more cents than the currency has, no leading zeros.
 */
export function applyKey(
  value: string,
  key: KeypadKey,
  fractionDigits: number,
  decimalMark: string,
): string {
  if (key === 'back') return value.slice(0, -1);

  const markAt = value.search(/[.,]/);
  if (key === 'decimal') {
    if (fractionDigits === 0 || markAt !== -1) return value;
    return (value === '' ? '0' : value) + decimalMark;
  }

  if (markAt !== -1) {
    const fraction = value.length - markAt - 1;
    return fraction < fractionDigits ? value + key : value;
  }
  if (value === '0') return key;
  if (value.length >= MAX_WHOLE_DIGITS) return value;
  return value + key;
}

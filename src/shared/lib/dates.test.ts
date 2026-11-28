import { describe, expect, it } from '@jest/globals';
import {
  addDays,
  asIsoDate,
  dayLabel,
  isIsoDate,
  isSameMonth,
  monthIndex,
  monthRange,
  today,
} from './dates';

const d = asIsoDate;

describe('isIsoDate', () => {
  it('accepts real dates', () => expect(isIsoDate('2026-02-28')).toBe(true));
  it('rejects impossible dates', () => expect(isIsoDate('2026-02-30')).toBe(false));
  it('rejects other formats', () => expect(isIsoDate('28.11.2026')).toBe(false));
});

describe('today', () => {
  it('formats a local date', () => expect(today(new Date(2026, 10, 3))).toBe('2026-11-03'));
});

describe('addDays', () => {
  it('crosses month ends', () => expect(addDays(d('2026-11-30'), 1)).toBe('2026-12-01'));
  it('goes backwards across years', () => expect(addDays(d('2026-01-01'), -1)).toBe('2025-12-31'));
});

describe('monthRange', () => {
  it('covers November', () =>
    expect(monthRange(d('2026-11-28'))).toEqual({ start: '2026-11-01', end: '2026-11-30' }));
  it('covers a leap February', () =>
    expect(monthRange(d('2028-02-10'))).toEqual({ start: '2028-02-01', end: '2028-02-29' }));
});

describe('isSameMonth / monthIndex', () => {
  it('compares months', () => {
    expect(isSameMonth(d('2026-11-01'), d('2026-11-30'))).toBe(true);
    expect(isSameMonth(d('2026-11-30'), d('2026-12-01'))).toBe(false);
  });
  it('returns a 0-based month', () => expect(monthIndex(d('2026-11-28'))).toBe(10));
});

describe('dayLabel', () => {
  const now = d('2026-11-28');
  it('labels today', () => expect(dayLabel(now, now)).toEqual({ kind: 'today' }));
  it('labels yesterday', () =>
    expect(dayLabel(d('2026-11-27'), now)).toEqual({ kind: 'yesterday' }));
  it('labels older days by date', () =>
    expect(dayLabel(d('2026-11-26'), now)).toEqual({ kind: 'date', date: '2026-11-26' }));
});

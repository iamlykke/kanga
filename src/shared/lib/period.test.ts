import { describe, expect, it } from '@jest/globals';
import { asIsoDate } from './dates';
import { addPeriod, nextOccurrences, rollForward } from './period';

const d = asIsoDate;

describe('addPeriod', () => {
  it('adds a week', () => expect(addPeriod(d('2026-11-28'), 'week', 28)).toBe('2026-12-05'));
  it('adds a month', () => expect(addPeriod(d('2026-11-04'), 'month', 4)).toBe('2026-12-04'));
  it('adds a month across a year', () =>
    expect(addPeriod(d('2026-12-15'), 'month', 15)).toBe('2027-01-15'));

  it('clamps the 31st to short months and comes back', () => {
    const feb = addPeriod(d('2027-01-31'), 'month', 31);
    expect(feb).toBe('2027-02-28');
    const mar = addPeriod(feb, 'month', 31);
    expect(mar).toBe('2027-03-31');
    expect(addPeriod(mar, 'month', 31)).toBe('2027-04-30');
  });

  it('uses Feb 29 in leap years', () =>
    expect(addPeriod(d('2028-01-31'), 'month', 31)).toBe('2028-02-29'));

  it('handles yearly payments on Feb 29', () => {
    const next = addPeriod(d('2028-02-29'), 'year', 29);
    expect(next).toBe('2029-02-28');
    expect(addPeriod(d('2031-02-28'), 'year', 29)).toBe('2032-02-29');
  });
});

describe('rollForward', () => {
  it('keeps a future date', () =>
    expect(rollForward(d('2026-12-04'), 'month', 4, d('2026-11-28'))).toBe('2026-12-04'));
  it('keeps today', () =>
    expect(rollForward(d('2026-11-28'), 'month', 28, d('2026-11-28'))).toBe('2026-11-28'));
  it('skips several missed months', () =>
    expect(rollForward(d('2026-08-04'), 'month', 4, d('2026-11-28'))).toBe('2026-12-04'));
  it('rolls weekly payments', () =>
    expect(rollForward(d('2026-11-01'), 'week', 1, d('2026-11-28'))).toBe('2026-11-29'));
});

describe('nextOccurrences', () => {
  it('lists three months', () =>
    expect(nextOccurrences(d('2026-12-04'), 'month', 4, 3)).toEqual([
      '2026-12-04',
      '2027-01-04',
      '2027-02-04',
    ]));
});

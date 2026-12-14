import { describe, expect, it } from '@jest/globals';

import { reconcileReminderAt } from './reconcileReminder';

const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);

describe('reconcileReminderAt', () => {
  it('is 20:00 on the day «days» after the last reconciliation', () =>
    expect(reconcileReminderAt(at(14, 9), 3, at(14, 9, 5))).toEqual(at(17, 20)));

  it('is off when the setting is off or nothing was ever reconciled', () => {
    expect(reconcileReminderAt(at(14, 9), 0, at(14, 10))).toBeNull();
    expect(reconcileReminderAt(null, 3, at(14, 10))).toBeNull();
  });

  it('moves to tonight when the due time passed while the app stayed closed', () =>
    expect(reconcileReminderAt(at(1, 9), 3, at(14, 10))).toEqual(at(14, 20)));

  it('moves to tomorrow evening when tonight has passed too', () =>
    expect(reconcileReminderAt(at(1, 9), 3, at(14, 21))).toEqual(at(15, 20)));

  it('counts a late-evening reconciliation from its calendar day', () =>
    expect(reconcileReminderAt(at(14, 23), 7, at(14, 23, 1))).toEqual(at(21, 20)));
});

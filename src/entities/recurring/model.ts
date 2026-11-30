import { z } from 'zod';

import { REMIND_DAYS_OPTIONS } from '@/entities/settings/model';
import type { RecurringPayment } from '@/shared/db/schema';
import { addDays, parseIsoDate, type IsoDate } from '@/shared/lib/dates';
import { parseAmountInput } from '@/shared/lib/money';
import { nextOccurrences, type Period } from '@/shared/lib/period';
import { currencyCodeSchema, isoDateSchema } from '@/shared/lib/zod';
import { USER_COLORS, type UserColor } from '@/shared/theme/tokens';

export const PERIODS = ['week', 'month', 'year'] as const satisfies readonly Period[];

/**
 * Recurring payment form (data-model.md: RecurringPayment.name, .color, .amountMinor, .currency,
 * .period, .nextDate, .remindDaysBefore). The amount stays raw text, parsed per currency.
 */
export const recurringFormSchema = z
  .object({
    name: z.string().trim().min(1, 'errors.nameRequired').max(40, 'errors.nameTooLong'),
    color: z.enum(USER_COLORS as unknown as [UserColor, ...UserColor[]]),
    amount: z.string(),
    currency: currencyCodeSchema,
    period: z.enum(PERIODS),
    nextDate: isoDateSchema,
    remindDaysBefore: z.union(REMIND_DAYS_OPTIONS.map((n) => z.literal(n))),
    /** «Списывается сам»: needs a wallet and a category to record the expense in. */
    autoDebit: z.boolean(),
    walletId: z.string().nullable(),
    categoryId: z.string().nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.autoDebit && !value.walletId) {
      ctx.addIssue({ code: 'custom', path: ['walletId'], message: 'errors.walletRequired' });
    }
    if (value.autoDebit && !value.categoryId) {
      ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'errors.categoryRequired' });
    }
    if (value.amount.trim() === '') {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountRequired' });
      return;
    }
    const minor = parseAmountInput(value.amount, value.currency);
    if (minor === null) {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountInvalid' });
    } else if (minor === 0) {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountPositive' });
    }
  });

export type RecurringFormValues = z.infer<typeof recurringFormSchema>;

/** How many future occurrences get a reminder scheduled (research.md §6). */
export const REMINDED_OCCURRENCES = 3;

/** Reminders go off at 10:00 local time. */
export const REMINDER_HOUR = 10;

export interface Reminder {
  /** The payment date the reminder is about. */
  paymentDate: IsoDate;
  /** When it fires. */
  fireAt: Date;
}

/**
 * Reminders for the next three occurrences, `remindDaysBefore` days ahead at 10:00. Ones whose
 * time has already passed are dropped, so a payment due tomorrow with a 3-day reminder gets none
 * for that occurrence, only for the next ones.
 */
export function upcomingReminders(
  payment: Pick<RecurringPayment, 'nextDate' | 'period' | 'anchorDay' | 'remindDaysBefore'>,
  now: Date,
): Reminder[] {
  return nextOccurrences(payment.nextDate, payment.period, payment.anchorDay, REMINDED_OCCURRENCES)
    .map((paymentDate) => {
      const fireAt = parseIsoDate(addDays(paymentDate, -payment.remindDaysBefore));
      fireAt.setHours(REMINDER_HOUR, 0, 0, 0);
      return { paymentDate, fireAt };
    })
    .filter((r) => r.fireAt.getTime() > now.getTime());
}

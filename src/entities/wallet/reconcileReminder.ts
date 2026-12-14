import type { ReconcileRemindDays } from '@/entities/settings/model';

/** Reminders go out in the evening, when people usually check their accounts. */
export const RECONCILE_REMINDER_HOUR = 20;

/**
 * When to remind about reconciling: 20:00 on the day `days` after the last reconciliation. If that
 * moment has already passed (the app wasn't opened for a while), the nearest 20:00 still ahead.
 * Null when the reminder is off or the user has never reconciled (no wallet yet).
 */
export function reconcileReminderAt(
  lastReconciledAt: Date | null,
  days: ReconcileRemindDays,
  now: Date,
): Date | null {
  if (days === 0 || lastReconciledAt === null) return null;
  const due = new Date(lastReconciledAt);
  due.setDate(due.getDate() + days);
  due.setHours(RECONCILE_REMINDER_HOUR, 0, 0, 0);
  if (due.getTime() > now.getTime()) return due;
  const next = new Date(now);
  next.setHours(RECONCILE_REMINDER_HOUR, 0, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next;
}

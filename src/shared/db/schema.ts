import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import type { CurrencyCode } from '@/shared/lib/currency';
import type { IsoDate } from '@/shared/lib/dates';
import type { Period } from '@/shared/lib/period';
import type { UserColor } from '@/shared/theme/tokens';

import type { IconName } from '../ui/Icon';

/**
 * On-device database schema (contracts/storage.md). Money columns are integer minor units,
 * dates are "YYYY-MM-DD" text, timestamps are ISO text. Never edit a committed migration:
 * change this file and run `npm run db:generate`.
 */

export const wallets = sqliteTable('wallets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  currency: text('currency').$type<CurrencyCode>().notNull(),
  initialMinor: integer('initial_minor').notNull().default(0),
  color: text('color').$type<UserColor>().notNull(),
  quickPick: integer('quick_pick', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull(),
  /** Soft delete: hidden everywhere, but past expenses keep pointing at it. */
  deletedAt: text('deleted_at'),
});

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  icon: text('icon').$type<IconName>().notNull(),
  color: text('color').$type<UserColor>().notNull(),
  isStarter: integer('is_starter', { mode: 'boolean' }).notNull().default(false),
  isFavorite: integer('is_favorite', { mode: 'boolean' }).notNull().default(false),
  /** «Другое»: can't be deleted; deleted categories' expenses move here. */
  isFallback: integer('is_fallback', { mode: 'boolean' }).notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
});

export type OperationKind = 'expense' | 'topup' | 'adjustment';

/** Expenses, top-ups and balance corrections: everything that changes a wallet's balance. */
export const operations = sqliteTable(
  'operations',
  {
    id: text('id').primaryKey(),
    walletId: text('wallet_id')
      .notNull()
      .references(() => wallets.id),
    kind: text('kind').$type<OperationKind>().notNull(),
    /** Positive for expenses and top-ups; a signed delta for adjustments. */
    amountMinor: integer('amount_minor').notNull(),
    categoryId: text('category_id').references(() => categories.id),
    note: text('note'),
    date: text('date').$type<IsoDate>().notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('operations_wallet_idx').on(t.walletId),
    index('operations_date_idx').on(t.date),
    check('operations_kind_check', sql`${t.kind} in ('expense', 'topup', 'adjustment')`),
    check(
      'operations_expense_category_check',
      sql`${t.kind} <> 'expense' or ${t.categoryId} is not null`,
    ),
    check(
      'operations_amount_check',
      sql`(${t.kind} = 'adjustment' and ${t.amountMinor} <> 0) or ${t.amountMinor} > 0`,
    ),
  ],
);

export const recurringPayments = sqliteTable(
  'recurring_payments',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    color: text('color').$type<UserColor>().notNull(),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').$type<CurrencyCode>().notNull(),
    period: text('period').$type<Period>().notNull(),
    /** Day of month the payment is anchored to, so the 31st survives short months. */
    anchorDay: integer('anchor_day').notNull(),
    nextDate: text('next_date').$type<IsoDate>().notNull(),
    remindDaysBefore: integer('remind_days_before').notNull().default(1),
    notificationIds: text('notification_ids', { mode: 'json' })
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'`),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    check('recurring_period_check', sql`${t.period} in ('week', 'month', 'year')`),
    check('recurring_anchor_check', sql`${t.anchorDay} between 1 and 31`),
    check('recurring_amount_check', sql`${t.amountMinor} > 0`),
  ],
);

export type DebtDirection = 'i_owe' | 'owed_to_me';

export const debts = sqliteTable(
  'debts',
  {
    id: text('id').primaryKey(),
    direction: text('direction').$type<DebtDirection>().notNull(),
    person: text('person').notNull(),
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').$type<CurrencyCode>().notNull(),
    dueDate: text('due_date').$type<IsoDate>(),
    note: text('note'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    check('debts_direction_check', sql`${t.direction} in ('i_owe', 'owed_to_me')`),
    check('debts_amount_check', sql`${t.amountMinor} > 0`),
  ],
);

export type Wallet = typeof wallets.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type OperationRow = typeof operations.$inferSelect;
export type RecurringPayment = typeof recurringPayments.$inferSelect;
export type Debt = typeof debts.$inferSelect;

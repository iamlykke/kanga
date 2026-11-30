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
  /**
   * The bank's fee on payments in another currency, in basis points (100 = 1 %). Added on top
   * of the converted amount when an expense is paid in a foreign currency from this wallet.
   */
  fxFeeBp: integer('fx_fee_bp').notNull().default(0),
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

/** Where a top-up came from; null for top-ups recorded before incomes existed. */
export type IncomeSource = 'salary' | 'freelance' | 'refund' | 'gift' | 'other';

export type OperationKind = 'expense' | 'topup' | 'adjustment' | 'transfer_out' | 'transfer_in';

/**
 * Expenses, top-ups, balance corrections and transfers: everything that changes a wallet's
 * balance. A transfer is two rows, `transfer_out` on the source wallet and `transfer_in` on the
 * destination, sharing one `transferId`; each amount is in its own wallet's currency.
 */
export const operations = sqliteTable(
  'operations',
  {
    id: text('id').primaryKey(),
    walletId: text('wallet_id')
      .notNull()
      .references(() => wallets.id),
    kind: text('kind').$type<OperationKind>().notNull(),
    /** Positive for expenses, top-ups and transfers; a signed delta for adjustments. */
    amountMinor: integer('amount_minor').notNull(),
    categoryId: text('category_id').references(() => categories.id),
    note: text('note'),
    /**
     * An expense paid in another currency: what the receipt said, e.g. 12,50 EUR. `amountMinor`
     * stays what left the wallet, in the wallet's currency. Both null when they match.
     */
    paidAmountMinor: integer('paid_amount_minor'),
    paidCurrency: text('paid_currency').$type<CurrencyCode>(),
    /** Top-ups only: «Зарплата», «Фриланс»… Null for every other kind and for old top-ups. */
    incomeSource: text('income_source').$type<IncomeSource>(),
    /** Links the two halves of a transfer; null for every other kind. */
    transferId: text('transfer_id'),
    date: text('date').$type<IsoDate>().notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('operations_wallet_idx').on(t.walletId),
    index('operations_date_idx').on(t.date),
    index('operations_transfer_idx').on(t.transferId),
    check(
      'operations_kind_check',
      sql`${t.kind} in ('expense', 'topup', 'adjustment', 'transfer_out', 'transfer_in')`,
    ),
    check(
      'operations_transfer_id_check',
      sql`(${t.kind} in ('transfer_out', 'transfer_in')) = (${t.transferId} is not null)`,
    ),
    check(
      'operations_expense_category_check',
      sql`${t.kind} <> 'expense' or ${t.categoryId} is not null`,
    ),
    check(
      'operations_income_source_check',
      sql`${t.incomeSource} is null or (${t.kind} = 'topup' and ${t.incomeSource} in ('salary', 'freelance', 'refund', 'gift', 'other'))`,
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
    /**
     * Debited by itself (Spotify): on its date an expense is recorded from `walletId` in
     * `categoryId` and the date moves on. Off (rent paid by hand): only a reminder.
     */
    autoDebit: integer('auto_debit', { mode: 'boolean' }).notNull().default(false),
    walletId: text('wallet_id').references(() => wallets.id),
    categoryId: text('category_id').references(() => categories.id),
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
    check(
      'recurring_auto_debit_check',
      sql`${t.autoDebit} = 0 or (${t.walletId} is not null and ${t.categoryId} is not null)`,
    ),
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

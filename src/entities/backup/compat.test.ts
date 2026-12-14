import { describe, expect, it } from '@jest/globals';
import { getTableConfig, type SQLiteTable } from 'drizzle-orm/sqlite-core';

import { categories, debts, operations, recurringPayments, wallets } from '@/shared/db/schema';

/**
 * Columns a restored row must carry (NOT NULL, no default) as of the first backup format, schema 5.
 * Every backup ever made has them. A column added later restores from an old copy only if it is
 * nullable or has a default (specs/003-backup: «missing fields take their defaults»).
 */
const REQUIRED_SINCE_FIRST_BACKUP: Record<string, string[]> = {
  wallets: ['id', 'name', 'currency', 'color', 'created_at'],
  categories: ['id', 'name', 'icon', 'color'],
  operations: ['id', 'wallet_id', 'kind', 'amount_minor', 'date', 'created_at', 'updated_at'],
  recurring_payments: [
    'id',
    'name',
    'color',
    'amount_minor',
    'currency',
    'period',
    'anchor_day',
    'next_date',
    'created_at',
  ],
  debts: ['id', 'direction', 'person', 'amount_minor', 'currency', 'created_at'],
};

describe('restoring older backups', () => {
  it.each([wallets, categories, operations, recurringPayments, debts] as SQLiteTable[])(
    'needs no column in %# that old copies lack',
    (table) => {
      const config = getTableConfig(table);
      const required = config.columns
        .filter((c) => c.notNull && !c.hasDefault)
        .map((c) => c.name);
      // If this fails, give the new column a default (or make it nullable), or fill it in
      // replaceAllTables when an older backup is restored; otherwise old copies stop restoring.
      expect({ table: config.name, required }).toEqual({
        table: config.name,
        required: REQUIRED_SINCE_FIRST_BACKUP[config.name],
      });
    },
  );
});

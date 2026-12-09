import type { Db } from '@/shared/db/client';
import { categories, debts, operations, recurringPayments, wallets } from '@/shared/db/schema';

import type { BackupTables } from './format';

/** Every row of every table, as Drizzle returns them (camelCase, the schema's own types). */
export function readAllTables(db: Db): BackupTables {
  return {
    wallets: db.select().from(wallets).all(),
    categories: db.select().from(categories).all(),
    operations: db.select().from(operations).all(),
    recurringPayments: db.select().from(recurringPayments).all(),
    debts: db.select().from(debts).all(),
  };
}

/** SQLite caps bound variables per statement; inserting in chunks keeps far below it. */
const CHUNK = 50;

function chunks<T>(list: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += CHUNK) out.push(list.slice(i, i + CHUNK));
  return out;
}

/**
 * Replaces all data with a backup's, in one transaction: if any row doesn't fit the schema the
 * whole restore rolls back and the current data stays. Children are deleted before parents and
 * inserted after them, so foreign keys hold throughout. Scheduled reminders belong to this phone,
 * so their ids are dropped and rescheduled after the restore.
 */
export function replaceAllTables(db: Db, tables: BackupTables): void {
  db.transaction((tx) => {
    tx.delete(operations).run();
    tx.delete(recurringPayments).run();
    tx.delete(debts).run();
    tx.delete(categories).run();
    tx.delete(wallets).run();

    // Rows come from a parsed file: the database checks every column and constraint.
    type Insert<T> = T extends { $inferInsert: infer I } ? I : never;
    for (const part of chunks(tables.wallets)) {
      tx.insert(wallets)
        .values(part as Insert<typeof wallets>[])
        .run();
    }
    for (const part of chunks(tables.categories)) {
      tx.insert(categories)
        .values(part as Insert<typeof categories>[])
        .run();
    }
    for (const part of chunks(tables.operations)) {
      tx.insert(operations)
        .values(part as Insert<typeof operations>[])
        .run();
    }
    for (const part of chunks(tables.recurringPayments)) {
      tx.insert(recurringPayments)
        .values(
          part.map((p) => ({ ...p, notificationIds: [] })) as unknown as Insert<
            typeof recurringPayments
          >[],
        )
        .run();
    }
    for (const part of chunks(tables.debts)) {
      tx.insert(debts)
        .values(part as Insert<typeof debts>[])
        .run();
    }
  });
}

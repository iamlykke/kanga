/**
 * @jest-environment node
 */
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// Node's built-in SQLite: the same engine as the phone's, no native test dependency.
import { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from '@jest/globals';
import { getTableConfig, type SQLiteTable } from 'drizzle-orm/sqlite-core';

import * as schema from './schema';

const dir = join(__dirname, 'migrations');
const journal = JSON.parse(readFileSync(join(dir, 'meta/_journal.json'), 'utf8')) as {
  entries: { tag: string }[];
};

/** Each migration's statements, split where drizzle-kit marks them. */
const migrations = journal.entries.map(({ tag }) => ({
  tag,
  statements: readFileSync(join(dir, `${tag}.sql`), 'utf8')
    .split('--> statement-breakpoint')
    .map((s) => s.trim())
    .filter(Boolean),
}));

/**
 * Runs migrations the way the app does on start (drizzle's expo migrator): foreign keys on for
 * the connection, every pending migration inside one transaction.
 */
function migrate(db: DatabaseSync, list: typeof migrations) {
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('BEGIN');
  for (const m of list) for (const statement of m.statements) db.exec(statement);
  db.exec('COMMIT');
}

/**
 * Data a user of the very first version could have: a live and a deleted wallet, starter and
 * own categories, every kind of operation of that time, a recurring payment and a debt.
 */
function seedFirstVersion(db: DatabaseSync) {
  const now = '2026-11-28T10:00:00.000Z';
  db.exec(`
    INSERT INTO wallets (id, name, currency, initial_minor, color, quick_pick, created_at, deleted_at) VALUES
      ('w1', 'Личный счёт', 'RSD', 5000000, 'violet', 1, '${now}', NULL),
      ('w2', 'Наличные', 'EUR', 20000, 'teal', 0, '${now}', '2026-11-29T10:00:00.000Z');
    INSERT INTO categories (id, name, icon, color, is_starter, is_favorite, is_fallback, sort_order) VALUES
      ('food', 'Еда', 'cart-outline', 'green', 1, 1, 0, 0),
      ('other', 'Другое', 'dots-horizontal', 'gray', 1, 0, 1, 9),
      ('own', 'Кофе', 'coffee-outline', 'amber', 0, 0, 0, 10);
    INSERT INTO operations (id, wallet_id, kind, amount_minor, category_id, note, date, created_at, updated_at) VALUES
      ('o1', 'w1', 'expense', 125000, 'food', 'вода', '2026-11-28', '${now}', '${now}'),
      ('o2', 'w1', 'topup', 1000000, NULL, NULL, '2026-11-28', '${now}', '${now}'),
      ('o3', 'w1', 'adjustment', -30000, NULL, NULL, '2026-11-28', '${now}', '${now}'),
      ('o4', 'w2', 'expense', 450, 'own', NULL, '2026-11-28', '${now}', '${now}');
    INSERT INTO recurring_payments (id, name, color, amount_minor, currency, period, anchor_day, next_date, remind_days_before, notification_ids, created_at) VALUES
      ('r1', 'Netflix', 'coral', 1299, 'EUR', 'month', 5, '2026-12-05', 1, '["n1"]', '${now}');
    INSERT INTO debts (id, direction, person, amount_minor, currency, due_date, note, created_at) VALUES
      ('d1', 'owed_to_me', 'Аня', 300000, 'RSD', NULL, NULL, '${now}');
  `);
}

/** An expense pointing at a category that no longer exists, as builds before 0004 allowed. */
function seedOrphanExpense(db: DatabaseSync) {
  db.exec('PRAGMA foreign_keys = OFF;');
  db.exec(`INSERT INTO operations (id, wallet_id, kind, amount_minor, category_id, date, created_at, updated_at)
    VALUES ('o5', 'w1', 'expense', 9900, 'gone', '2026-12-01', '2026-12-01T10:00:00.000Z', '2026-12-01T10:00:00.000Z');`);
}

const tables: SQLiteTable[] = [
  schema.wallets,
  schema.categories,
  schema.operations,
  schema.recurringPayments,
  schema.debts,
];

describe('database migrations', () => {
  it('are all listed in migrations.js, in order', () => {
    const index = readFileSync(join(dir, 'migrations.js'), 'utf8');
    for (const { tag } of migrations) expect(index).toContain(`./${tag}.sql`);
  });

  it('take a first-version database to the latest schema without losing data', () => {
    const db = new DatabaseSync(':memory:');
    const orphansFixedAt = migrations.findIndex((m) => m.tag === '0004_incomes_auto_debit');
    migrate(db, migrations.slice(0, 1));
    seedFirstVersion(db);
    migrate(db, migrations.slice(1, orphansFixedAt));
    seedOrphanExpense(db);
    migrate(db, migrations.slice(orphansFixedAt));

    const count = (table: string) =>
      (db.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
    expect(count('wallets')).toBe(2);
    expect(count('categories')).toBe(3);
    expect(count('operations')).toBe(5);
    expect(count('recurring_payments')).toBe(1);
    expect(count('debts')).toBe(1);

    const op = (id: string) =>
      db.prepare('SELECT * FROM operations WHERE id = ?').get(id) as Record<string, unknown>;
    expect(op('o1')).toMatchObject({ amount_minor: 125000, category_id: 'food', note: 'вода' });
    expect(op('o3')).toMatchObject({ kind: 'adjustment', amount_minor: -30000 });
    // The orphaned expense moved to «Другое» instead of breaking the start.
    expect(op('o5')).toMatchObject({ category_id: 'other' });
    expect(db.prepare('SELECT icon FROM categories WHERE id = ?').get('other')).toEqual({
      icon: 'tag-outline',
    });
    expect(db.prepare('SELECT auto_debit FROM recurring_payments').get()).toEqual({
      auto_debit: 0,
    });

    expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
    expect(db.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
    // A hand-fixed rebuild must not leave temporary tables behind.
    expect(
      db.prepare(`SELECT name FROM sqlite_master WHERE name LIKE '\\_\\_new%' ESCAPE '\\'`).all(),
    ).toEqual([]);
  });

  it('end with exactly the columns and indexes schema.ts declares', () => {
    const db = new DatabaseSync(':memory:');
    migrate(db, migrations);
    expect(tables.length).toBe(5);
    for (const table of tables) {
      const config = getTableConfig(table);
      const actual = (
        db.prepare(`PRAGMA table_info(${config.name})`).all() as {
          name: string;
          notnull: number;
        }[]
      )
        .map((c) => `${c.name}${c.notnull ? ' not null' : ''}`)
        .sort();
      const expected = config.columns.map((c) => `${c.name}${c.notNull ? ' not null' : ''}`).sort();
      expect({ table: config.name, columns: actual }).toEqual({
        table: config.name,
        columns: expected,
      });

      const indexes = (
        db.prepare(`PRAGMA index_list(${config.name})`).all() as { name: string; origin: string }[]
      )
        .filter((i) => i.origin === 'c')
        .map((i) => i.name)
        .sort();
      expect({ table: config.name, indexes }).toEqual({
        table: config.name,
        indexes: config.indexes.map((i) => i.config.name).sort(),
      });
    }
  });
});

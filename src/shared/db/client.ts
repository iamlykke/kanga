import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import './privateErrors';
import * as schema from './schema';

/**
 * One database file on the device. The change listener lets Drizzle's `useLiveQuery`
 * re-render screens whenever a table they read is written to.
 */
export const sqlite = openDatabaseSync('kanga.db', { enableChangeListener: true });

// SQLite leaves foreign keys off unless asked, per connection.
sqlite.execSync('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });

export type Db = typeof db;

/** A transaction handle inside `db.transaction((tx) => …)`. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

/** Repo helpers that work both on their own and inside a caller's transaction. */
export type DbOrTx = Db | Tx;

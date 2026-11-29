import { eq } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { debts } from '@/shared/db/schema';

/** Every debt; sorting and splitting by direction happen in `splitAndSortDebts`. */
export const debtsQuery = (db: Db) => db.select().from(debts);

export const debtQuery = (db: Db, id: string) => db.select().from(debts).where(eq(debts.id, id));

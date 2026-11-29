import { asc, eq } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { recurringPayments } from '@/shared/db/schema';

/** Recurring payments, nearest first; use with `useLiveQuery`. */
export const recurringQuery = (db: Db) =>
  db
    .select()
    .from(recurringPayments)
    .orderBy(asc(recurringPayments.nextDate), asc(recurringPayments.name));

export const recurringByIdQuery = (db: Db, id: string) =>
  db.select().from(recurringPayments).where(eq(recurringPayments.id, id));

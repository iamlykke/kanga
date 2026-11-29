import { and, eq } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { operations } from '@/shared/db/schema';

/** One expense by id, for the edit screen; use with `useLiveQuery`. */
export const expenseQuery = (db: Db, id: string) =>
  db
    .select()
    .from(operations)
    .where(and(eq(operations.id, id), eq(operations.kind, 'expense')));

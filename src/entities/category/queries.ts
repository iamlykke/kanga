import { asc } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { categories } from '@/shared/db/schema';

/** All categories in grid order; use with `useLiveQuery`. */
export const categoriesQuery = (db: Db) =>
  db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.name));

import { count } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { categories } from '@/shared/db/schema';
import { i18n } from '@/shared/i18n';

import { FALLBACK_CATEGORY_ID, STARTER_CATEGORIES } from './starter';

/**
 * Inserts the starter categories on first run (contracts/storage.md, Seed). Names are written
 * in the current language at seed time; after that they are the user's own data.
 */
export async function seedCategoriesIfEmpty(db: Db): Promise<void> {
  const [row] = await db.select({ n: count() }).from(categories);
  if ((row?.n ?? 0) > 0) return;

  await db.insert(categories).values(
    STARTER_CATEGORIES.map((c, index) => ({
      id: c.id,
      name: i18n.t(`categories.starter.${c.id}`),
      icon: c.icon,
      color: c.color,
      isStarter: true,
      isFavorite: c.isFavorite,
      isFallback: c.id === FALLBACK_CATEGORY_ID,
      sortOrder: index,
    })),
  );
}

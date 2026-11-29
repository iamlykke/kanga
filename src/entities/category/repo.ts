import { count, eq, max } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { categories, operations, type Category } from '@/shared/db/schema';
import { i18n, starterNameIn, SUPPORTED_LANGUAGES, type Language } from '@/shared/i18n';
import { newId } from '@/shared/lib/id';

import { canAddFavorite, type CategoryFormValues } from './model';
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

/**
 * After a language switch: starter categories still named as we seeded them, in any language,
 * get their name in the new one. A category the user renamed keeps the name they gave it.
 */
export function relocalizeStarterCategories(db: Db, language: Language): void {
  db.transaction((tx) => {
    for (const starter of STARTER_CATEGORIES) {
      const ours = SUPPORTED_LANGUAGES.map((lang) => starterNameIn(lang, starter.id));
      const target = starterNameIn(language, starter.id);
      const row = tx
        .select({ name: categories.name })
        .from(categories)
        .where(eq(categories.id, starter.id))
        .get();
      if (row && row.name !== target && ours.includes(row.name)) {
        tx.update(categories).set({ name: target }).where(eq(categories.id, starter.id)).run();
      }
    }
  });
}

/** Adds a category after the existing ones; it is not a favorite until the user marks it. */
export function createCategory(db: Db, input: CategoryFormValues): string {
  const id = newId();
  db.transaction((tx) => {
    const last =
      tx
        .select({ n: max(categories.sortOrder) })
        .from(categories)
        .get()?.n ?? -1;
    tx.insert(categories)
      .values({ id, ...input, name: input.name.trim(), sortOrder: last + 1 })
      .run();
  });
  return id;
}

/** Renames a category or changes its icon and color. */
export function updateCategory(db: Db, id: string, input: CategoryFormValues): void {
  db.update(categories)
    .set({ ...input, name: input.name.trim() })
    .where(eq(categories.id, id))
    .run();
}

/**
 * Marks or unmarks a favorite. Marking past the limit of seven (FR-013a) is refused and returns
 * false, so a fast double tap can't slip an eighth one in.
 */
export function setFavorite(db: Db, id: string, isFavorite: boolean): boolean {
  return db.transaction((tx) => {
    if (isFavorite) {
      const all = tx.select({ isFavorite: categories.isFavorite }).from(categories).all();
      if (!canAddFavorite(all)) return false;
    }
    tx.update(categories).set({ isFavorite }).where(eq(categories.id, id)).run();
    return true;
  });
}

/**
 * Deletes a category in one transaction: its expenses move to «Другое» first (FR-014). The
 * fallback category itself can't be deleted.
 */
export function removeCategory(db: Db, category: Pick<Category, 'id' | 'isFallback'>): void {
  if (category.isFallback) throw new Error('The fallback category cannot be deleted');
  db.transaction((tx) => {
    const fallback = tx
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.isFallback, true))
      .get();
    if (!fallback) throw new Error('No fallback category');
    tx.update(operations)
      .set({ categoryId: fallback.id })
      .where(eq(operations.categoryId, category.id))
      .run();
    tx.delete(categories).where(eq(categories.id, category.id)).run();
  });
}

/** How many expenses use a category, for the delete confirmation. */
export function categoryExpenseCount(db: Db, id: string): number {
  return (
    db.select({ n: count() }).from(operations).where(eq(operations.categoryId, id)).get()?.n ?? 0
  );
}

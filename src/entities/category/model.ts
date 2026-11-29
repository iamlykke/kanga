import { z } from 'zod';

import type { Category } from '@/shared/db/schema';
import { USER_COLORS, type UserColor } from '@/shared/theme/tokens';
import type { IconName } from '@/shared/ui/Icon';

import { MAX_FAVORITE_CATEGORIES } from './starter';

/** Icons offered for a category (FR-013: «из предложенного набора»); starter icons come first. */
export const CATEGORY_ICONS: readonly IconName[] = [
  'cart-outline',
  'coffee-outline',
  'car-outline',
  'shopping-outline',
  'play-circle-outline',
  'heart-outline',
  'home-outline',
  'cellphone',
  'wifi',
  'lightning-bolt-outline',
  'silverware-fork-knife',
  'glass-cocktail',
  'bus',
  'train',
  'airplane',
  'gas-station-outline',
  'beach',
  'gift-outline',
  'paw-outline',
  'baby-carriage',
  'school-outline',
  'book-open-outline',
  'dumbbell',
  'pill',
  'gamepad-variant-outline',
  'music-note-outline',
  'ticket-outline',
  'tshirt-crew-outline',
  'content-cut',
  'flower-outline',
  'tools',
  'water-outline',
  'briefcase-outline',
  'bank-outline',
  'cash',
  'dots-horizontal',
];

/**
 * Form schema for creating or renaming a category (data-model.md, Category.name: 1–24 chars,
 * unique case-insensitively). Uniqueness needs the other names, so the schema is built per form.
 */
export function categoryFormSchema(otherNames: readonly string[]) {
  const taken = new Set(otherNames.map(normalizeName));
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, 'errors.nameRequired')
      .max(24, 'errors.categoryNameTooLong')
      .refine((name) => !taken.has(normalizeName(name)), 'errors.categoryNameTaken'),
    icon: z.custom<IconName>(
      (value) => typeof value === 'string' && (CATEGORY_ICONS as readonly string[]).includes(value),
    ),
    color: z.enum(USER_COLORS as unknown as [UserColor, ...UserColor[]]),
  });
}

export type CategoryFormValues = z.infer<ReturnType<typeof categoryFormSchema>>;

export function normalizeName(name: string): string {
  return name.trim().toLocaleLowerCase('ru');
}

/** Names of the other categories, to check a new or renamed one against. */
export function otherCategoryNames(categories: readonly Category[], exceptId?: string): string[] {
  return categories.filter((c) => c.id !== exceptId).map((c) => c.name);
}

/** A category can join the favorites while fewer than seven are marked (FR-013a). */
export function canAddFavorite(categories: readonly Pick<Category, 'isFavorite'>[]): boolean {
  return categories.filter((c) => c.isFavorite).length < MAX_FAVORITE_CATEGORIES;
}

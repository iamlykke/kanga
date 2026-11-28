import type { UserColor } from '@/shared/theme/tokens';
import type { IconName } from '@/shared/ui/Icon';

export type StarterCategoryId =
  | 'food'
  | 'cafe'
  | 'transport'
  | 'shopping'
  | 'subscriptions'
  | 'health'
  | 'rent'
  | 'mobile'
  | 'internet'
  | 'utilities'
  | 'other';

interface StarterCategory {
  id: StarterCategoryId;
  icon: IconName;
  color: UserColor;
  isFavorite: boolean;
}

/** The fallback category: undeletable, receives expenses of deleted categories (FR-014). */
export const FALLBACK_CATEGORY_ID: StarterCategoryId = 'other';

/**
 * Starter set from spec US4, in grid order. The first seven are favorites, shown in the
 * expense form's grid; the rest sit under «Ещё». Ids are stable, names come from i18n.
 */
export const STARTER_CATEGORIES: readonly StarterCategory[] = [
  { id: 'food', icon: 'cart-outline', color: 'teal', isFavorite: true },
  { id: 'cafe', icon: 'coffee-outline', color: 'coral', isFavorite: true },
  { id: 'transport', icon: 'car-outline', color: 'blue', isFavorite: true },
  { id: 'shopping', icon: 'shopping-outline', color: 'pink', isFavorite: true },
  { id: 'subscriptions', icon: 'play-circle-outline', color: 'violet', isFavorite: true },
  { id: 'health', icon: 'heart-outline', color: 'green', isFavorite: true },
  { id: 'rent', icon: 'home-outline', color: 'amber', isFavorite: true },
  { id: 'mobile', icon: 'cellphone', color: 'teal', isFavorite: false },
  { id: 'internet', icon: 'wifi', color: 'blue', isFavorite: false },
  { id: 'utilities', icon: 'lightning-bolt-outline', color: 'amber', isFavorite: false },
  { id: 'other', icon: 'dots-horizontal', color: 'gray', isFavorite: false },
];

export const MAX_FAVORITE_CATEGORIES = 7;

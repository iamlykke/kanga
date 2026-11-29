import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { memo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { canAddFavorite } from '@/entities/category/model';
import { categoriesQuery } from '@/entities/category/queries';
import { setFavorite } from '@/entities/category/repo';
import { db } from '@/shared/db/client';
import type { Category } from '@/shared/db/schema';
import { makeStyles, useTheme } from '@/shared/theme';
import { AddRow } from '@/shared/ui/AddRow';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';
import { useConfirm } from '@/shared/ui/ConfirmDialog';
import { PressableSurface } from '@/shared/ui/PressableSurface';

/** All categories with a star for favorites; a row opens the category to rename or delete. */
export default function CategoriesScreen() {
  const { t } = useTranslation();
  const { alert, dialog } = useConfirm();
  const styles = useStyles();
  const { data: categories } = useLiveQuery(categoriesQuery(db));
  const favoritesFull = !canAddFavorite(categories);

  const open = useCallback((id: string) => router.push(`/category/${id}`), []);
  const toggle = useCallback(
    (category: Category) => {
      if (!setFavorite(db, category.id, !category.isFavorite)) {
        alert(t('category.favoritesFullTitle'), t('category.favoritesFullBody'));
      }
    },
    [alert, t],
  );

  return (
    <Screen edges={['bottom']}>
      <AppText variant="footnote" tone="secondary" style={styles.hint}>
        {t('category.favoritesHint')}
      </AppText>
      <View style={styles.card}>
        {categories.map((category) => (
          <CategoryRow
            key={category.id}
            category={category}
            starDimmed={favoritesFull && !category.isFavorite}
            onOpen={open}
            onToggle={toggle}
          />
        ))}
      </View>
      <AddRow label={t('category.new')} onPress={() => router.push('/category/new')} />
      {dialog}
    </Screen>
  );
}

interface CategoryRowProps {
  category: Category;
  /** Seven favorites are marked, so this star can't be switched on. */
  starDimmed: boolean;
  onOpen: (id: string) => void;
  onToggle: (category: Category) => void;
}

const CategoryRow = memo(function CategoryRow({
  category,
  starDimmed,
  onOpen,
  onToggle,
}: CategoryRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const tokens = theme.colors.user[category.color];

  return (
    <View style={styles.row}>
      <PressableSurface
        onPress={() => onOpen(category.id)}
        accessibilityRole="button"
        accessibilityLabel={category.name}
        style={styles.main}
      >
        <View style={[styles.tile, { backgroundColor: tokens.solid }]}>
          <Icon name={category.icon} size={20} color={theme.colors.onAccent} />
        </View>
        <AppText variant="body" numberOfLines={1} style={styles.name}>
          {category.name}
        </AppText>
      </PressableSurface>
      <Pressable
        onPress={() => onToggle(category)}
        accessibilityRole="switch"
        accessibilityState={{ checked: category.isFavorite }}
        accessibilityLabel={t('category.favoriteA11y', { name: category.name })}
        style={styles.star}
      >
        <Icon
          name={category.isFavorite ? 'star' : 'star-outline'}
          size={22}
          color={
            category.isFavorite
              ? theme.colors.accent
              : starDimmed
                ? theme.colors.border
                : theme.colors.textMuted
          }
        />
      </Pressable>
    </View>
  );
});

const useStyles = makeStyles((t) => ({
  hint: { paddingHorizontal: t.spacing.xs },
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    paddingVertical: t.spacing.xs,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    paddingLeft: t.spacing.lg,
    paddingVertical: t.spacing.sm,
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: t.radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { flex: 1, minWidth: 0 },
  star: {
    width: t.hitTarget + t.spacing.sm,
    height: t.hitTarget + t.spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: t.spacing.xs,
  },
}));

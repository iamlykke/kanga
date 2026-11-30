import { router } from 'expo-router';
import { memo, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import type { Category } from '@/shared/db/schema';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { AddRow } from '@/shared/ui/AddRow';
import { Icon, type IconName } from '@/shared/ui/Icon';

import { MAX_FAVORITE_CATEGORIES } from '../starter';

interface CategoryGridProps {
  categories: readonly Category[];
  value: string;
  onChange: (categoryId: string) => void;
}

/**
 * Favorite categories as a four-column grid (FR-013a); everything else under «Ещё». A chosen
 * non-favorite category joins the grid so the selection is always visible.
 */
export function CategoryGrid({ categories, value, onChange }: CategoryGridProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const [allOpen, setAllOpen] = useState(false);
  // Ids that existed when «Создать категорию» was tapped; the one that appears after it is the
  // new category, and it gets selected when the user comes back to the form.
  const idsBeforeCreate = useRef<Set<string> | null>(null);

  useEffect(() => {
    const before = idsBeforeCreate.current;
    if (!before) return;
    const created = categories.find((c) => !before.has(c.id));
    if (created) {
      idsBeforeCreate.current = null;
      onChange(created.id);
    }
  }, [categories, onChange]);

  const createCategory = () => {
    idsBeforeCreate.current = new Set(categories.map((c) => c.id));
    setAllOpen(false);
    router.push('/category/new');
  };

  const favorites = categories.filter((c) => c.isFavorite).slice(0, MAX_FAVORITE_CATEGORIES);
  const selected = categories.find((c) => c.id === value);
  const shown = selected && !favorites.includes(selected) ? [...favorites, selected] : favorites;

  return (
    <>
      <View style={styles.grid}>
        {shown.map((category) => (
          <CategoryTile
            key={category.id}
            label={category.name}
            icon={category.icon}
            color={category.color}
            selected={category.id === value}
            onPress={() => onChange(category.id)}
          />
        ))}
        <CategoryTile
          label={t('common.more')}
          icon="dots-horizontal"
          color="gray"
          dashed
          onPress={() => setAllOpen(true)}
        />
      </View>
      <BottomSheet
        visible={allOpen}
        title={t('expense.allCategories')}
        onClose={() => setAllOpen(false)}
      >
        <View style={styles.grid}>
          {categories.map((category) => (
            <CategoryTile
              key={category.id}
              label={category.name}
              icon={category.icon}
              color={category.color}
              selected={category.id === value}
              onPress={() => {
                onChange(category.id);
                setAllOpen(false);
              }}
            />
          ))}
        </View>
        <View style={styles.create}>
          <AddRow label={t('category.create')} onPress={createCategory} />
        </View>
      </BottomSheet>
    </>
  );
}

interface CategoryTileProps {
  label: string;
  icon: IconName;
  color: Category['color'];
  selected?: boolean;
  dashed?: boolean;
  onPress: () => void;
}

const CategoryTile = memo(function CategoryTile({
  label,
  icon,
  color,
  selected = false,
  dashed = false,
  onPress,
}: CategoryTileProps) {
  const theme = useTheme();
  const styles = useStyles();
  const tokens = theme.colors.user[color];
  return (
    <Pressable
      onPress={onPress}
      hitSlop={3}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && !selected && styles.chipPressed,
      ]}
    >
      {/* Variant B in kanga-redesign.pen: a pill with a small colour badge, like wallet chips. */}
      <View
        style={[
          styles.badge,
          { backgroundColor: selected || dashed ? theme.colors.surface : tokens.tint },
        ]}
      >
        <Icon name={icon} size={15} color={tokens.onTint} />
      </View>
      <AppText
        variant="body"
        weight="medium"
        tone={selected ? 'onInk' : 'primary'}
        numberOfLines={1}
        style={styles.label}
      >
        {label}
      </AppText>
    </Pressable>
  );
});

// Chips that wrap, 8 apart («Category Tiles — Options», B).
const useStyles = makeStyles((t) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.sm,
    minHeight: 38,
    paddingLeft: 6,
    paddingRight: 14,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.background,
  },
  chipSelected: { backgroundColor: t.colors.ink },
  chipPressed: { backgroundColor: t.colors.surfacePressed },
  badge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 14 },
  create: { marginTop: t.spacing.xl },
}));

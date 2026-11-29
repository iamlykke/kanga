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
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={styles.cell}
    >
      <View style={[styles.ring, selected && styles.ringSelected]}>
        {/* Categories are solid like wallet tiles; the dashed «Ещё» stays a pale placeholder. */}
        <View
          style={[
            styles.tile,
            { backgroundColor: dashed ? tokens.tint : tokens.solid },
            dashed && styles.dashed,
          ]}
        >
          <Icon name={icon} size={22} color={dashed ? tokens.onTint : theme.colors.onAccent} />
        </View>
      </View>
      <AppText
        variant="caption"
        tone={selected ? 'primary' : 'secondary'}
        weight={selected ? 'medium' : 'regular'}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </Pressable>
  );
});

const useStyles = makeStyles((t) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: t.spacing.md },
  cell: { width: '25%', alignItems: 'center', gap: t.spacing.xs + 2 },
  ring: {
    padding: 3,
    borderRadius: t.radius.md + 3,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  ringSelected: { borderColor: t.colors.accent },
  tile: {
    width: 52,
    height: 52,
    borderRadius: t.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  create: { marginTop: t.spacing.xl },
  dashed: { borderWidth: 1, borderStyle: 'dashed', borderColor: t.colors.borderStrong },
}));

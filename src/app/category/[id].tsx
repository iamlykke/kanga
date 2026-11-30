import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { otherCategoryNames } from '@/entities/category/model';
import { categoriesQuery } from '@/entities/category/queries';
import { categoryExpenseCount, removeCategory, updateCategory } from '@/entities/category/repo';
import { CategoryForm } from '@/entities/category/ui/CategoryForm';
import { db } from '@/shared/db/client';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Screen } from '@/shared/ui/Screen';
import { useConfirm } from '@/shared/ui/ConfirmDialog';

export default function CategoryScreen() {
  const { t } = useTranslation();
  const { alert, dialog } = useConfirm();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: categories, updatedAt } = useLiveQuery(categoriesQuery(db));
  if (updatedAt === undefined) return null;

  const category = categories.find((c) => c.id === id);
  if (!category) {
    return (
      <Screen edges={['bottom']} sheet>
        <EmptyState icon="shape-outline" title={t('category.notFound')} />
      </Screen>
    );
  }
  const fallback = categories.find((c) => c.isFallback);

  const confirmDelete = () => {
    const count = categoryExpenseCount(db, category.id);
    const body =
      count === 0
        ? t('category.deleteBodyEmpty')
        : t('category.deleteBody', { count, fallback: fallback?.name ?? '' });
    alert(t('category.deleteTitle', { name: category.name }), body, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          removeCategory(db, category);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen edges={['bottom']} sheet>
      <Stack.Screen options={{ title: category.name }} />
      <CategoryForm
        key={`${category.id}:${category.name}:${category.icon}:${category.color}`}
        mode="edit"
        defaultValues={{ name: category.name, icon: category.icon, color: category.color }}
        otherNames={otherCategoryNames(categories, category.id)}
        submitLabel={t('common.save')}
        onSubmit={(values) => {
          updateCategory(db, category.id, values);
          router.back();
        }}
      />
      {category.isFallback ? (
        <AppText variant="footnote" tone="muted" style={{ textAlign: 'center' }}>
          {t('category.fallbackLocked')}
        </AppText>
      ) : (
        <Button
          label={t('category.delete')}
          variant="danger"
          icon="delete-outline"
          onPress={confirmDelete}
        />
      )}
      {dialog}
    </Screen>
  );
}

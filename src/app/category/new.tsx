import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { otherCategoryNames } from '@/entities/category/model';
import { categoriesQuery } from '@/entities/category/queries';
import { createCategory } from '@/entities/category/repo';
import { CategoryForm } from '@/entities/category/ui/CategoryForm';
import { db } from '@/shared/db/client';
import { Screen } from '@/shared/ui/Screen';

export default function NewCategoryScreen() {
  const { t } = useTranslation();
  const { data: categories, updatedAt } = useLiveQuery(categoriesQuery(db));
  if (updatedAt === undefined) return null; // names are needed for the uniqueness check

  return (
    <Screen edges={['bottom']} sheet>
      <CategoryForm
        mode="create"
        defaultValues={{ name: '', icon: 'cart-outline', color: 'violet' }}
        otherNames={otherCategoryNames(categories)}
        submitLabel={t('category.create')}
        onSubmit={(values) => {
          createCategory(db, values);
          router.back();
        }}
      />
    </Screen>
  );
}

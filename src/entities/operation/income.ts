import type { IncomeSource } from '@/shared/db/schema';
import type { IconName } from '@/shared/ui/Icon';

/** Income sources in the order they are offered on «Пополнить»; names come from i18n. */
export const INCOME_SOURCES: readonly { id: IncomeSource; icon: IconName }[] = [
  { id: 'salary', icon: 'briefcase-outline' },
  { id: 'freelance', icon: 'laptop' },
  { id: 'refund', icon: 'cash-refund' },
  { id: 'gift', icon: 'gift-outline' },
  { id: 'other', icon: 'cash-plus' },
];

export function incomeIcon(source: IncomeSource): IconName {
  return INCOME_SOURCES.find((s) => s.id === source)?.icon ?? 'cash-plus';
}

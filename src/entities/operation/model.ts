import type { OperationRow } from '@/shared/db/schema';
import type { IsoDate } from '@/shared/lib/dates';

/**
 * A wallet operation as the app sees it (data-model.md: Operation.kind, Operation.amountMinor,
 * Operation.note). The table stores all kinds in one shape; this union makes the rules explicit:
 * only expenses have a category and a note. Currency is always the wallet's.
 */
interface OperationBase {
  id: string;
  walletId: string;
  amountMinor: number;
  date: IsoDate;
  createdAt: string;
  updatedAt: string;
}

export type Operation =
  | (OperationBase & { kind: 'expense'; categoryId: string; note: string | null })
  | (OperationBase & { kind: 'topup' })
  | (OperationBase & { kind: 'adjustment' });

export function toOperation(row: OperationRow): Operation {
  const base: OperationBase = {
    id: row.id,
    walletId: row.walletId,
    amountMinor: row.amountMinor,
    date: row.date,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  switch (row.kind) {
    case 'expense':
      if (row.categoryId === null) throw new Error(`Expense ${row.id} has no category`);
      return { ...base, kind: 'expense', categoryId: row.categoryId, note: row.note };
    case 'topup':
      return { ...base, kind: 'topup' };
    case 'adjustment':
      return { ...base, kind: 'adjustment' };
  }
}
